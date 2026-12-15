import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyUniversalEffects,
  evaluateCondition,
  VariableEvalContext,
} from './variableEngine';
import {
  resolveModuleTrigger,
  SYSTEM_TRIGGER_CATALOG,
} from './moduleTriggerService';
import { alchemyService } from './alchemyService';
import { modService } from './modService';
import {
  buildStoryPackFile,
  installStoryPackFromJson,
  restoreDefaultRealmPack,
} from './storyPackService';
import { buildQuestStepCardAgentAndEvent } from './questService';
import { INITIAL_PLAYER, INITIAL_AGENTS } from '../static/agentData';
import { INITIAL_WORLD_NODES } from '../static/worldData';
import { ITEM_DEFINITIONS } from '../static/itemData';
import { SPELLS } from '../static/spellData';
import { INITIAL_SKILL_TREE } from '../static/skillTreeData';
import { Agent, ItemDefinition, QuestDefinition, Recipe, WorldNode } from '../types';

function setupMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

const clonePlayer = (): Agent => JSON.parse(JSON.stringify(INITIAL_PLAYER));
const cloneLocation = (): WorldNode =>
  JSON.parse(JSON.stringify(Object.values(INITIAL_WORLD_NODES)[0]));
const cloneNpc = (): Agent => {
  const firstNpc = Object.values(INITIAL_AGENTS).find((a) => a.type === 'NPC')!;
  return JSON.parse(JSON.stringify(firstNpc));
};

test('applyUniversalEffects mutates hero class, level, skillPoints, stat points, gear, skill tree ranks, spells, and abilities', () => {
  const player = clonePlayer();
  const target = cloneNpc();
  const location = cloneLocation();
  const firstNode = INITIAL_SKILL_TREE.nodes[0];
  const firstSpell = Object.values(SPELLS)[0];
  const firstWeaponId =
    (Object.values(ITEM_DEFINITIONS) as ItemDefinition[]).find((i) => i.type === 'WEAPON')?.id ||
    'sword_iron';

  const res = applyUniversalEffects(
    [
      { target: 'PLAYER', field: 'stats.class', op: 'SET', value: 'Spellblade' },
      { target: 'PLAYER', field: 'level', op: 'ADD', value: 2 },
      { target: 'PLAYER', field: 'skillPoints', op: 'ADD', value: 3 },
      { target: 'PLAYER', field: 'stats.unspentStatPoints', op: 'ADD', value: 4 },
      { target: 'PLAYER', field: 'equipment.mainHand', op: 'SET', value: firstWeaponId },
      { target: 'PLAYER', field: `skillTreeRanks.${firstNode.id}`, op: 'ADD', value: 2 },
      { target: 'PLAYER', field: 'knownSpells', op: 'PUSH', value: firstSpell.id },
      { target: 'PLAYER', field: 'knownAbilities', op: 'PUSH', value: 'power_strike' },
    ],
    {
      player,
      target,
      location,
      itemsCatalog: ITEM_DEFINITIONS,
      spellsCatalog: SPELLS,
      skillTree: INITIAL_SKILL_TREE,
    }
  );

  assert.equal(res.player.stats.class, 'Spellblade');
  assert.equal(res.player.level, player.level + 2);
  assert.equal(res.player.stats.level, player.level + 2);
  assert.ok(res.player.stats.maxHp >= player.stats.maxHp);
  assert.equal(res.player.skillPoints, (player.skillPoints || 0) + 3);
  assert.equal(
    res.player.stats.unspentStatPoints,
    (player.stats.unspentStatPoints || 0) + 4
  );
  assert.equal(res.player.equipment.mainHand, firstWeaponId);
  assert.equal(
    res.player.skillTreeRanks?.[firstNode.id],
    Math.min(2, firstNode.maxRank)
  );
  assert.ok(res.player.knownSpells.some((s) => s.id === firstSpell.id));
  assert.ok(res.player.knownAbilities.includes('power_strike'));

  const ctx: VariableEvalContext = {
    player: res.player,
    target: res.target,
    location,
  };
  assert.equal(
    evaluateCondition({ type: 'PLAYER_VAR', key: 'stats.class', op: '==', value: 'Spellblade' }, ctx),
    true
  );
  assert.equal(
    evaluateCondition({ type: 'PLAYER_VAR', key: 'equipment.mainHand', op: '==', value: firstWeaponId }, ctx),
    true
  );
  assert.equal(
    evaluateCondition(
      { type: 'PLAYER_VAR', key: `skillTreeRanks.${firstNode.id}`, op: '>=', value: 1 },
      ctx
    ),
    true
  );
  assert.equal(
    evaluateCondition({ type: 'PLAYER_VAR', key: 'knownSpells', op: 'CONTAINS', value: firstSpell.id }, ctx),
    true
  );
  assert.equal(
    evaluateCondition({ type: 'PLAYER_VAR', key: 'knownAbilities', op: 'CONTAINS', value: 'power_strike' }, ctx),
    true
  );

  const unRes = applyUniversalEffects(
    [
      { target: 'PLAYER', field: 'equipment.mainHand', op: 'REMOVE', value: firstWeaponId },
      { target: 'PLAYER', field: `skillTreeRanks.${firstNode.id}`, op: 'SET', value: 0 },
      { target: 'PLAYER', field: 'knownSpells', op: 'REMOVE', value: firstSpell.id },
      { target: 'PLAYER', field: 'knownAbilities', op: 'REMOVE', value: 'power_strike' },
    ],
    {
      player: res.player,
      target: res.target,
      location,
      itemsCatalog: ITEM_DEFINITIONS,
      spellsCatalog: SPELLS,
      skillTree: INITIAL_SKILL_TREE,
    }
  );
  assert.equal(unRes.player.equipment.mainHand, undefined);
  assert.equal(unRes.player.skillTreeRanks?.[firstNode.id], undefined);
  assert.equal(unRes.player.knownSpells.some((s) => s.id === firstSpell.id), false);
  assert.equal(unRes.player.knownAbilities.includes('power_strike'), false);
});

test('moduleTriggerService resolves all RPG module triggers including TRADE override and inline LORE', () => {
  const triggerValues = SYSTEM_TRIGGER_CATALOG.map((t) => t.value);
  for (const required of [
    'COMBAT',
    'TRADE',
    'ALCHEMY',
    'CUTSCENE',
    'LORE',
    'SKILL_TREE',
    'LEVEL_UP',
    'SPELLBOOK',
    'INVENTORY',
    'QUEST_JOURNAL',
    'MAP',
    'CAMP_REST',
    'SIEGE',
    'DEFEND',
    'CLOSE',
  ]) {
    assert.ok(triggerValues.includes(required as any), `Missing ${required} in SYSTEM_TRIGGER_CATALOG`);
  }

  const agentsMap: Record<string, Agent> = JSON.parse(JSON.stringify(INITIAL_AGENTS));
  const merchant = Object.values(agentsMap).find((a) => a.role === 'MERCHANT') || cloneNpc();
  const nonMerchant = Object.values(agentsMap).find((a) => a.id !== merchant.id && a.type === 'NPC') || cloneNpc();

  const tradeOverride = resolveModuleTrigger({
    trigger: 'TRADE',
    targetAgent: nonMerchant,
    agentsMap,
    tradePartnerId: merchant.id,
  });
  assert.equal(tradeOverride.kind, 'TRADE');
  assert.equal(tradeOverride.tradePartnerId, merchant.id);
  assert.equal(tradeOverride.uiPatch?.isTradeOpen, true);

  const inlineLore = resolveModuleTrigger({
    trigger: 'LORE',
    targetAgent: nonMerchant,
    itemsCatalog: ITEM_DEFINITIONS,
    loreTitle: 'Charter of the Black Spire',
    loreText: 'No lantern may burn past midnight beneath the eastern bridge.',
  });
  assert.equal(inlineLore.kind, 'LORE');
  assert.equal(inlineLore.loreItem?.name, 'Charter of the Black Spire');
  assert.equal(
    inlineLore.loreItem?.loreText,
    'No lantern may burn past midnight beneath the eastern bridge.'
  );
  assert.equal(inlineLore.loreItem?.stackable, false);
  assert.equal(inlineLore.loreItem?.rarity, 'common');

  const skillTree = resolveModuleTrigger({ trigger: 'SKILL_TREE' });
  assert.equal(skillTree.kind, 'SKILL_TREE');
  assert.equal(skillTree.uiPatch?.isSkillTreeOpen, true);

  const levelUp = resolveModuleTrigger({ trigger: 'LEVEL_UP' });
  assert.equal(levelUp.kind, 'LEVEL_UP');
  assert.equal(levelUp.uiPatch?.isLevelUpOpen, true);

  const cutscene = resolveModuleTrigger({
    trigger: 'CUTSCENE',
    cutsceneId: 'scene_test_1',
    narratives: [
      {
        id: 'scene_test_1',
        title: 'The Spire Awakens',
        kind: 'CUTSCENE',
        summary: 'A storm breaks over the spire.',
        trigger: { type: 'MANUAL' },
        beats: [{ id: 'b1', heading: 'Stormfront', body: 'Thunder splits the sky.' }],
      },
    ],
  });
  assert.equal(cutscene.kind, 'CUTSCENE');
  assert.equal(cutscene.narrativeScene?.id, 'scene_test_1');

  assert.equal(resolveModuleTrigger({ trigger: undefined }).kind, 'NONE');
});

test('editable alchemy recipes sync through modService, alchemyService, and Story Pack export/import', () => {
  setupMemoryStorage();
  restoreDefaultRealmPack();

  const customRecipe: Recipe = {
    id: 'recipe_moonfire_draught',
    name: 'Moonfire Draught',
    ingredients: ['red_herb', 'blue_herb'],
    result: 'potion_mana_minor',
    baseChance: 80,
    notes: 'Distilled under waning moonlight.',
  };

  modService.upsertRecipe(customRecipe);
  modService.syncRuntimeRegistries();

  const liveRecipes = alchemyService.getRecipes();
  assert.ok(liveRecipes.some((r) => r.id === 'recipe_moonfire_draught'));

  assert.equal(
    alchemyService.getPrediction(['blue_herb', 'red_herb']),
    'potion_mana_minor'
  );

  const brewer = clonePlayer();
  brewer.stats.wis = 10;
  brewer.inventory = [
    { itemId: 'red_herb', quantity: 2 },
    { itemId: 'blue_herb', quantity: 2 },
  ];
  const autoSlots = alchemyService.generateAutoFill(customRecipe, brewer);
  assert.ok(autoSlots);
  assert.equal(autoSlots?.[0], 'red_herb');
  assert.equal(autoSlots?.[1], 'blue_herb');

  const brewSuccess = alchemyService.processAlchemy(
    ['red_herb', 'blue_herb'],
    brewer,
    undefined,
    () => 0.5
  );
  assert.equal(brewSuccess.success, true);
  assert.equal(brewSuccess.resultItemId, 'potion_mana_minor');

  const exported = buildStoryPackFile({
    name: 'Alchemist Pack',
    author: 'Tester',
    version: '1.0.0',
    description: 'Includes Moonfire Draught.',
    mode: 'COMPLETE_STORY',
  });
  assert.ok(
    exported.data.recipes?.some((r) => r.id === 'recipe_moonfire_draught')
  );

  modService.deleteRecipe('recipe_moonfire_draught');
  modService.syncRuntimeRegistries();
  assert.equal(
    alchemyService.getRecipes().some((r) => r.id === 'recipe_moonfire_draught'),
    false
  );

  const importRes = installStoryPackFromJson(JSON.stringify(exported));
  assert.equal(importRes.ok, true);
  assert.ok(
    alchemyService.getRecipes().some((r) => r.id === 'recipe_moonfire_draught')
  );

  restoreDefaultRealmPack();
});

test('buildQuestStepCardAgentAndEvent preserves slot, gold/item gating, and module trigger payloads', () => {
  const quest: QuestDefinition = {
    id: 'q_module_test',
    title: 'Trial of the Guild',
    summary: 'Inspect the guild ledger and barter for supplies.',
    conditions: [],
    rewards: { xp: 50, gold: 25 },
    starterCard: {
      title: 'Guild Envoy',
      npcName: 'Envoy Maris',
      description: 'An envoy awaits.',
      icon: 'merchant.png',
      acceptLabel: 'Accept',
      refuseLabel: 'Decline',
    },
    steps: [
      {
        id: 'step_1',
        stepNumber: 1,
        interactionType: 'NPC',
        targetName: 'Guild Ledger',
        icon: 'scroll.png',
        title: 'The Ledger',
        description: 'Choose your approach at the guildhall.',
        objective: 'Consult the guild archive or barter.',
        options: [
          {
            id: 'opt_lore',
            label: 'Read Charter',
            slot: 'LEFT',
            reqGold: 10,
            reqItemId: 'guild_seal',
            trigger: 'LORE',
            loreTitle: 'Guild Charter',
            loreText: 'All debts are settled in silver or blood.',
          },
          {
            id: 'opt_trade',
            label: 'Barter with Quartermaster',
            slot: 'RIGHT',
            trigger: 'TRADE',
            tradePartnerId: 'npc_merchant_crossroads',
          },
        ],
      },
    ],
  };

  const built = buildQuestStepCardAgentAndEvent(
    quest,
    quest.steps[0],
    0,
    {
      questId: quest.id,
      currentStepIndex: 0,
      currentStepId: 'step_1',
      visitedStepIds: ['step_1'],
      completedObjectives: [],
      questFlags: [],
      branchHistory: [],
      startedAt: Date.now(),
      isCompleted: false,
    },
    'crossroads'
  );

  assert.equal(built.event.options.length, 2);
  const [loreOpt, tradeOpt] = built.event.options;
  assert.equal(loreOpt.slot, 'LEFT');
  assert.equal(loreOpt.action.reqGold, 10);
  assert.equal(loreOpt.action.reqItemId, 'guild_seal');
  assert.equal(loreOpt.action.success?.trigger, 'LORE');
  assert.equal(loreOpt.action.success?.loreTitle, 'Guild Charter');
  assert.equal(
    loreOpt.action.success?.loreText,
    'All debts are settled in silver or blood.'
  );

  assert.equal(tradeOpt.slot, 'RIGHT');
  assert.equal(tradeOpt.action.success?.trigger, 'TRADE');
  assert.equal(tradeOpt.action.success?.tradePartnerId, 'npc_merchant_crossroads');
});
