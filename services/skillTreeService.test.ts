import test from 'node:test';
import assert from 'node:assert/strict';
import { Agent, SkillTreeConfig } from '../types';
import { INITIAL_SKILL_TREE } from '../static/skillTreeData';
import {
  applySkillNodeUpgrade,
  countOwnedItem,
  evaluateSkillNodeUpgrade,
  getSkillTreeDerivedBonuses,
  getUpgradeableNodeCount,
  normalizeSkillTreeConfig,
} from './skillTreeService';
import { statService } from './statService';

const makeTestHero = (overrides: Partial<Agent> = {}): Agent => ({
  id: 'player',
  name: 'Alden',
  type: 'PLAYER',
  role: 'HERO',
  level: 1,
  icon: 'hero_knight.png',
  locationId: 'crossroads',
  gold: 25,
  power: 10,
  stats: {
    name: 'Alden',
    class: 'Vanguard',
    hp: 30,
    maxHp: 30,
    mana: 20,
    maxMana: 20,
    stamina: 8,
    maxStamina: 8,
    concentration: 1,
    maxConcentration: 1,
    str: 10,
    dex: 10,
    con: 10,
    int: 10,
    wis: 10,
    cha: 10,
    ac: 10,
    xp: 100,
    maxXp: 250,
    level: 1,
    unspentStatPoints: 0,
  },
  inventory: [],
  equipment: {},
  activeBuffs: [],
  knownSpells: [],
  knownAbilities: ['quick_slash'],
  resistances: [],
  weaknesses: [],
  factions: [],
  relationships: [],
  questIds: [],
  skillPoints: 1,
  skillTreeRanks: {},
  ...overrides,
});

test('Skill Tree: upgrades with Level-Up Skill Points, XP, OR consumable item under ANY_ONE rule', () => {
  const hero = makeTestHero({
    skillPoints: 1,
    stats: { ...makeTestHero().stats, xp: 90 },
    inventory: [
      { itemId: 'scroll_technique', quantity: 2 },
    ],
  });

  const evalInitial = evaluateSkillNodeUpgrade(hero, INITIAL_SKILL_TREE, 'vanguard_grit');
  assert.equal(evalInitial.canUpgrade, true);
  assert.deepEqual(evalInitial.availableMethods, ['SKILL_POINTS', 'XP', 'ITEMS']);

  // Upgrade Rank 1 with Skill Point
  const rank1 = applySkillNodeUpgrade(hero, INITIAL_SKILL_TREE, 'vanguard_grit', 'SKILL_POINTS');
  assert.equal(rank1.applied, true);
  assert.equal(rank1.newRank, 1);
  assert.equal(rank1.updatedAgent.skillPoints, 0);
  assert.equal(rank1.updatedAgent.stats.con, 11);
  assert.equal(rank1.updatedAgent.stats.xp, 90);
  assert.equal(countOwnedItem(rank1.updatedAgent, 'scroll_technique'), 2);

  // Upgrade Rank 2 by consuming a Technique Scroll item
  const rank2 = applySkillNodeUpgrade(rank1.updatedAgent, INITIAL_SKILL_TREE, 'vanguard_grit', 'ITEMS');
  assert.equal(rank2.applied, true);
  assert.equal(rank2.newRank, 2);
  assert.equal(rank2.updatedAgent.stats.con, 12);
  assert.equal(countOwnedItem(rank2.updatedAgent, 'scroll_technique'), 1);

  // Rank 3 blocked because maxRank is 2
  const evalMaxed = evaluateSkillNodeUpgrade(rank2.updatedAgent, INITIAL_SKILL_TREE, 'vanguard_grit');
  assert.equal(evalMaxed.isMaxed, true);
  assert.equal(evalMaxed.canUpgrade, false);
});

test('Skill Tree: direct XP spend deducts XP and unlocks spells and abilities', () => {
  const hero = makeTestHero({
    skillPoints: 0,
    stats: { ...makeTestHero().stats, xp: 240 },
    skillTreeRanks: { arcanist_attunement: 1 },
  });

  const res = applySkillNodeUpgrade(hero, INITIAL_SKILL_TREE, 'arcanist_warding', 'XP');
  assert.equal(res.applied, true);
  assert.equal(res.updatedAgent.stats.xp, 120);
  assert.equal(res.updatedAgent.knownSpells.some((sp) => sp.id === 'mage_armor'), true);
});

test('Skill Tree: ALL_REQUIRED rule enforces consuming items (e.g. tablet + skill point) atomically', () => {
  const customTree: SkillTreeConfig = {
    ...INITIAL_SKILL_TREE,
    allowSkillPointUpgrade: true,
    allowXpUpgrade: false,
    allowItemUpgrade: true,
    nodes: [
      {
        id: 'tablet_rite',
        branchId: 'vanguard',
        title: 'Tablet Rite',
        description: 'Requires 1 Skill Point AND 2 Ancient Mastery Tablets.',
        icon: 'crown',
        tier: 0,
        column: 0,
        maxRank: 1,
        minLevel: 1,
        prerequisiteNodeIds: [],
        upgradeRule: 'ALL_REQUIRED',
        skillPointCost: 1,
        xpCost: 0,
        itemCosts: [{ itemId: 'tablet_ancients', quantity: 2 }],
        bonuses: { str: 2, maxHp: 10 },
        storyFlagGranted: 'rite_completed',
      },
    ],
  };

  // Only 1 tablet -> blocked
  const lackingHero = makeTestHero({
    skillPoints: 1,
    inventory: [{ itemId: 'tablet_ancients', quantity: 1 }],
  });
  const evalLacking = evaluateSkillNodeUpgrade(lackingHero, customTree, 'tablet_rite');
  assert.equal(evalLacking.canUpgrade, false);
  assert.deepEqual(evalLacking.availableMethods, []);

  // 2 tablets + 1 SP -> allowed and consumes both
  const readyHero = makeTestHero({
    skillPoints: 1,
    inventory: [{ itemId: 'tablet_ancients', quantity: 2 }],
  });
  const evalReady = evaluateSkillNodeUpgrade(readyHero, customTree, 'tablet_rite');
  assert.equal(evalReady.canUpgrade, true);
  assert.deepEqual(evalReady.availableMethods, ['ALL_REQUIRED']);

  const res = applySkillNodeUpgrade(readyHero, customTree, 'tablet_rite', 'ALL_REQUIRED');
  assert.equal(res.applied, true);
  assert.equal(res.updatedAgent.skillPoints, 0);
  assert.equal(countOwnedItem(res.updatedAgent, 'tablet_ancients'), 0);
  assert.equal(res.updatedAgent.inventory.length, 0);
  assert.equal(res.storyFlagGranted, 'rite_completed');
});

test('Skill Tree: item-only mode disables Skill Point and XP upgrades globally', () => {
  const itemOnlyTree: SkillTreeConfig = {
    ...INITIAL_SKILL_TREE,
    allowSkillPointUpgrade: false,
    allowXpUpgrade: false,
    allowItemUpgrade: true,
  };

  const hero = makeTestHero({
    skillPoints: 5,
    stats: { ...makeTestHero().stats, xp: 999 },
    inventory: [],
  });

  const evalBlocked = evaluateSkillNodeUpgrade(hero, itemOnlyTree, 'vanguard_grit');
  assert.equal(evalBlocked.canUpgrade, false);
  assert.equal(evalBlocked.activeSkillPointCost, 0);
  assert.equal(evalBlocked.activeXpCost, 0);

  const heroWithScroll = makeTestHero({
    skillPoints: 0,
    inventory: [{ itemId: 'scroll_technique', quantity: 1 }],
  });
  const evalAllowed = evaluateSkillNodeUpgrade(heroWithScroll, itemOnlyTree, 'vanguard_grit');
  assert.equal(evalAllowed.canUpgrade, true);
  assert.deepEqual(evalAllowed.availableMethods, ['ITEMS']);
});

test('Skill Tree: derived stat bonuses persist through statService.recalculateDerivedStats and level-up grants Skill Points', () => {
  const hero = makeTestHero({
    skillPoints: 0,
    stats: { ...makeTestHero().stats, xp: 0, maxXp: 250 },
  });

  // Level up grants configurable pointsPerLevel (2 SP here)
  const treeWith2Sp: SkillTreeConfig = { ...INITIAL_SKILL_TREE, pointsPerLevel: 2 };
  const lvlResult = statService.grantXp(hero, 250, { skillTree: treeWith2Sp });
  assert.equal(lvlResult.levelsGained, 1);
  assert.equal(lvlResult.skillPointsGained, 2);
  assert.equal(lvlResult.updatedAgent.skillPoints, 2);

  // Unlock vanguard_grit (+1 CON, +6 Max HP)
  const baseRecalc = statService.recalculateDerivedStats(lvlResult.updatedAgent, undefined, treeWith2Sp);
  const upgraded = applySkillNodeUpgrade(baseRecalc, treeWith2Sp, 'vanguard_grit', 'SKILL_POINTS');
  const afterRecalc = statService.recalculateDerivedStats(upgraded.updatedAgent, undefined, treeWith2Sp);

  // +1 CON gives +2 Max HP, plus flat +6 Max HP from node = +8 Max HP total!
  assert.equal(getSkillTreeDerivedBonuses(afterRecalc, treeWith2Sp).maxHp, 6);
  assert.equal(afterRecalc.stats.maxHp, baseRecalc.stats.maxHp + 8);
  assert.ok(getUpgradeableNodeCount(afterRecalc, treeWith2Sp) >= 1);
});

test('Skill Tree: normalizeSkillTreeConfig sanitizes partial payloads safely', () => {
  const normalized = normalizeSkillTreeConfig({ title: 'Custom Tree', pointsPerLevel: 3 });
  assert.equal(normalized.title, 'Custom Tree');
  assert.equal(normalized.pointsPerLevel, 3);
  assert.ok(normalized.branches.length >= 3);
  assert.ok(normalized.nodes.length >= 12);
});
