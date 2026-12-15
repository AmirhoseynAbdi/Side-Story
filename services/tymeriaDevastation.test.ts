import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_WORLD_NODES } from '../static/worldData';
import { INITIAL_AGENTS } from '../static/agentData';
import { INITIAL_QUESTS } from '../static/questData';
import { INITIAL_FACTIONS } from '../static/factionData';
import { ITEM_DEFINITIONS } from '../static/itemData';
import { MOB_TEMPLATES } from '../static/mobData';
import { INITIAL_SKILL_TREE } from '../static/skillTreeData';
import {
  applyQuestWorldImpact,
  applyStoryWorldChanges,
  computeRealmPulse,
  simulateWorldTurnTick,
} from './realmService';
import { getEligibleQuestStarters } from './questService';
import { spawnService } from './spawnService';
import { assetService } from './assetService';
import { Agent, PlayerQuestState, WorldNode } from '../types';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const EMPTY_QUEST_STATE: PlayerQuestState = {
  activeQuests: {},
  completedQuestIds: [],
  focusedQuestId: null,
  refusedQuestIdsThisTurn: [],
};

test('DESTROY_LOCATION transforms a city into Scorched Ruins, kills casualties, and stays ruined across world ticks', () => {
  const nodes = clone(INITIAL_WORLD_NODES);
  const agents = clone(INITIAL_AGENTS);

  const res = applyStoryWorldChanges(
    [
      {
        kind: 'DESTROY_LOCATION',
        locationId: 'oakhaven_town',
        ruinedName: 'Ashes of Oakhaven',
        ruinedDescription: 'Charred timbers and ash-scavengers.',
        casualtyAgentIds: ['npc_innkeeper_bram', 'npc_broker_tamsin'],
        causeOfDeath: 'Burned during the Inquisition granary purge.',
        summary: 'Oakhaven Market Town Destroyed',
      },
    ],
    agents,
    nodes,
    'player',
    { deadAgentIds: [], destroyedFactionIds: [], factions: INITIAL_FACTIONS }
  );

  const ruined = res.worldNodes.oakhaven_town;
  assert.equal(ruined.isDestroyed, true);
  assert.equal(ruined.name, 'Ashes of Oakhaven');
  assert.equal(ruined.stability, 0);
  assert.equal(ruined.controllingFaction, 'NONE');
  assert.equal(ruined.associatedAgentId, undefined);
  assert.ok(ruined.presentAgentIds.includes('npc_ruin_survivor'));
  assert.ok(ruined.presentAgentIds.includes('npc_ash_scavenger'));
  assert.ok(!ruined.presentAgentIds.includes('npc_innkeeper_bram'));
  assert.ok(!ruined.presentAgentIds.includes('npc_broker_tamsin'));

  assert.equal(res.agents.npc_innkeeper_bram.isDead, true);
  assert.equal(res.agents.npc_broker_tamsin.isDead, true);
  assert.ok(res.deadAgentIds.includes('npc_innkeeper_bram'));
  assert.ok(res.deadAgentIds.includes('npc_broker_tamsin'));
  assert.ok(res.destroyedLocationIds.includes('oakhaven_town'));

  // World ticks must never regenerate stability or re-flag a destroyed location
  const afterTick = simulateWorldTurnTick(res.worldNodes, 25);
  assert.equal(afterTick.worldNodes.oakhaven_town.isDestroyed, true);
  assert.equal(afterTick.worldNodes.oakhaven_town.stability, 0);
});

test('KILL_AGENT permanently removes NPC from all nodes, blocks their quest starters, and prevents respawning', () => {
  const nodes = clone(INITIAL_WORLD_NODES);
  const agents = clone(INITIAL_AGENTS);
  const player = clone(agents.player);
  player.stats.level = 5;

  const res = applyStoryWorldChanges(
    [
      {
        kind: 'KILL_AGENT',
        agentId: 'npc_mara_blackflag',
        causeOfDeath: 'Slain atop the Millbrook weir catwalk.',
        summary: 'Black-Flag Mara Slain',
      },
      {
        kind: 'KILL_AGENT',
        agentId: 'npc_ferryman_garrick',
        causeOfDeath: 'Lost to the river.',
        summary: 'Ferryman Garrick Slain',
      },
    ],
    agents,
    nodes,
    'player',
    { deadAgentIds: [], destroyedFactionIds: [], factions: INITIAL_FACTIONS }
  );

  assert.equal(res.agents.npc_mara_blackflag.isDead, true);
  assert.equal(res.agents.npc_mara_blackflag.stats.hp, 0);
  assert.equal(res.agents.npc_mara_blackflag.locationId, '');
  for (const node of Object.values(res.worldNodes) as WorldNode[]) {
    assert.ok(!node.presentAgentIds.includes('npc_mara_blackflag'));
  }

  // Quest starter belonging to slain NPC npc_ferryman_garrick must no longer appear in Millbrook
  const eligibleMillbrook = getEligibleQuestStarters(
    INITIAL_QUESTS,
    player,
    res.worldNodes.millbrook_town,
    res.agents,
    EMPTY_QUEST_STATE,
    res.deadAgentIds
  );
  assert.equal(
    eligibleMillbrook.some((q) => q.id === 'quest_millbrook_floodgates'),
    false,
    'Quest starter must be blocked once its starter NPC is permanently slain'
  );

  // Spawn service must strip dead agents even if stale and never resurrect them
  const staleMillbrook = {
    ...res.worldNodes.millbrook_town,
    presentAgentIds: [...res.worldNodes.millbrook_town.presentAgentIds, 'npc_mara_blackflag'],
  };
  const spawnRes = spawnService.processSpawns(staleMillbrook, res.agents);
  assert.equal(spawnRes.updatedAgents.npc_mara_blackflag, undefined);
  assert.ok(!spawnRes.updatedNode.presentAgentIds.includes('npc_mara_blackflag'));
});

test('DESTROY_FACTION dissolves faction, strips territories, locks standing to -100, and removes active rivalries', () => {
  const nodes = clone(INITIAL_WORLD_NODES);
  const agents = clone(INITIAL_AGENTS);
  const standings: Record<string, number> = {
    CROWN: 20,
    MERCHANTS: 15,
    HORDE: -65,
  };
  const baseQuest = clone(INITIAL_QUESTS.find((q) => q.id === 'quest_oakhaven_granary_torch')!);
  baseQuest.worldImpact = {
    worldChanges: [
      {
        kind: 'DESTROY_FACTION',
        factionId: 'MERCHANTS',
        summary: 'Oakhaven Syndicate Shattered',
      },
    ],
    factionDeltas: { MERCHANTS: 50, CROWN: 15 },
    chronicleTitle: 'Syndicate Shattered',
    chronicleSummary: 'Oakhaven Syndicate ceased to exist.',
  };

  const impact = applyQuestWorldImpact(
    baseQuest,
    nodes,
    agents,
    'player',
    [],
    standings,
    INITIAL_FACTIONS,
    12,
    [],
    []
  );

  assert.ok(impact.destroyedFactionIds.includes('MERCHANTS'));
  assert.equal(impact.factionStandings.MERCHANTS, -100);
  assert.equal(impact.factionStandings.CROWN, 35);
  assert.equal(impact.worldNodes.oakhaven_town.controllingFaction, 'NONE');
  assert.equal(impact.worldNodes.millbrook_town.controllingFaction, 'NONE');

  const pulse = computeRealmPulse(
    impact.worldNodes,
    INITIAL_FACTIONS,
    impact.factionStandings,
    impact.destroyedFactionIds
  );
  assert.equal(pulse.territoryCounts.MERCHANTS || 0, 0);
  assert.equal(
    pulse.activeTensions.some(
      (t) => t.factionA.id === 'MERCHANTS' || t.factionB.id === 'MERCHANTS'
    ),
    false,
    'Shattered factions should no longer appear in active rivalries'
  );
});

test('Tymeria showcase integrity: dense world decks, 12 interlocking quests, valid items/mobs/portraits, and Skill Tree relics', () => {
  // 1. All presentAgentIds exist in INITIAL_AGENTS & every major hub has >= 6 cards
  const majorHubs = [
    'crossroads',
    'highhaven_city',
    'oakhaven_town',
    'millbrook_town',
    'ironhold',
    'alerion',
    'eldoria',
    'whispering_woods',
  ];
  for (const [nodeId, node] of Object.entries(INITIAL_WORLD_NODES)) {
    for (const agentId of node.presentAgentIds) {
      assert.ok(
        INITIAL_AGENTS[agentId],
        `World node "${nodeId}" references missing agent "${agentId}"`
      );
    }
    if (node.ruinedAgentIds) {
      for (const ruinAgentId of node.ruinedAgentIds) {
        assert.ok(
          INITIAL_AGENTS[ruinAgentId],
          `World node "${nodeId}" ruinedAgentIds references missing agent "${ruinAgentId}"`
        );
      }
    }
    if (majorHubs.includes(nodeId)) {
      const nonPlayerCount = node.presentAgentIds.filter((id) => id !== 'player').length;
      assert.ok(
        nonPlayerCount >= 6,
        `Major hub "${nodeId}" should have at least 6 non-player encounter cards (found ${nonPlayerCount})`
      );
    }
  }

  // 2. All 12 quests reference valid locations, items, combat enemies, and devastation targets
  assert.ok(INITIAL_QUESTS.length >= 12, `Expected >= 12 Tymeria quests, found ${INITIAL_QUESTS.length}`);
  const validFactionIds = new Set(INITIAL_FACTIONS.map((f) => f.id));
  let destroyLocationCount = 0;
  let killAgentCount = 0;
  let destroyFactionCount = 0;

  for (const quest of INITIAL_QUESTS) {
    assert.ok(
      INITIAL_WORLD_NODES[quest.starterCard.locationId],
      `Quest "${quest.id}" starter location "${quest.starterCard.locationId}" does not exist`
    );
    if (quest.starterCard.targetAgentId) {
      assert.ok(
        INITIAL_AGENTS[quest.starterCard.targetAgentId],
        `Quest "${quest.id}" starter targetAgentId "${quest.starterCard.targetAgentId}" does not exist`
      );
    }
    for (const itemId of quest.rewards.itemIds || []) {
      assert.ok(ITEM_DEFINITIONS[itemId], `Quest "${quest.id}" reward item "${itemId}" missing`);
    }

    const inspectChanges = (changes?: { kind: string; locationId?: string; agentId?: string; factionId?: string; casualtyAgentIds?: string[] }[]) => {
      for (const chg of changes || []) {
        if (chg.kind === 'DESTROY_LOCATION') {
          destroyLocationCount += 1;
          assert.ok(chg.locationId && INITIAL_WORLD_NODES[chg.locationId], `Invalid DESTROY_LOCATION target in ${quest.id}`);
          for (const cas of chg.casualtyAgentIds || []) {
            assert.ok(INITIAL_AGENTS[cas], `Invalid casualty "${cas}" in ${quest.id}`);
          }
        }
        if (chg.kind === 'KILL_AGENT') {
          killAgentCount += 1;
          assert.ok(chg.agentId && INITIAL_AGENTS[chg.agentId], `Invalid KILL_AGENT target "${chg.agentId}" in ${quest.id}`);
        }
        if (chg.kind === 'DESTROY_FACTION') {
          destroyFactionCount += 1;
          assert.ok(chg.factionId && validFactionIds.has(chg.factionId), `Invalid DESTROY_FACTION target "${chg.factionId}" in ${quest.id}`);
        }
      }
    };

    inspectChanges(quest.worldImpact?.worldChanges);
    for (const step of quest.steps) {
      for (const opt of step.options) {
        if (opt.combatEnemyId) {
          assert.ok(
            MOB_TEMPLATES[opt.combatEnemyId] || INITIAL_AGENTS[opt.combatEnemyId],
            `Quest "${quest.id}" option "${opt.id}" references missing enemy "${opt.combatEnemyId}"`
          );
        }
        if (opt.rewardItemId) {
          assert.ok(
            ITEM_DEFINITIONS[opt.rewardItemId],
            `Quest "${quest.id}" option "${opt.id}" references missing rewardItemId "${opt.rewardItemId}"`
          );
        }
        inspectChanges(opt.worldChanges);
        inspectChanges(opt.worldImpactOverride?.worldChanges);
      }
    }
  }

  assert.ok(destroyLocationCount >= 6, `Expected >= 6 DESTROY_LOCATION outcomes, got ${destroyLocationCount}`);
  assert.ok(killAgentCount >= 7, `Expected >= 7 KILL_AGENT outcomes, got ${killAgentCount}`);
  assert.ok(destroyFactionCount >= 5, `Expected >= 5 DESTROY_FACTION outcomes, got ${destroyFactionCount}`);

  // 3. Skill Tree relic costs all exist in ITEM_DEFINITIONS
  assert.ok(INITIAL_SKILL_TREE.nodes.length >= 15, 'Expected >= 15 Tymeria Skill Tree nodes');
  for (const node of INITIAL_SKILL_TREE.nodes) {
    for (const cost of node.itemCosts || []) {
      assert.ok(
        ITEM_DEFINITIONS[cost.itemId],
        `Skill tree node "${node.id}" itemCost "${cost.itemId}" missing from ITEM_DEFINITIONS`
      );
    }
  }

  // 4. All 6 Tymeria leader portraits resolve to consistent 16-bit transparent pixel-art PNGs
  const generatedPngPortraits = [
    'lord_vane.png',
    'archmage_voss.png',
    'warden_veyra.png',
    'mara_blackflag.png',
    'inquisitor_cassian.png',
    'matriarch_dagna.png',
  ];
  for (const key of generatedPngPortraits) {
    const url = assetService.getAvatarUrl(key);
    assert.ok(
      url.startsWith('/assets/images/lowres_npc_') && url.endsWith('.png'),
      `Portrait "${key}" should resolve to 16-bit transparent pixel PNG, got "${url}"`
    );
  }
});
