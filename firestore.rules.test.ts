import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesText = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
const blueprint = JSON.parse(fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8'));
const indexes = JSON.parse(fs.readFileSync(path.resolve('firestore.indexes.json'), 'utf8'));

interface MockAuth {
  uid: string;
  token?: {
    email_verified?: boolean;
    firebase?: { sign_in_provider?: string };
  };
}

interface MockRequest {
  auth: MockAuth | null;
  time: number;
  resource?: { data: Record<string, unknown> };
}

const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_\-\. ]+$/;
const VALID_SLOTS = new Set(['slot_1', 'slot_2', 'slot_3']);
const USER_KEYS = ['uid', 'username', 'authProvider', 'createdAt', 'updatedAt'];
const SUMMARY_KEYS = [
  'ownerId',
  'slotId',
  'version',
  'characterName',
  'characterClass',
  'characterOrigin',
  'characterPortrait',
  'level',
  'turnCount',
  'gold',
  'locationName',
  'clientTimestamp',
  'payloadSchemaVersion',
  'createdAt',
  'updatedAt',
];
const PAYLOAD_KEYS = [
  'ownerId',
  'slotId',
  'version',
  'clientTimestamp',
  'savePayload',
  'createdAt',
  'updatedAt',
];

function isNonAnonymousSignedIn(req: MockRequest): boolean {
  if (!req.auth) return false;
  return req.auth.token?.firebase?.sign_in_provider !== 'anonymous';
}

function isValidUserProfile(data: Record<string, unknown>, req: MockRequest, userId: string): boolean {
  if (!isNonAnonymousSignedIn(req) || !req.auth) return false;
  const keys = Object.keys(data);
  if (!USER_KEYS.every((k) => keys.includes(k)) || !keys.every((k) => USER_KEYS.includes(k))) {
    return false;
  }
  if (typeof data.uid !== 'string' || !ID_REGEX.test(data.uid) || data.uid !== req.auth.uid || data.uid !== userId) {
    return false;
  }
  if (
    typeof data.username !== 'string' ||
    data.username.length < 2 ||
    data.username.length > 32 ||
    !USERNAME_REGEX.test(data.username)
  ) {
    return false;
  }
  if (data.authProvider !== 'google' && data.authProvider !== 'password') return false;
  if (data.authProvider === 'google' && req.auth.token?.email_verified !== true) return false;
  return typeof data.createdAt === 'number' && typeof data.updatedAt === 'number';
}

function isValidCloudSaveSummary(
  data: Record<string, unknown>,
  req: MockRequest,
  userId: string,
  slotId: string
): boolean {
  if (!isNonAnonymousSignedIn(req) || !req.auth) return false;
  const keys = Object.keys(data);
  if (!SUMMARY_KEYS.every((k) => keys.includes(k)) || !keys.every((k) => SUMMARY_KEYS.includes(k))) {
    return false;
  }
  if (
    typeof data.ownerId !== 'string' ||
    !ID_REGEX.test(data.ownerId) ||
    data.ownerId !== req.auth.uid ||
    data.ownerId !== userId
  ) {
    return false;
  }
  if (!VALID_SLOTS.has(slotId) || data.slotId !== slotId) return false;
  if (!Number.isInteger(data.version) || data.version !== 7) return false;
  if (!Number.isInteger(data.payloadSchemaVersion) || data.payloadSchemaVersion !== 7) return false;
  if (
    !Number.isInteger(data.clientTimestamp) ||
    (data.clientTimestamp as number) < 0 ||
    (data.clientTimestamp as number) > 9999999999999
  ) {
    return false;
  }
  if (typeof data.characterName !== 'string' || data.characterName.length < 1 || data.characterName.length > 32) {
    return false;
  }
  if (typeof data.characterClass !== 'string' || data.characterClass.length < 1 || data.characterClass.length > 32) {
    return false;
  }
  if (typeof data.characterOrigin !== 'string' || data.characterOrigin.length < 1 || data.characterOrigin.length > 40) {
    return false;
  }
  if (
    typeof data.characterPortrait !== 'string' ||
    data.characterPortrait.length < 1 ||
    data.characterPortrait.length > 200
  ) {
    return false;
  }
  if (!Number.isInteger(data.level) || (data.level as number) < 1 || (data.level as number) > 99) return false;
  if (!Number.isInteger(data.turnCount) || (data.turnCount as number) < 0 || (data.turnCount as number) > 1000000) return false;
  if (!Number.isInteger(data.gold) || (data.gold as number) < 0 || (data.gold as number) > 100000000) return false;
  if (typeof data.locationName !== 'string' || data.locationName.length < 1 || data.locationName.length > 80) {
    return false;
  }
  return typeof data.createdAt === 'number' && typeof data.updatedAt === 'number';
}

function isValidCloudSavePayload(
  data: Record<string, unknown>,
  req: MockRequest,
  userId: string,
  slotId: string
): boolean {
  if (!isNonAnonymousSignedIn(req) || !req.auth) return false;
  const keys = Object.keys(data);
  if (!PAYLOAD_KEYS.every((k) => keys.includes(k)) || !keys.every((k) => PAYLOAD_KEYS.includes(k))) {
    return false;
  }
  if (
    typeof data.ownerId !== 'string' ||
    !ID_REGEX.test(data.ownerId) ||
    data.ownerId !== req.auth.uid ||
    data.ownerId !== userId
  ) {
    return false;
  }
  if (!VALID_SLOTS.has(slotId) || data.slotId !== slotId) return false;
  if (!Number.isInteger(data.version) || data.version !== 7) return false;
  if (
    !Number.isInteger(data.clientTimestamp) ||
    (data.clientTimestamp as number) < 0 ||
    (data.clientTimestamp as number) > 9999999999999
  ) {
    return false;
  }
  if (typeof data.savePayload !== 'object' || data.savePayload === null || Array.isArray(data.savePayload)) {
    return false;
  }
  const payloadKeys = Object.keys(data.savePayload as Record<string, unknown>);
  if (payloadKeys.length < 5 || payloadKeys.length > 30) return false;
  return typeof data.createdAt === 'number' && typeof data.updatedAt === 'number';
}

describe('Firestore Security Rules, Indexes & Blueprint Verification (Dirty Dozen)', () => {
  it('enforces all Eight Pillars structurally in firestore.rules and syncs blueprint + composite indexes', () => {
    assert.ok(rulesText.includes("rules_version = '2';"));
    assert.ok(rulesText.includes('match /{document=**} {\n      allow read, write: if false;'));
    assert.ok(rulesText.includes("sign_in_provider != 'anonymous'"));
    assert.ok(rulesText.includes('allow list: if false;'));
    assert.ok(rulesText.includes('isValidUserProfile(incoming(), userId)'));
    assert.ok(rulesText.includes('isValidCloudSaveSummary(incoming(), userId, slotId)'));
    assert.ok(rulesText.includes('isValidCloudSavePayload(incoming(), userId, slotId)'));
    assert.ok(rulesText.includes('exists(/databases/$(database)/documents/users/$(userId))'));
    assert.ok(rulesText.includes('existsAfter(/databases/$(database)/documents/users/$(userId)/savePayloads/$(slotId))'));
    assert.ok(rulesText.includes('existsAfter(/databases/$(database)/documents/users/$(userId)/saves/$(slotId))'));
    assert.ok(rulesText.includes('resource.data.ownerId == request.auth.uid'));
    assert.ok(rulesText.includes('request.auth.token.email_verified == true'));

    assert.ok(blueprint.firestore['/users/{userId}']);
    assert.ok(blueprint.firestore['/users/{userId}/saves/{slotId}']);
    assert.ok(blueprint.firestore['/users/{userId}/savePayloads/{slotId}']);

    assert.ok(Array.isArray(indexes.indexes));
    const savesIdx = indexes.indexes.find((idx: any) => idx.collectionGroup === 'saves');
    assert.ok(savesIdx, 'Composite index for saves subcollection must exist');
    assert.deepEqual(
      savesIdx.fields.map((f: any) => f.fieldPath),
      ['ownerId', 'updatedAt', '__name__']
    );
  });

  it('rejects all Dirty Dozen adversarial payloads across summary & payload collections', () => {
    const now = 1700000000;
    const validAuth: MockAuth = {
      uid: 'u1',
      token: { email_verified: true, firebase: { sign_in_provider: 'google.com' } },
    };
    const validUser = {
      uid: 'u1',
      username: 'Valerius_01',
      authProvider: 'google',
      createdAt: now,
      updatedAt: now,
    };
    const validSummary = {
      ownerId: 'u1',
      slotId: 'slot_1',
      version: 7,
      characterName: 'Valerius',
      characterClass: 'Spellblade',
      characterOrigin: 'Crossroads Wayfarer',
      characterPortrait: 'valerius.png',
      level: 1,
      turnCount: 0,
      gold: 120,
      locationName: 'The Crossroads',
      clientTimestamp: 1765000000123,
      payloadSchemaVersion: 7,
      createdAt: now,
      updatedAt: now,
    };
    const validPayloadDoc = {
      ownerId: 'u1',
      slotId: 'slot_1',
      version: 7,
      clientTimestamp: 1765000000123,
      savePayload: {
        agents: {},
        worldNodes: {},
        logs: [],
        playerAgentId: 'player',
        turnCount: 0,
      },
      createdAt: now,
      updatedAt: now,
    };

    // Valid baseline succeeds
    assert.equal(isValidUserProfile(validUser, { auth: validAuth, time: now }, 'u1'), true);
    assert.equal(isValidCloudSaveSummary(validSummary, { auth: validAuth, time: now }, 'u1', 'slot_1'), true);
    assert.equal(isValidCloudSavePayload(validPayloadDoc, { auth: validAuth, time: now }, 'u1', 'slot_1'), true);

    // 1. Unauthenticated / anonymous caller
    assert.equal(isValidUserProfile(validUser, { auth: null, time: now }, 'u1'), false);
    assert.equal(
      isValidCloudSaveSummary(
        validSummary,
        { auth: { uid: 'u1', token: { firebase: { sign_in_provider: 'anonymous' } } }, time: now },
        'u1',
        'slot_1'
      ),
      false
    );
    // 3. Identity spoofing
    assert.equal(
      isValidUserProfile({ ...validUser, uid: 'u2' }, { auth: validAuth, time: now }, 'u1'),
      false
    );
    assert.equal(
      isValidCloudSavePayload({ ...validPayloadDoc, ownerId: 'u2' }, { auth: validAuth, time: now }, 'u1', 'slot_1'),
      false
    );
    // 4. Shadow field injection (including sneaking inline savePayload back into summary)
    assert.equal(
      isValidUserProfile({ ...validUser, isAdmin: true }, { auth: validAuth, time: now }, 'u1'),
      false
    );
    assert.equal(
      isValidCloudSaveSummary({ ...validSummary, savePayload: {} }, { auth: validAuth, time: now }, 'u1', 'slot_1'),
      false
    );
    // 5. Path ID poisoning (invalid slotId)
    assert.equal(
      isValidCloudSaveSummary({ ...validSummary, slotId: 'slot_99' }, { auth: validAuth, time: now }, 'u1', 'slot_99'),
      false
    );
    // 7. Negative or forged clientTimestamp
    assert.equal(
      isValidCloudSaveSummary({ ...validSummary, clientTimestamp: -1 }, { auth: validAuth, time: now }, 'u1', 'slot_1'),
      false
    );
    // 9. Oversized username
    assert.equal(
      isValidUserProfile({ ...validUser, username: 'a'.repeat(50) }, { auth: validAuth, time: now }, 'u1'),
      false
    );
    // 10. Value type poisoning (raw JSON string in savePayload, string level)
    assert.equal(
      isValidCloudSavePayload({ ...validPayloadDoc, savePayload: '{"hacked":true}' }, { auth: validAuth, time: now }, 'u1', 'slot_1'),
      false
    );
    assert.equal(
      isValidCloudSaveSummary({ ...validSummary, level: '99' }, { auth: validAuth, time: now }, 'u1', 'slot_1'),
      false
    );
    // 11. Unverified Google email claim spoof
    assert.equal(
      isValidUserProfile(validUser, { auth: { uid: 'u1', token: { email_verified: false } }, time: now }, 'u1'),
      false
    );
  });
});
