import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCampRestTransition,
  buildCampaignEntryTransition,
  buildCombatAftermathTransition,
  buildCombatStartTransition,
  buildQuestChapterTransition,
  buildQuestCompleteTransition,
  buildQuestStartTransition,
  buildRealmUnlockTransition,
  buildTravelTransition,
  buildTurnPassTransition,
  getTransitionDurationMs,
} from './transitionService';
import { Agent, QuestDefinition, WorldNode } from '../types';
import { INITIAL_PLAYER } from '../static/agentData';

const makeNode = (overrides: Partial<WorldNode> = {}): WorldNode => ({
  id: 'ashwood',
  name: 'Ashwood Waystation',
  type: 'VILLAGE',
  description: 'A quiet timber outpost on the southern highway.',
  x: 20,
  y: 50,
  neighbors: ['oakhaven'],
  stability: 78,
  backgroundImage: 'town.png',
  controllingFaction: 'IRON_CROWN',
  presentAgentIds: ['hero_1', 'npc_1', 'npc_2'],
  resources: [],
  ...overrides,
});

const makeAgent = (overrides: Partial<Agent> = {}): Agent => ({
  ...INITIAL_PLAYER,
  id: 'hero_1',
  name: 'Aurelius',
  type: 'PLAYER',
  role: 'HERO',
  icon: 'hero_warrior.png',
  locationId: 'ashwood',
  gold: 120,
  level: 2,
  skillPoints: 1,
  factions: [],
  inventory: [],
  equipment: {},
  knownSpells: [],
  knownAbilities: [],
  activeBuffs: [],
  power: 24,
  stats: {
    ...INITIAL_PLAYER.stats,
    hp: 30,
    maxHp: 40,
    mana: 14,
    maxMana: 20,
    stamina: 15,
    maxStamina: 20,
    ac: 14,
    str: 14,
    dex: 12,
    con: 13,
    int: 10,
    wis: 10,
    cha: 11,
    xp: 50,
    maxXp: 200,
    concentration: 2,
    maxConcentration: 2,
    level: 2,
    name: 'Aurelius',
    class: 'Warrior',
  },
  ...overrides,
});

const makeQuest = (): QuestDefinition => ({
  id: 'q_border_fire',
  title: 'Ashes of the Border',
  summary: 'Uncover who funded the raids along the Ashwood supply line.',
  conditions: [],
  starterCard: {
    title: 'Smoke on the Road',
    npcName: 'Captain Voss',
    icon: 'knight.png',
    locationId: 'ashwood',
    description: 'Captain Voss asks for an envoy.',
    acceptLabel: 'Swear to Investigate',
    refuseLabel: 'Decline',
  },
  steps: [
    {
      id: 'step_1',
      stepNumber: 1,
      title: 'Inspect the Burned Mill',
      objective: 'Travel to Oakhaven and question the miller.',
      locationId: 'oakhaven',
      interactionType: 'LOCATION',
      targetName: 'Oakhaven Mill',
      icon: 'knight.png',
      description: 'Charred timbers still smolder.',
      options: [],
    },
  ],
  rewards: { xp: 100, gold: 50 },
});

test('transitionService builds travel transitions with route, encounter counts, ruins warning, and quick pacing', () => {
  const fromNode = makeNode({ id: 'ashwood', name: 'Ashwood Waystation' });
  const toNode = makeNode({
    id: 'oakhaven',
    name: 'Oakhaven',
    isDestroyed: true,
    stability: 0,
    destroyedSummary: 'Oakhaven was burned to the ground during the siege.',
    presentAgentIds: ['npc_1'],
  });
  const woundedHero = makeAgent({
    stats: { ...makeAgent().stats, hp: 10, maxHp: 40 },
  });

  const payload = buildTravelTransition({
    fromNode,
    toNode,
    player: woundedHero,
    turnCount: 6,
    speed: 'quick',
  });

  assert.equal(payload.kind, 'TRAVEL');
  assert.equal(payload.tone, 'crimson');
  assert.equal(payload.title, 'Ruins of Oakhaven');
  assert.equal(payload.route?.fromName, 'Ashwood Waystation');
  assert.equal(payload.route?.toName, 'Oakhaven');
  assert.equal(payload.route?.toDestroyed, true);
  assert.ok(payload.planningCues.some((c) => c.label === 'Wounded'));
  assert.ok(payload.durationMs < getTransitionDurationMs(3400, 'normal'));
});

test('transitionService builds quest start and devastating quest completion interludes', () => {
  const ashwood = makeNode({ id: 'ashwood', name: 'Ashwood Waystation' });
  const oakhaven = makeNode({ id: 'oakhaven', name: 'Oakhaven' });
  const quest = makeQuest();

  const startPayload = buildQuestStartTransition({
    quest,
    currentLocation: ashwood,
    firstStepLocation: oakhaven,
    player: makeAgent(),
  });

  assert.equal(startPayload.kind, 'QUEST_START');
  assert.equal(startPayload.title, 'Ashes of the Border');
  assert.equal(startPayload.portraitIcon, 'knight.png');
  assert.ok(startPayload.planningCues.some((c) => c.detail.includes('Oakhaven')));

  const completePayload = buildQuestCompleteTransition({
    quest,
    endingTitle: 'Oakhaven in Cinders',
    summaryText: 'You ordered the granaries burned to deny the warlord.',
    consequenceNotes: ['Oakhaven is now Scorched Ruins.', 'Captain Voss was slain.'],
    location: oakhaven,
    isDevastating: true,
  });

  assert.equal(completePayload.kind, 'QUEST_COMPLETE');
  assert.equal(completePayload.tone, 'crimson');
  assert.equal(completePayload.autoAdvance, false);
  assert.equal(completePayload.planningCues[0].emphasis, 'warning');
});

test('transitionService builds camp rest, turn pass, combat start, and realm unlock interludes', () => {
  const loc = makeNode();
  const before = makeAgent({ stats: { ...makeAgent().stats, hp: 18, mana: 4 } });
  const after = makeAgent({ stats: { ...makeAgent().stats, hp: 32, mana: 14 } });

  const camp = buildCampRestTransition({
    location: loc,
    beforePlayer: before,
    afterPlayer: after,
    turnCount: 4,
  });
  assert.equal(camp.kind, 'CAMP_REST');
  assert.equal(camp.tone, 'ember');
  assert.ok(camp.planningCues[0].detail.includes('+14'));

  const turn = buildTurnPassTransition({
    location: loc,
    fromTurn: 4,
    toTurn: 5,
    worldNotes: ['Caravans reached Ironhold safely.'],
  });
  assert.equal(turn.kind, 'TURN_PASS');
  assert.ok(turn.kicker.includes('4 → 5'));

  const foe = makeAgent({ id: 'bandit_1', name: 'Ironfang Raider', type: 'MONSTER', role: 'BOSS' });
  const combat = buildCombatStartTransition({ enemies: [foe], location: loc, player: after });
  assert.equal(combat.kind, 'COMBAT_START');
  assert.equal(combat.tone, 'crimson');
  assert.equal(combat.title, 'Ironfang Raider');

  const unlock = buildRealmUnlockTransition({ location: loc, unlockedCount: 9, player: after });
  assert.equal(unlock.kind, 'REALM_UNLOCK');
  assert.equal(unlock.autoAdvance, false);
  assert.ok(unlock.subtitle?.includes('9 regions'));
  assert.equal(unlock.heroVitals?.hp, 32);
  assert.equal(unlock.heroVitals?.gold, 120);
});

test('transitionService builds campaign entry, quest chapter, and combat aftermath interludes cleanly', () => {
  const ashwood = makeNode({
    id: 'ashwood',
    name: 'Ashwood Waystation',
    controllingFaction: 'NONE',
  });
  const oakhaven = makeNode({ id: 'oakhaven', name: 'Oakhaven' });
  const hero = makeAgent({
    gold: 215,
    stats: { ...makeAgent().stats, hp: 14, maxHp: 40, mana: 12, maxMana: 20 },
  });
  const quest = makeQuest();

  // NONE faction should render as Neutral Territory, never literal "None"
  const neutralTravel = buildTravelTransition({
    fromNode: oakhaven,
    toNode: ashwood,
    player: hero,
    turnCount: 2,
  });
  assert.ok(neutralTravel.planningCues.some((c) => c.label === 'Neutral Territory'));
  assert.ok(!neutralTravel.planningCues.some((c) => c.label === 'None'));
  assert.equal(neutralTravel.heroVitals?.gold, 215);

  // Campaign Entry (New + Continue)
  const entryNew = buildCampaignEntryTransition({
    mode: 'NEW',
    location: ashwood,
    player: hero,
    packName: 'Chronicles of Tymeria',
    turnCount: 0,
    isPrologue: true,
  });
  assert.equal(entryNew.kind, 'CAMPAIGN_ENTRY');
  assert.equal(entryNew.title, 'Entering Ashwood Waystation');
  assert.equal(entryNew.portraitIcon, hero.icon);
  assert.equal(entryNew.heroVitals?.hp, 14);

  const entryContinue = buildCampaignEntryTransition({
    mode: 'CONTINUE',
    location: oakhaven,
    player: hero,
    packName: 'Chronicles of Tymeria',
    turnCount: 9,
  });
  assert.equal(entryContinue.title, 'Returning to Oakhaven');
  assert.ok(entryContinue.kicker.includes('Turn 9'));

  // Mid-quest chapter transition with regional travel route + devastation pause
  const chapter = buildQuestChapterTransition({
    quest,
    completedStepTitle: 'Smoked Out the Scouts',
    nextStep: quest.steps[0],
    currentLocation: ashwood,
    nextStepLocation: oakhaven,
    summaryText: 'The warband fled north toward Oakhaven.',
    consequenceNotes: ['Ashwood bridge was burned behind them.'],
    pathLabel: 'Iron Ledger',
    isDevastating: true,
    player: hero,
  });
  assert.equal(chapter.kind, 'QUEST_CHAPTER');
  assert.equal(chapter.tone, 'crimson');
  assert.equal(chapter.autoAdvance, false);
  assert.equal(chapter.route?.fromName, 'Ashwood Waystation');
  assert.equal(chapter.route?.toName, 'Oakhaven');

  // Combat aftermath (victory + flee)
  const foe = makeAgent({ id: 'bandit_1', name: 'Ironfang Raider', type: 'MONSTER', role: 'BOSS' });
  const victory = buildCombatAftermathTransition({
    outcome: 'VICTORY',
    enemies: [foe],
    location: ashwood,
    player: hero,
    xpGained: 85,
    goldGained: 32,
    lootNames: ['Iron Dagger'],
  });
  assert.equal(victory.kind, 'COMBAT_AFTERMATH');
  assert.equal(victory.tone, 'emerald');
  assert.ok(victory.planningCues[0].detail.includes('+85 XP'));
  assert.ok(victory.planningCues.some((c) => c.label === 'Wounded'));

  const flee = buildCombatAftermathTransition({
    outcome: 'FLEE',
    enemies: [foe],
    location: ashwood,
    player: hero,
  });
  assert.equal(flee.tone, 'slate');
  assert.ok(flee.subtitle?.includes('Ironfang Raider'));

  // Turn pass recap should never duplicate the first world dispatch
  const turn = buildTurnPassTransition({
    location: ashwood,
    fromTurn: 2,
    toTurn: 3,
    worldNotes: ['A Goblin Raider was spotted near The Crossroads.'],
    player: hero,
  });
  assert.notEqual(turn.recapText, turn.planningCues[0].detail);
});
