import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCloudSlotDocuments,
  clampClientTimestamp,
  isValidSlotId,
  sanitizeForFirestore,
  shouldDownloadCloudPayload,
} from './cloudSaveService';
import { SAVE_SCHEMA_VERSION, SaveData } from './storageService';
import { INITIAL_AGENTS } from '../static/agentData';
import { INITIAL_WORLD_NODES } from '../static/worldData';

const makeMockSave = (overrides?: Partial<SaveData>): SaveData => {
  const player = JSON.parse(JSON.stringify(INITIAL_AGENTS.player));
  player.level = 3;
  player.stats.level = 3;
  player.gold = 85;
  player.locationId = 'crossroads';
  player.variables = {
    relation: 0,
    trust: 0,
    fear: 0,
    debt: 0,
    respect: 0,
    suspicion: 0,
    origin: 'Crossroads Wayfarer',
  };

  return {
    version: SAVE_SCHEMA_VERSION,
    profileId: 'slot_1',
    playerAgentId: 'player',
    turnCount: 12,
    timestamp: 1765000000123,
    agents: { player },
    worldNodes: JSON.parse(JSON.stringify(INITIAL_WORLD_NODES)),
    logs: [],
    combatState: {
      isActive: false,
      opponentIds: [],
      allyIds: [],
      turnCount: 0,
      combatLog: [],
      vfxQueue: [],
      vfxTimestamp: 0,
      floatingTexts: {},
      screenShake: false,
      turnQueue: [],
      currentTurnIndex: 0,
    },
    gameSettings: {
      controlMode: 'swipe',
      eventMode: 'manual',
      isMuted: false,
      isVibrationEnabled: true,
      fontSize: 'normal',
      colorTheme: 'classic',
    },
    questState: {
      activeQuests: {},
      completedQuestIds: [],
      focusedQuestId: null,
    },
    factionStandings: {},
    realmChronicle: [],
    resourceNpcLastGatheredTurn: {},
    ...overrides,
  };
};

describe('cloudSaveService data model & delta helpers', () => {
  it('splits summary metadata from heavy savePayload cleanly and strips undefined/NaN values', () => {
    const save = makeMockSave({
      turnCount: 42,
      storyFlags: undefined,
    });
    (save.agents.player as any).gold = Infinity;

    const { clientTimestamp, summaryMutableFields, payloadMutableFields } = buildCloudSlotDocuments(save);

    assert.equal(clientTimestamp, 1765000000123);
    assert.equal(summaryMutableFields.characterName, 'Valerius');
    assert.equal(summaryMutableFields.characterClass, 'Spellblade');
    assert.equal(summaryMutableFields.characterOrigin, 'Crossroads Wayfarer');
    assert.equal(summaryMutableFields.locationName, INITIAL_WORLD_NODES.crossroads.name);
    assert.equal(summaryMutableFields.level, 3);
    assert.equal(summaryMutableFields.turnCount, 42);
    assert.equal(summaryMutableFields.gold, 0);
    assert.equal(summaryMutableFields.clientTimestamp, clientTimestamp);
    assert.equal(summaryMutableFields.payloadSchemaVersion, SAVE_SCHEMA_VERSION);
    assert.equal('savePayload' in (summaryMutableFields as Record<string, unknown>), false);

    assert.equal(payloadMutableFields.clientTimestamp, clientTimestamp);
    assert.equal(payloadMutableFields.version, SAVE_SCHEMA_VERSION);
    assert.equal(payloadMutableFields.savePayload.agents.player.gold, 0);
    assert.equal('storyFlags' in (payloadMutableFields.savePayload as unknown as Record<string, unknown>), false);
  });

  it('downloads heavy cloud payload only when missing locally or strictly newer', () => {
    assert.equal(shouldDownloadCloudPayload(1765000000100, undefined), true);
    assert.equal(shouldDownloadCloudPayload(1765000000100, 0), true);
    assert.equal(shouldDownloadCloudPayload(1765000000100, 1765000000100), false);
    assert.equal(shouldDownloadCloudPayload(1765000000100, 1765000000200), false);
    assert.equal(shouldDownloadCloudPayload(1765000000250, 1765000000200), true);
  });

  it('validates fixed slot IDs and clamps timestamps safely', () => {
    assert.equal(isValidSlotId('slot_1'), true);
    assert.equal(isValidSlotId('slot_2'), true);
    assert.equal(isValidSlotId('slot_3'), true);
    assert.equal(isValidSlotId('slot_4'), false);
    assert.equal(clampClientTimestamp(-50), 0);
    assert.equal(clampClientTimestamp(999999999999999), 9999999999999);

    const sanitized = sanitizeForFirestore({ a: 1, b: undefined, c: [1, undefined, NaN] });
    assert.deepEqual(sanitized, { a: 1, c: [1, 0] });
  });
});
