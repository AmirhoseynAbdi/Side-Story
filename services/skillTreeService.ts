import {
  Ability,
  Agent,
  Attribute,
  ItemDefinition,
  SkillTreeBranch,
  SkillTreeConfig,
  SkillTreeCostRule,
  SkillTreeItemCost,
  SkillTreeNode,
  SkillUpgradePaymentMethod,
  Spell,
} from '../types';
import { INITIAL_SKILL_TREE } from '../static/skillTreeData';
import { ITEM_DEFINITIONS } from '../static/itemData';
import { SPELLS } from '../static/spellData';
import { ABILITIES } from '../static/abilityData';

const ATTRIBUTE_KEYS: Attribute[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

let activeSkillTreeConfig: SkillTreeConfig = INITIAL_SKILL_TREE;

export const setActiveSkillTreeConfig = (tree?: SkillTreeConfig | null): void => {
  activeSkillTreeConfig = normalizeSkillTreeConfig(tree);
};

export const getActiveSkillTreeConfig = (): SkillTreeConfig => activeSkillTreeConfig;

export interface EvaluatedItemCost {
  itemId: string;
  itemName: string;
  required: number;
  owned: number;
  satisfied: boolean;
}

export interface SkillNodeEvaluation {
  node?: SkillTreeNode;
  currentRank: number;
  maxRank: number;
  isMaxed: boolean;
  meetsLevel: boolean;
  meetsPrerequisites: boolean;
  missingPrerequisiteTitles: string[];
  upgradeRule: SkillTreeCostRule;
  activeSkillPointCost: number;
  activeXpCost: number;
  activeItemCosts: EvaluatedItemCost[];
  hasAnyConfiguredCost: boolean;
  canAffordSkillPoints: boolean;
  canAffordXp: boolean;
  canAffordItems: boolean;
  availableMethods: SkillUpgradePaymentMethod[];
  canUpgrade: boolean;
  blockReason?: string;
}

export interface SkillUpgradeResult {
  applied: boolean;
  updatedAgent: Agent;
  newRank: number;
  paymentUsed?: SkillUpgradePaymentMethod;
  consumedSummary: string[];
  grantedSummary: string[];
  storyFlagGranted?: string;
  error?: string;
}

export const normalizeSkillTreeConfig = (
  raw?: Partial<SkillTreeConfig> | null
): SkillTreeConfig => {
  if (!raw || typeof raw !== 'object') {
    return JSON.parse(JSON.stringify(INITIAL_SKILL_TREE));
  }

  const branches: SkillTreeBranch[] =
    Array.isArray(raw.branches) && raw.branches.length > 0
      ? raw.branches
          .filter((b): b is SkillTreeBranch => Boolean(b && typeof b.id === 'string' && b.id.trim()))
          .map((b) => ({
            id: b.id.trim(),
            name: (b.name || b.id).trim(),
            tagline: (b.tagline || '').trim(),
            accentColor: (b.accentColor || '#dfb563').trim(),
            icon: (b.icon || 'sparkles').trim(),
          }))
      : JSON.parse(JSON.stringify(INITIAL_SKILL_TREE.branches));

  const validBranchIds = new Set(branches.map((b) => b.id));
  const fallbackBranchId = branches[0]?.id || 'vanguard';

  const rawNodes = Array.isArray(raw.nodes) ? raw.nodes : INITIAL_SKILL_TREE.nodes;
  const nodes: SkillTreeNode[] = rawNodes
    .filter((n): n is SkillTreeNode => Boolean(n && typeof n.id === 'string' && n.id.trim()))
    .map((n, index) => {
      const cleanedItemCosts: SkillTreeItemCost[] = Array.isArray(n.itemCosts)
        ? n.itemCosts
            .filter((ic) => ic && typeof ic.itemId === 'string' && ic.itemId.trim().length > 0)
            .map((ic) => ({
              itemId: ic.itemId.trim(),
              quantity: Math.max(1, Math.floor(Number(ic.quantity) || 1)),
            }))
        : [];

      const rule: SkillTreeCostRule =
        n.upgradeRule === 'ALL_REQUIRED' ? 'ALL_REQUIRED' : 'ANY_ONE';

      return {
        id: n.id.trim(),
        branchId: validBranchIds.has(n.branchId) ? n.branchId : fallbackBranchId,
        title: (n.title || `Skill ${index + 1}`).trim(),
        description: (n.description || '').trim(),
        icon: (n.icon || 'sparkles').trim(),
        tier: Math.max(0, Math.min(6, Math.floor(Number(n.tier) || 0))),
        column: Math.max(0, Math.min(5, Math.floor(Number(n.column) || 0))),
        maxRank: Math.max(1, Math.min(10, Math.floor(Number(n.maxRank) || 1))),
        minLevel: n.minLevel !== undefined ? Math.max(1, Math.floor(Number(n.minLevel) || 1)) : 1,
        prerequisiteNodeIds: Array.isArray(n.prerequisiteNodeIds)
          ? Array.from(new Set(n.prerequisiteNodeIds.filter((id) => typeof id === 'string' && id.trim() && id !== n.id)))
          : [],
        upgradeRule: rule,
        skillPointCost: Math.max(0, Math.floor(Number(n.skillPointCost) || 0)),
        xpCost: Math.max(0, Math.floor(Number(n.xpCost) || 0)),
        itemCosts: cleanedItemCosts,
        bonuses: n.bonuses && typeof n.bonuses === 'object' ? { ...n.bonuses } : {},
        unlockAbilityId: n.unlockAbilityId?.trim() || undefined,
        unlockSpellId: n.unlockSpellId?.trim() || undefined,
        bonusGold: n.bonusGold ? Math.max(0, Math.floor(Number(n.bonusGold) || 0)) : undefined,
        storyFlagGranted: n.storyFlagGranted?.trim() || undefined,
      };
    });

  return {
    id: (raw.id || INITIAL_SKILL_TREE.id).trim(),
    title: (raw.title || INITIAL_SKILL_TREE.title).trim(),
    subtitle: raw.subtitle !== undefined ? raw.subtitle : INITIAL_SKILL_TREE.subtitle,
    allowSkillPointUpgrade: raw.allowSkillPointUpgrade !== undefined ? Boolean(raw.allowSkillPointUpgrade) : true,
    pointsPerLevel: Math.max(0, Math.min(10, Math.floor(Number(raw.pointsPerLevel ?? INITIAL_SKILL_TREE.pointsPerLevel)))),
    startingSkillPoints: Math.max(0, Math.min(20, Math.floor(Number(raw.startingSkillPoints ?? INITIAL_SKILL_TREE.startingSkillPoints)))),
    allowXpUpgrade: raw.allowXpUpgrade !== undefined ? Boolean(raw.allowXpUpgrade) : true,
    allowItemUpgrade: raw.allowItemUpgrade !== undefined ? Boolean(raw.allowItemUpgrade) : true,
    branches,
    nodes,
  };
};

export const countOwnedItem = (agent: Agent, itemId: string): number => {
  if (!itemId || !Array.isArray(agent.inventory)) return 0;
  return agent.inventory.reduce((sum, entry) => {
    if (entry.itemId === itemId) {
      return sum + Math.max(0, entry.quantity || 0);
    }
    return sum;
  }, 0);
};

export const consumeItemsFromInventory = (
  inventory: Agent['inventory'],
  itemCosts: SkillTreeItemCost[]
): Agent['inventory'] => {
  const next = inventory.map((item) => ({ ...item }));

  for (const cost of itemCosts) {
    let remaining = Math.max(0, Math.floor(cost.quantity || 0));
    if (remaining <= 0) continue;

    for (let i = 0; i < next.length && remaining > 0; i++) {
      if (next[i].itemId !== cost.itemId) continue;
      const available = Math.max(0, next[i].quantity || 0);
      if (available <= remaining) {
        remaining -= available;
        next[i].quantity = 0;
      } else {
        next[i].quantity = available - remaining;
        remaining = 0;
      }
    }
  }

  return next.filter((item) => (item.quantity || 0) > 0);
};

export const getSkillTreeDerivedBonuses = (
  agent: Agent,
  tree: SkillTreeConfig = activeSkillTreeConfig
): { maxHp: number; maxMana: number; maxStamina: number; ac: number } => {
  const totals = { maxHp: 0, maxMana: 0, maxStamina: 0, ac: 0 };
  const ranks = agent.skillTreeRanks;
  if (!ranks || !tree?.nodes?.length) return totals;

  for (const node of tree.nodes) {
    const rank = Math.max(0, Math.floor(ranks[node.id] || 0));
    if (rank <= 0 || !node.bonuses) continue;
    if (node.bonuses.maxHp) totals.maxHp += node.bonuses.maxHp * rank;
    if (node.bonuses.maxMana) totals.maxMana += node.bonuses.maxMana * rank;
    if (node.bonuses.maxStamina) totals.maxStamina += node.bonuses.maxStamina * rank;
    if (node.bonuses.ac) totals.ac += node.bonuses.ac * rank;
  }

  return totals;
};

export const findSpellByIdOrKey = (
  spellIdOrKey: string,
  spellsCatalog: Record<string, Spell> = SPELLS
): Spell | undefined => {
  if (!spellIdOrKey) return undefined;
  if (spellsCatalog[spellIdOrKey]) return spellsCatalog[spellIdOrKey];
  const lower = spellIdOrKey.toLowerCase();
  return Object.values(spellsCatalog).find((sp) => sp.id.toLowerCase() === lower);
};

export const evaluateSkillNodeUpgrade = (
  agent: Agent,
  tree: SkillTreeConfig,
  nodeId: string,
  itemsCatalog: Record<string, ItemDefinition> = ITEM_DEFINITIONS
): SkillNodeEvaluation => {
  const node = tree.nodes.find((n) => n.id === nodeId);
  if (!node) {
    return {
      currentRank: 0,
      maxRank: 1,
      isMaxed: false,
      meetsLevel: false,
      meetsPrerequisites: false,
      missingPrerequisiteTitles: [],
      upgradeRule: 'ANY_ONE',
      activeSkillPointCost: 0,
      activeXpCost: 0,
      activeItemCosts: [],
      hasAnyConfiguredCost: false,
      canAffordSkillPoints: false,
      canAffordXp: false,
      canAffordItems: false,
      availableMethods: [],
      canUpgrade: false,
      blockReason: 'Skill node not found.',
    };
  }

  const ranks = agent.skillTreeRanks || {};
  const currentRank = Math.max(0, Math.floor(ranks[node.id] || 0));
  const maxRank = Math.max(1, node.maxRank || 1);
  const isMaxed = currentRank >= maxRank;

  const heroLevel = agent.stats?.level || agent.level || 1;
  const requiredLevel = Math.max(1, node.minLevel || 1);
  const meetsLevel = heroLevel >= requiredLevel;

  const missingPrerequisiteTitles: string[] = [];
  for (const prereqId of node.prerequisiteNodeIds || []) {
    if ((ranks[prereqId] || 0) < 1) {
      const prereqNode = tree.nodes.find((n) => n.id === prereqId);
      missingPrerequisiteTitles.push(prereqNode?.title || prereqId);
    }
  }
  const meetsPrerequisites = missingPrerequisiteTitles.length === 0;

  const activeSkillPointCost = tree.allowSkillPointUpgrade
    ? Math.max(0, Math.floor(node.skillPointCost || 0))
    : 0;
  const activeXpCost = tree.allowXpUpgrade
    ? Math.max(0, Math.floor(node.xpCost || 0))
    : 0;
  const activeItemCosts: EvaluatedItemCost[] = tree.allowItemUpgrade
    ? (node.itemCosts || [])
        .filter((ic) => ic.itemId && ic.quantity > 0)
        .map((ic) => {
          const owned = countOwnedItem(agent, ic.itemId);
          const itemDef = itemsCatalog[ic.itemId];
          return {
            itemId: ic.itemId,
            itemName: itemDef?.name || ic.itemId,
            required: ic.quantity,
            owned,
            satisfied: owned >= ic.quantity,
          };
        })
    : [];

  const hasAnyConfiguredCost =
    activeSkillPointCost > 0 || activeXpCost > 0 || activeItemCosts.length > 0;

  const canAffordSkillPoints =
    activeSkillPointCost > 0 && (agent.skillPoints || 0) >= activeSkillPointCost;
  const canAffordXp =
    activeXpCost > 0 && (agent.stats?.xp || 0) >= activeXpCost;
  const canAffordItems =
    activeItemCosts.length > 0 && activeItemCosts.every((ic) => ic.satisfied);

  const availableMethods: SkillUpgradePaymentMethod[] = [];
  if (!isMaxed && meetsLevel && meetsPrerequisites && hasAnyConfiguredCost) {
    if (node.upgradeRule === 'ALL_REQUIRED') {
      const spOk = activeSkillPointCost === 0 || canAffordSkillPoints;
      const xpOk = activeXpCost === 0 || canAffordXp;
      const itemsOk = activeItemCosts.length === 0 || canAffordItems;
      if (spOk && xpOk && itemsOk) {
        availableMethods.push('ALL_REQUIRED');
      }
    } else {
      if (canAffordSkillPoints) availableMethods.push('SKILL_POINTS');
      if (canAffordXp) availableMethods.push('XP');
      if (canAffordItems) availableMethods.push('ITEMS');
    }
  }

  let blockReason: string | undefined;
  if (isMaxed) {
    blockReason = 'Mastered (max rank reached).';
  } else if (!meetsPrerequisites) {
    blockReason = `Requires ${missingPrerequisiteTitles.join(', ')}.`;
  } else if (!meetsLevel) {
    blockReason = `Requires Hero Level ${requiredLevel}.`;
  } else if (!hasAnyConfiguredCost) {
    blockReason = 'No upgrade method is enabled for this skill.';
  } else if (availableMethods.length === 0) {
    blockReason =
      node.upgradeRule === 'ALL_REQUIRED'
        ? 'Missing one or more required upgrade resources.'
        : 'Not enough Skill Points, XP, or required items.';
  }

  return {
    node,
    currentRank,
    maxRank,
    isMaxed,
    meetsLevel,
    meetsPrerequisites,
    missingPrerequisiteTitles,
    upgradeRule: node.upgradeRule,
    activeSkillPointCost,
    activeXpCost,
    activeItemCosts,
    hasAnyConfiguredCost,
    canAffordSkillPoints,
    canAffordXp,
    canAffordItems,
    availableMethods,
    canUpgrade: availableMethods.length > 0,
    blockReason,
  };
};

export const applySkillNodeUpgrade = (
  agent: Agent,
  tree: SkillTreeConfig,
  nodeId: string,
  paymentMethod: SkillUpgradePaymentMethod,
  options?: {
    itemsCatalog?: Record<string, ItemDefinition>;
    spellsCatalog?: Record<string, Spell>;
    abilitiesCatalog?: Record<string, Ability>;
  }
): SkillUpgradeResult => {
  const itemsCatalog = options?.itemsCatalog || ITEM_DEFINITIONS;
  const spellsCatalog = options?.spellsCatalog || SPELLS;
  const abilitiesCatalog = options?.abilitiesCatalog || ABILITIES;

  const evaluation = evaluateSkillNodeUpgrade(agent, tree, nodeId, itemsCatalog);
  if (!evaluation.node) {
    return {
      applied: false,
      updatedAgent: agent,
      newRank: 0,
      consumedSummary: [],
      grantedSummary: [],
      error: 'Skill node not found.',
    };
  }

  if (!evaluation.availableMethods.includes(paymentMethod)) {
    return {
      applied: false,
      updatedAgent: agent,
      newRank: evaluation.currentRank,
      consumedSummary: [],
      grantedSummary: [],
      error: evaluation.blockReason || 'Selected upgrade payment method is unavailable.',
    };
  }

  const node = evaluation.node;
  const updated = JSON.parse(JSON.stringify(agent)) as Agent;
  const consumedSummary: string[] = [];
  const grantedSummary: string[] = [];

  // 1. Deduct payment cost(s)
  if (paymentMethod === 'SKILL_POINTS' || (paymentMethod === 'ALL_REQUIRED' && evaluation.activeSkillPointCost > 0)) {
    updated.skillPoints = Math.max(0, (updated.skillPoints || 0) - evaluation.activeSkillPointCost);
    consumedSummary.push(`${evaluation.activeSkillPointCost} Skill Point${evaluation.activeSkillPointCost === 1 ? '' : 's'}`);
  }

  if (paymentMethod === 'XP' || (paymentMethod === 'ALL_REQUIRED' && evaluation.activeXpCost > 0)) {
    updated.stats.xp = Math.max(0, (updated.stats.xp || 0) - evaluation.activeXpCost);
    consumedSummary.push(`${evaluation.activeXpCost} XP`);
  }

  if (paymentMethod === 'ITEMS' || (paymentMethod === 'ALL_REQUIRED' && evaluation.activeItemCosts.length > 0)) {
    const rawItemCosts: SkillTreeItemCost[] = evaluation.activeItemCosts.map((c) => ({
      itemId: c.itemId,
      quantity: c.required,
    }));
    updated.inventory = consumeItemsFromInventory(updated.inventory || [], rawItemCosts);
    evaluation.activeItemCosts.forEach((c) => {
      consumedSummary.push(`${c.required}× ${c.itemName}`);
    });
  }

  // 2. Increment rank
  updated.skillTreeRanks = { ...(updated.skillTreeRanks || {}) };
  const newRank = evaluation.currentRank + 1;
  updated.skillTreeRanks[node.id] = newRank;

  // 3. Apply primary attribute bonuses directly to agent stats
  if (node.bonuses) {
    for (const attr of ATTRIBUTE_KEYS) {
      const delta = node.bonuses[attr];
      if (delta && delta !== 0) {
        updated.stats[attr] = (updated.stats[attr] || 10) + delta;
        grantedSummary.push(`${delta > 0 ? '+' : ''}${delta} ${attr.toUpperCase()}`);
      }
    }
    if (node.bonuses.maxHp) grantedSummary.push(`+${node.bonuses.maxHp} Max HP`);
    if (node.bonuses.maxMana) grantedSummary.push(`+${node.bonuses.maxMana} Max MP`);
    if (node.bonuses.maxStamina) grantedSummary.push(`+${node.bonuses.maxStamina} Max Stamina`);
    if (node.bonuses.ac) grantedSummary.push(`+${node.bonuses.ac} AC`);
  }

  // 4. Unlock ability (on any rank if not already learned)
  if (node.unlockAbilityId) {
    updated.knownAbilities = Array.isArray(updated.knownAbilities) ? [...updated.knownAbilities] : [];
    if (!updated.knownAbilities.includes(node.unlockAbilityId)) {
      updated.knownAbilities.push(node.unlockAbilityId);
      const abil = abilitiesCatalog[node.unlockAbilityId];
      grantedSummary.push(`Ability: ${abil?.name || node.unlockAbilityId}`);
    }
  }

  // 5. Unlock spell (on any rank if not already known)
  if (node.unlockSpellId) {
    const spell = findSpellByIdOrKey(node.unlockSpellId, spellsCatalog);
    if (spell) {
      updated.knownSpells = Array.isArray(updated.knownSpells) ? [...updated.knownSpells] : [];
      if (!updated.knownSpells.some((sp) => sp.id === spell.id)) {
        updated.knownSpells.push(spell);
        grantedSummary.push(`Spell: ${spell.name}`);
      }
    }
  }

  // 6. Bonus gold
  if (node.bonusGold && node.bonusGold > 0) {
    updated.gold = (updated.gold || 0) + node.bonusGold;
    grantedSummary.push(`+${node.bonusGold}g`);
  }

  return {
    applied: true,
    updatedAgent: updated,
    newRank,
    paymentUsed: paymentMethod,
    consumedSummary,
    grantedSummary,
    storyFlagGranted: node.storyFlagGranted,
  };
};

export const getUpgradeableNodeCount = (
  agent: Agent,
  tree: SkillTreeConfig,
  itemsCatalog: Record<string, ItemDefinition> = ITEM_DEFINITIONS
): number => {
  if (!agent || !tree?.nodes?.length) return 0;
  return tree.nodes.reduce((count, node) => {
    return evaluateSkillNodeUpgrade(agent, tree, node.id, itemsCatalog).canUpgrade
      ? count + 1
      : count;
  }, 0);
};

export const getTotalUnlockedSkillRanks = (agent: Agent): number => {
  if (!agent?.skillTreeRanks) return 0;
  return Object.values(agent.skillTreeRanks).reduce((sum, rank) => sum + Math.max(0, rank || 0), 0);
};

export const getSkillTreeRequiredItemIds = (tree: SkillTreeConfig): string[] => {
  const ids = new Set<string>();
  for (const node of tree.nodes || []) {
    for (const ic of node.itemCosts || []) {
      if (ic.itemId) ids.add(ic.itemId);
    }
  }
  return Array.from(ids);
};
