import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_WORLD_NODES } from '../static/worldData';
import { INITIAL_AGENTS, INITIAL_PLAYER } from '../static/agentData';
import { INITIAL_QUESTS } from '../static/questData';
import { INITIAL_FACTIONS } from '../static/factionData';
import {
  PROLOGUE_COMPLETED_FLAG,
  PROLOGUE_GATE_LOCATION_ID,
  PROLOGUE_LOCATION_IDS,
  PROLOGUE_QUEST_ID,
  PROLOGUE_START_LOCATION_ID,
  applyPrologueWorldSetup,
  getPrologueLocationIds,
  getPrologueProgressSummary,
  isPrologueActive,
  unlockEntireRealm,
} from './prologueService';
import { mapService } from './mapService';
import { applyStoryWorldChanges } from './realmService';
import { getQuestLocationMarkers, resolveNextQuestStep } from './questService';

function cloneWorld() {
  return structuredClone(INITIAL_WORLD_NODES);
}

function cloneAgents() {
  return {
    [INITIAL_PLAYER.id]: structuredClone(INITIAL_PLAYER),
    ...structuredClone(INITIAL_AGENTS),
  };
}

test('Tymeria includes 3 playable prologue border locations, showcase cards, and the prologue quest', () => {
  const prologueIds = getPrologueLocationIds(INITIAL_WORLD_NODES);
  assert.deepEqual(
    [...prologueIds].sort(),
    [...PROLOGUE_LOCATION_IDS].sort(),
    'Expected the 3 Ashwood borderland locations to be marked as prologue zones'
  );

  for (const locId of PROLOGUE_LOCATION_IDS) {
    const node = INITIAL_WORLD_NODES[locId];
    assert.ok(node, `Missing prologue location ${locId}`);
    assert.equal(node.isPrologueZone, true);
    assert.ok(
      node.presentAgentIds.length >= 1,
      `Expected ${locId} to have at least 1 living NPC card in its deck`
    );
  }

  const prologueQuest = INITIAL_QUESTS.find((q) => q.id === PROLOGUE_QUEST_ID);
  assert.ok(prologueQuest, 'Expected quest_tymeria_prologue to exist');
  assert.equal(prologueQuest.steps.length, 5, 'Expected a 5-encounter playable prologue mini-game');
  assert.equal(prologueQuest.starterCard.locationId, PROLOGUE_START_LOCATION_ID);

  // Verify all 5 encounter transitions resolve cleanly from Encounter 1 -> 2 -> 3 -> 4 -> 5 -> COMPLETE
  const t1 = resolveNextQuestStep(prologueQuest, 0, prologueQuest.steps[0].options[0], true);
  assert.equal(t1.nextStepId, 'prologue_enc_2_hearth');
  assert.equal(t1.isCompleted, false);

  const t2 = resolveNextQuestStep(prologueQuest, 1, prologueQuest.steps[1].options[0], true);
  assert.equal(t2.nextStepId, 'prologue_enc_3_grove');
  assert.equal(t2.isCompleted, false);

  const t3 = resolveNextQuestStep(prologueQuest, 2, prologueQuest.steps[2].options[0], true);
  assert.equal(t3.nextStepId, 'prologue_enc_4_ambush');
  assert.equal(t3.isCompleted, false);

  const t4 = resolveNextQuestStep(prologueQuest, 3, prologueQuest.steps[3].options[0], true);
  assert.equal(t4.nextStepId, 'prologue_enc_5_southgate');
  assert.equal(t4.isCompleted, false);

  const t5 = resolveNextQuestStep(prologueQuest, 4, prologueQuest.steps[4].options[0], true);
  assert.equal(t5.isCompleted, true);

  // Verify real D20 checks and combat triggers exist inside the 5 encounters
  assert.equal(prologueQuest.steps[0].options[0].isCheck, true);
  assert.equal(prologueQuest.steps[0].options[0].checkAttribute, 'int');
  assert.equal(prologueQuest.steps[3].options[0].combatEnemyId, 'mob_prologue_scavenger');
  assert.equal(prologueQuest.steps[4].options[0].combatEnemyId, 'mob_prologue_raider_captain');

  // Quest completion worldImpact must unlock the whole realm via UNLOCK_LOCATION: 'ALL'
  const unlocksAll = (prologueQuest.worldImpact?.worldChanges || []).some(
    (change) => change.kind === 'UNLOCK_LOCATION' && change.locationId === 'ALL'
  );
  assert.equal(unlocksAll, true, 'Prologue quest worldImpact must fire UNLOCK_LOCATION (ALL)');
});

test('applyPrologueWorldSetup spawns hero in Ashwood Waystation, seals outer realm, and activates prologue quest', () => {
  const setup = applyPrologueWorldSetup(
    cloneWorld(),
    cloneAgents(),
    INITIAL_QUESTS,
    INITIAL_PLAYER.id
  );

  assert.equal(setup.startedInPrologue, true);
  assert.equal(setup.agents[INITIAL_PLAYER.id].locationId, PROLOGUE_START_LOCATION_ID);
  assert.ok(
    setup.worldNodes[PROLOGUE_START_LOCATION_ID].presentAgentIds.includes(INITIAL_PLAYER.id)
  );

  // Only the 3 prologue locations should be open; every other Tymeria region must be sealed
  for (const [id, node] of Object.entries(setup.worldNodes)) {
    const isPrologue = (PROLOGUE_LOCATION_IDS as readonly string[]).includes(id);
    assert.equal(
      Boolean(node.isLocked),
      !isPrologue,
      `Expected ${id} isLocked=${!isPrologue}`
    );
  }

  // Prologue quest should be active at step 0 and focused
  assert.equal(setup.questState.focusedQuestId, PROLOGUE_QUEST_ID);
  const progress = setup.questState.activeQuests[PROLOGUE_QUEST_ID];
  assert.ok(progress);
  assert.equal(progress.currentStepIndex, 0);
  assert.equal(isPrologueActive(setup.worldNodes, []), true);
});

test('mapService blocks travel into sealed locations and hides them from valid neighbors while allowing prologue travel', () => {
  const setup = applyPrologueWorldSetup(
    cloneWorld(),
    cloneAgents(),
    INITIAL_QUESTS,
    INITIAL_PLAYER.id
  );

  const heroAtCamp = setup.agents[INITIAL_PLAYER.id];
  // Within prologue: Ashwood Waystation -> Southgate Watch is allowed
  const toWatch = mapService.canTravel(
    heroAtCamp,
    PROLOGUE_GATE_LOCATION_ID,
    setup.worldNodes
  );
  assert.equal(toWatch.allowed, true);

  // Beyond prologue: Southgate Watch -> Crossroads is blocked while Crossroads is sealed
  const heroAtGate = { ...heroAtCamp, locationId: PROLOGUE_GATE_LOCATION_ID };
  const toCrossroads = mapService.canTravel(
    heroAtGate,
    'crossroads',
    setup.worldNodes
  );
  assert.equal(toCrossroads.allowed, false);
  assert.ok(toCrossroads.reason && toCrossroads.reason.length > 0);

  // Valid neighbors from Southgate Watch must exclude sealed Crossroads
  const validNeighbors = mapService.getValidNeighbors(PROLOGUE_GATE_LOCATION_ID, setup.worldNodes);
  assert.equal(validNeighbors.includes('crossroads'), false);
  assert.equal(validNeighbors.includes('prologue_camp'), true);
  assert.equal(validNeighbors.includes('prologue_grove'), true);
});

test('getQuestLocationMarkers hides premature markers on locked outer-realm nodes during prologue', () => {
  const setup = applyPrologueWorldSetup(
    cloneWorld(),
    cloneAgents(),
    INITIAL_QUESTS,
    INITIAL_PLAYER.id
  );

  const markers = getQuestLocationMarkers(
    INITIAL_QUESTS,
    setup.questState,
    setup.agents[INITIAL_PLAYER.id],
    setup.worldNodes,
    setup.agents,
    []
  );

  // Locked outer locations like crossroads or highhaven_city should not show beacons yet
  assert.equal(markers['crossroads'], undefined);
  assert.equal(markers['highhaven_city'], undefined);
  // Active prologue step at prologue_camp should show an active marker
  assert.ok(markers[PROLOGUE_START_LOCATION_ID]);
  assert.ok(markers[PROLOGUE_START_LOCATION_ID].activeSteps.length > 0);
});

test('applyStoryWorldChanges handles UNLOCK_LOCATION (single and ALL) and LOCK_LOCATION mutations', () => {
  const setup = applyPrologueWorldSetup(
    cloneWorld(),
    cloneAgents(),
    INITIAL_QUESTS,
    INITIAL_PLAYER.id
  );

  // Unlock a single region
  const singleUnlock = applyStoryWorldChanges(
    [{ kind: 'UNLOCK_LOCATION', locationId: 'crossroads', summary: 'The Southgate road opens to Crossroads.' }],
    setup.agents,
    setup.worldNodes,
    INITIAL_PLAYER.id,
    { factions: structuredClone(INITIAL_FACTIONS) }
  );
  assert.equal(singleUnlock.worldNodes.crossroads.isLocked, false);
  assert.equal(singleUnlock.worldNodes.highhaven_city.isLocked, true);
  assert.equal(singleUnlock.logs.length, 1);

  // Re-lock a region
  const relock = applyStoryWorldChanges(
    [{ kind: 'LOCK_LOCATION', locationId: 'crossroads', lockReason: 'Siege lines closed.', summary: 'Crossroads sealed by siege.' }],
    singleUnlock.agents,
    singleUnlock.worldNodes,
    INITIAL_PLAYER.id,
    { factions: structuredClone(INITIAL_FACTIONS) }
  );
  assert.equal(relock.worldNodes.crossroads.isLocked, true);
  assert.equal(relock.worldNodes.crossroads.lockReason, 'Siege lines closed.');

  // Unlock entire world map with locationId: 'ALL'
  const unlockAll = applyStoryWorldChanges(
    [{ kind: 'UNLOCK_LOCATION', locationId: 'ALL', summary: 'All of Tymeria is now open!' }],
    relock.agents,
    relock.worldNodes,
    INITIAL_PLAYER.id,
    { factions: structuredClone(INITIAL_FACTIONS) }
  );
  const stillLocked = Object.values(unlockAll.worldNodes).filter((n) => n.isLocked);
  assert.equal(stillLocked.length, 0);

  const heroAtGate = { ...unlockAll.agents[INITIAL_PLAYER.id], locationId: PROLOGUE_GATE_LOCATION_ID };
  assert.equal(
    mapService.canTravel(heroAtGate, 'crossroads', unlockAll.worldNodes).allowed,
    true
  );
});

test('unlockEntireRealm unlocks all regions, sets completion flag, and optionally teleports to Crossroads', () => {
  const setup = applyPrologueWorldSetup(
    cloneWorld(),
    cloneAgents(),
    INITIAL_QUESTS,
    INITIAL_PLAYER.id
  );

  const summaryBefore = getPrologueProgressSummary(
    setup.worldNodes,
    INITIAL_QUESTS,
    setup.questState,
    []
  );
  assert.equal(summaryBefore.isActive, true);
  assert.equal(summaryBefore.unlockedCount, 3);
  assert.ok(summaryBefore.lockedCount > 0);
  assert.equal(summaryBefore.chapterLabel, 'Encounter 1/5');

  const unlocked = unlockEntireRealm(
    setup.worldNodes,
    setup.agents,
    INITIAL_PLAYER.id,
    [],
    { teleportToCrossroads: true }
  );

  assert.equal(unlocked.unlockedCount, summaryBefore.lockedCount);
  assert.equal(unlocked.agents[INITIAL_PLAYER.id].locationId, 'crossroads');
  assert.ok(unlocked.storyFlags.includes(PROLOGUE_COMPLETED_FLAG));
  assert.equal(isPrologueActive(unlocked.worldNodes, unlocked.storyFlags), false);

  const summaryAfter = getPrologueProgressSummary(
    unlocked.worldNodes,
    INITIAL_QUESTS,
    setup.questState,
    unlocked.storyFlags
  );
  assert.equal(summaryAfter.isActive, false);
  assert.equal(summaryAfter.lockedCount, 0);
});
