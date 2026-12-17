import {
  collection,
  deleteField,
  doc,
  documentId,
  DocumentData,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { isValidSaveDataV7, SAVE_SCHEMA_VERSION, SaveData, SaveProfileId } from './storageService';

// Synchronized verbatim with firebase-blueprint.json UserProfile & CloudSaveSlot schemas
export const USERNAME_MIN_LENGTH = 2;
export const USERNAME_MAX_LENGTH = 32;
export const USERNAME_PATTERN = /^[a-zA-Z0-9_\-\. ]+$/;

export const CHARACTER_NAME_MAX_LENGTH = 32;
export const CHARACTER_CLASS_MAX_LENGTH = 32;
export const CHARACTER_ORIGIN_MAX_LENGTH = 40;
export const CHARACTER_PORTRAIT_MAX_LENGTH = 200;
export const LOCATION_NAME_MAX_LENGTH = 80;
export const MAX_CLIENT_TIMESTAMP = 9999999999999;

export const DEFAULT_CLOUD_SAVES_PAGE_SIZE = 3;
export const MAX_CLOUD_SAVES_PAGE_SIZE = 10;
const MAX_BATCH_SLOT_WRITES = 200; // 2 writes per slot = 400 ops (< 500 Firestore batch cap)

export interface CloudSlotState {
  summaryExists: boolean;
  payloadExists: boolean;
  hasLegacyInlinePayload: boolean;
  clientTimestamp: number;
}

export interface CloudSaveSummaryRecord {
  slotId: SaveProfileId;
  clientTimestamp: number;
  hasLegacyInlinePayload: boolean;
  legacyPayload?: SaveData;
}

export interface CloudSaveSummaryPage {
  items: CloudSaveSummaryRecord[];
  nextCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export function validateUsernameInput(raw: string): { ok: boolean; value: string; error?: string } {
  const value = raw.trim();
  if (value.length < USERNAME_MIN_LENGTH) {
    return { ok: false, value, error: `Username must be at least ${USERNAME_MIN_LENGTH} characters.` };
  }
  if (value.length > USERNAME_MAX_LENGTH) {
    return { ok: false, value, error: `Username must be ${USERNAME_MAX_LENGTH} characters or fewer.` };
  }
  if (!USERNAME_PATTERN.test(value)) {
    return {
      ok: false,
      value,
      error: 'Username may only contain letters, numbers, spaces, dots, hyphens, and underscores.',
    };
  }
  return { ok: true, value };
}

/**
 * Converts a username (or email) into a deterministic Firebase Auth email identifier.
 * If the user enters an email containing "@", uses it directly; otherwise maps
 * "shadow_blade" -> "shadow_blade@dungeonagent.local".
 */
export function identifierToAuthEmail(rawIdentifier: string): {
  email: string;
  displayUsername: string;
} {
  const trimmed = rawIdentifier.trim();
  if (trimmed.includes('@')) {
    const localPart = trimmed.split('@')[0] || 'adventurer';
    const sanitizedDisplay =
      localPart.replace(/[^a-zA-Z0-9_\-\. ]/g, '').slice(0, USERNAME_MAX_LENGTH) || 'Adventurer';
    return {
      email: trimmed.toLowerCase(),
      displayUsername: sanitizedDisplay.length >= 2 ? sanitizedDisplay : 'Adventurer',
    };
  }
  const normalizedSlug = trimmed
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_\-\.]/g, '');
  const safeDisplay =
    trimmed.replace(/[^a-zA-Z0-9_\-\. ]/g, '').slice(0, USERNAME_MAX_LENGTH) || 'Adventurer';
  return {
    email: `${normalizedSlug}@dungeonagent.local`,
    displayUsername: safeDisplay.length >= 2 ? safeDisplay : 'Adventurer',
  };
}

/**
 * Recursively strips undefined keys and converts non-finite numbers to 0
 * so Firestore accepts native Maps and Lists cleanly.
 */
export function sanitizeForFirestore<T>(value: T): T {
  if (value === null || value === undefined) return null as unknown as T;
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as unknown as T;
  }
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v === undefined) continue;
    out[k] = sanitizeForFirestore(v);
  }
  return out as T;
}

const clampString = (value: string | undefined, fallback: string, maxLen: number): string => {
  const clean = (value || '').trim();
  const base = clean.length > 0 ? clean : fallback;
  return base.slice(0, maxLen);
};

export const clampFiniteInt = (value: unknown, min: number, max: number, fallback: number): number => {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(num)));
};

export const clampClientTimestamp = (timestamp: unknown): number => {
  const numeric = Number(timestamp);
  if (!Number.isFinite(numeric) || numeric < 0) return 0;
  return Math.min(MAX_CLIENT_TIMESTAMP, Math.floor(numeric));
};

export const isValidSlotId = (slotId: unknown): slotId is SaveProfileId =>
  slotId === 'slot_1' || slotId === 'slot_2' || slotId === 'slot_3';

/**
 * Pure helper: splits a SaveData snapshot into a lightweight summary map
 * (`saves/{slotId}`) and a full payload map (`savePayloads/{slotId}`).
 */
export function buildCloudSlotDocuments(saveData: SaveData): {
  clientTimestamp: number;
  summaryMutableFields: {
    version: number;
    characterName: string;
    characterClass: string;
    characterOrigin: string;
    characterPortrait: string;
    level: number;
    turnCount: number;
    gold: number;
    locationName: string;
    clientTimestamp: number;
    payloadSchemaVersion: number;
  };
  payloadMutableFields: {
    version: number;
    clientTimestamp: number;
    savePayload: SaveData;
  };
} {
  const player = saveData.agents?.[saveData.playerAgentId];
  const location = player?.locationId ? saveData.worldNodes?.[player.locationId] : undefined;
  const originVar = player?.variables?.origin;
  const clientTimestamp = clampClientTimestamp(saveData.timestamp);

  return {
    clientTimestamp,
    summaryMutableFields: {
      version: SAVE_SCHEMA_VERSION,
      characterName: clampString(player?.name, 'Valerius', CHARACTER_NAME_MAX_LENGTH),
      characterClass: clampString(player?.stats?.class, 'Spellblade', CHARACTER_CLASS_MAX_LENGTH),
      characterOrigin: clampString(
        typeof originVar === 'string' ? originVar : undefined,
        'Crossroads Wayfarer',
        CHARACTER_ORIGIN_MAX_LENGTH
      ),
      characterPortrait: clampString(player?.icon, 'valerius.png', CHARACTER_PORTRAIT_MAX_LENGTH),
      level: clampFiniteInt(player?.level ?? player?.stats?.level, 1, 99, 1),
      turnCount: clampFiniteInt(saveData.turnCount, 0, 1000000, 0),
      gold: clampFiniteInt(player?.gold, 0, 100000000, 0),
      locationName: clampString(location?.name, 'The Crossroads', LOCATION_NAME_MAX_LENGTH),
      clientTimestamp,
      payloadSchemaVersion: SAVE_SCHEMA_VERSION,
    },
    payloadMutableFields: {
      version: SAVE_SCHEMA_VERSION,
      clientTimestamp,
      savePayload: sanitizeForFirestore(saveData),
    },
  };
}

/**
 * Pure helper: determines whether a cloud payload document actually needs to be
 * downloaded given the local save timestamp and cloud summary metadata.
 */
export function shouldDownloadCloudPayload(
  cloudTimestamp: number,
  localTimestamp?: number
): boolean {
  if (!localTimestamp || localTimestamp <= 0) return true;
  return cloudTimestamp > localTimestamp;
}

export async function ensureUserProfileDoc(
  uid: string,
  username: string,
  authProvider: 'google' | 'password'
): Promise<string> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const safeName = clampString(
    username.replace(/[^a-zA-Z0-9_\-\. ]/g, ''),
    'Adventurer',
    USERNAME_MAX_LENGTH
  );
  const finalUsername = safeName.length >= USERNAME_MIN_LENGTH ? safeName : 'Adventurer';

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        username: finalUsername,
        authProvider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return finalUsername;
    }
    const existingData = snap.data();
    return typeof existingData?.username === 'string' && existingData.username.length >= 2
      ? existingData.username
      : finalUsername;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Cursor-paginated reader for lightweight save slot summaries under `/users/{uid}/saves`.
 * Uses composite index `(ownerId ASC, updatedAt DESC, __name__ DESC)` when built,
 * and falls back cleanly to a bounded `limit(...)` owner query if the index is still building.
 */
export async function listCloudSaveSummariesPage(
  uid: string,
  options?: {
    pageSize?: number;
    cursor?: QueryDocumentSnapshot<DocumentData> | null;
  }
): Promise<CloudSaveSummaryPage> {
  const path = `users/${uid}/saves`;
  const boundedPageSize = Math.max(
    1,
    Math.min(MAX_CLOUD_SAVES_PAGE_SIZE, Math.floor(options?.pageSize ?? DEFAULT_CLOUD_SAVES_PAGE_SIZE))
  );
  const savesCol = collection(db, 'users', uid, 'saves');

  const buildIndexedQuery = () => {
    const constraints = [
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      orderBy(documentId(), 'desc'),
      ...(options?.cursor ? [startAfter(options.cursor)] : []),
      limit(boundedPageSize + 1),
    ];
    return query(savesCol, ...constraints);
  };

  try {
    let snap;
    let usedFallback = false;
    try {
      snap = await getDocs(buildIndexedQuery());
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      // If composite index is still building on Firebase Console, use bounded owner-scoped query
      if (code === 'failed-precondition') {
        usedFallback = true;
        snap = await getDocs(
          query(savesCol, where('ownerId', '==', uid), limit(MAX_CLOUD_SAVES_PAGE_SIZE))
        );
      } else {
        throw err;
      }
    }

    const docs = snap.docs;
    const hasMore = !usedFallback && docs.length > boundedPageSize;
    const pageDocs = hasMore ? docs.slice(0, boundedPageSize) : docs;
    const items: CloudSaveSummaryRecord[] = [];

    for (const docSnap of pageDocs) {
      const data = docSnap.data();
      const slotId = data?.slotId;
      if (!isValidSlotId(slotId)) continue;

      const legacyPayloadValid = isValidSaveDataV7(data?.savePayload);
      const clientTimestamp =
        typeof data?.clientTimestamp === 'number'
          ? clampClientTimestamp(data.clientTimestamp)
          : legacyPayloadValid
            ? clampClientTimestamp((data.savePayload as SaveData).timestamp)
            : 0;

      items.push({
        slotId,
        clientTimestamp,
        hasLegacyInlinePayload: data?.savePayload !== undefined,
        legacyPayload: legacyPayloadValid
          ? { ...(data.savePayload as SaveData), profileId: slotId }
          : undefined,
      });
    }

    return {
      items,
      nextCursor: hasMore && pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCloudSavePayload(
  uid: string,
  slotId: SaveProfileId
): Promise<SaveData | null> {
  const path = `users/${uid}/savePayloads/${slotId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'savePayloads', slotId));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!isValidSaveDataV7(data?.savePayload)) return null;
    return {
      ...(data.savePayload as SaveData),
      profileId: slotId,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Fetches lightweight summaries first and downloads full `savePayloads/{slotId}` docs
 * ONLY for slots that are missing locally or strictly newer on the server.
 */
export async function loadCloudSavesDelta(
  uid: string,
  localTimestamps: Partial<Record<SaveProfileId, number>> = {}
): Promise<{
  saves: Partial<Record<SaveProfileId, SaveData>>;
  knownSlots: Partial<Record<SaveProfileId, CloudSlotState>>;
}> {
  const summaries: CloudSaveSummaryRecord[] = [];
  const knownSlots: Partial<Record<SaveProfileId, CloudSlotState>> = {};
  let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
  let guard = 0;

  while (guard++ < 5) {
    const page = await listCloudSaveSummariesPage(uid, {
      pageSize: DEFAULT_CLOUD_SAVES_PAGE_SIZE,
      cursor,
    });
    summaries.push(...page.items);
    if (!page.hasMore || !page.nextCursor) break;
    cursor = page.nextCursor;
  }

  const saves: Partial<Record<SaveProfileId, SaveData>> = {};
  const payloadFetches: Promise<void>[] = [];

  for (const summary of summaries) {
    const localTs = localTimestamps[summary.slotId];
    const needDownload = shouldDownloadCloudPayload(summary.clientTimestamp, localTs);

    knownSlots[summary.slotId] = {
      summaryExists: true,
      payloadExists: !summary.hasLegacyInlinePayload,
      hasLegacyInlinePayload: summary.hasLegacyInlinePayload,
      clientTimestamp: summary.clientTimestamp,
    };

    if (!needDownload) continue;

    if (summary.legacyPayload && summary.hasLegacyInlinePayload) {
      saves[summary.slotId] = summary.legacyPayload;
    } else {
      payloadFetches.push(
        fetchCloudSavePayload(uid, summary.slotId).then((loaded) => {
          if (loaded) {
            saves[summary.slotId] = loaded;
            const state = knownSlots[summary.slotId];
            if (state) state.payloadExists = true;
          }
        })
      );
    }
  }

  await Promise.all(payloadFetches);
  return { saves, knownSlots };
}

export async function loadAllCloudSaves(
  uid: string
): Promise<Partial<Record<SaveProfileId, SaveData>>> {
  const { saves } = await loadCloudSavesDelta(uid, {});
  return saves;
}

const isNotFoundFirestoreError = (error: unknown): boolean => {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : '';
  return code === 'not-found' || msg.includes('No document to update');
};

/**
 * Atomically writes paired summary (`saves/{slotId}`) and full payload
 * (`savePayloads/{slotId}`) documents using `writeBatch(db)`, eliminating
 * pre-write `getDoc` reads whenever slot existence is already known.
 */
export async function batchSyncSaveSlotsToCloud(
  uid: string,
  entries: Array<{ slotId: SaveProfileId; saveData: SaveData }>,
  knownSlots: Partial<Record<SaveProfileId, CloudSlotState>> = {}
): Promise<void> {
  if (entries.length === 0) return;

  for (let i = 0; i < entries.length; i += MAX_BATCH_SLOT_WRITES) {
    const chunk = entries.slice(i, i + MAX_BATCH_SLOT_WRITES);
    const path =
      chunk.length === 1
        ? `users/${uid}/saves/${chunk[0].slotId}`
        : `users/${uid}/saves`;

    const commitChunk = async (forceCreate: boolean): Promise<void> => {
      const batch = writeBatch(db);
      for (const { slotId, saveData } of chunk) {
        const summaryRef = doc(db, 'users', uid, 'saves', slotId);
        const payloadRef = doc(db, 'users', uid, 'savePayloads', slotId);
        const { summaryMutableFields, payloadMutableFields } = buildCloudSlotDocuments(saveData);
        const slotState = knownSlots[slotId];

        const summaryExists = !forceCreate && Boolean(slotState?.summaryExists);
        const payloadExists = !forceCreate && Boolean(slotState?.payloadExists);

        if (summaryExists) {
          const updateData: Record<string, unknown> = {
            ...summaryMutableFields,
            updatedAt: serverTimestamp(),
          };
          if (slotState?.hasLegacyInlinePayload) {
            updateData.savePayload = deleteField();
          }
          batch.update(summaryRef, updateData);
        } else {
          batch.set(summaryRef, {
            ownerId: uid,
            slotId,
            ...summaryMutableFields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (payloadExists) {
          batch.update(payloadRef, {
            ...payloadMutableFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(payloadRef, {
            ownerId: uid,
            slotId,
            ...payloadMutableFields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();

      for (const { slotId, saveData } of chunk) {
        knownSlots[slotId] = {
          summaryExists: true,
          payloadExists: true,
          hasLegacyInlinePayload: false,
          clientTimestamp: clampClientTimestamp(saveData.timestamp),
        };
      }
    };

    try {
      try {
        await commitChunk(false);
      } catch (err) {
        if (isNotFoundFirestoreError(err)) {
          await commitChunk(true);
        } else {
          throw err;
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
}

export async function syncSaveSlotToCloud(
  uid: string,
  slotId: SaveProfileId,
  saveData: SaveData,
  knownSlots?: Partial<Record<SaveProfileId, CloudSlotState>>
): Promise<void> {
  return batchSyncSaveSlotsToCloud(uid, [{ slotId, saveData }], knownSlots);
}

/**
 * Atomically deletes both the summary document and heavy payload document
 * for a save slot in a single batch.
 */
export async function deleteCloudSaveSlot(
  uid: string,
  slotId: SaveProfileId,
  knownSlots?: Partial<Record<SaveProfileId, CloudSlotState>>
): Promise<void> {
  const path = `users/${uid}/saves/${slotId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'saves', slotId));
    batch.delete(doc(db, 'users', uid, 'savePayloads', slotId));
    await batch.commit();
    if (knownSlots) {
      knownSlots[slotId] = {
        summaryExists: false,
        payloadExists: false,
        hasLegacyInlinePayload: false,
        clientTimestamp: 0,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
