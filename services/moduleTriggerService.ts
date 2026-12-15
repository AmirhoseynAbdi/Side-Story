import { Agent, ItemDefinition, NarrativeScene, SystemTrigger } from '../types';

export interface ModuleTriggerMeta {
  value: SystemTrigger;
  label: string;
  shortLabel: string;
  category: 'COMBAT' | 'COMMERCE' | 'CHARACTER' | 'WORLD' | 'STORY';
  description: string;
}

export const SYSTEM_TRIGGER_CATALOG: ModuleTriggerMeta[] = [
  {
    value: 'COMBAT',
    label: 'Start Combat (Battle Module)',
    shortLabel: 'Combat',
    category: 'COMBAT',
    description: 'Launches tactical turn-based combat against the encounter card or chosen enemy.',
  },
  {
    value: 'TRADE',
    label: 'Open Merchant Trade',
    shortLabel: 'Trade',
    category: 'COMMERCE',
    description: 'Opens the merchant barter & haggle screen with the card NPC or selected trader.',
  },
  {
    value: 'ALCHEMY',
    label: 'Open Alchemy Brewing',
    shortLabel: 'Alchemy',
    category: 'COMMERCE',
    description: 'Opens the potion brewing table using the hero’s herbs, reagents, and recipes.',
  },
  {
    value: 'CUTSCENE',
    label: 'Play Cutscene / Narrative',
    shortLabel: 'Cutscene',
    category: 'STORY',
    description: 'Plays a full-screen illustrated cutscene or cinematic sequence.',
  },
  {
    value: 'LORE',
    label: 'Open Lore Scroll / Codex',
    shortLabel: 'Lore',
    category: 'STORY',
    description: 'Opens the illustrated Lore Reader with a book item or custom director manuscript.',
  },
  {
    value: 'SKILL_TREE',
    label: 'Open Skill Tree',
    shortLabel: 'Skill Tree',
    category: 'CHARACTER',
    description: 'Opens the hero Skill Tree panel directly (great for trainers, shrines, and mentors).',
  },
  {
    value: 'LEVEL_UP',
    label: 'Open Level Up / Stat Training',
    shortLabel: 'Level Up',
    category: 'CHARACTER',
    description: 'Opens the Level Up & Attribute Upgrade modal directly from the card.',
  },
  {
    value: 'SPELLBOOK',
    label: 'Open Grimoire / Spellbook',
    shortLabel: 'Spellbook',
    category: 'CHARACTER',
    description: 'Opens the hero Magic & Spells screen directly.',
  },
  {
    value: 'INVENTORY',
    label: 'Open Inventory & Gear',
    shortLabel: 'Inventory',
    category: 'CHARACTER',
    description: 'Opens the hero Inventory & Equipment screen directly.',
  },
  {
    value: 'QUEST_JOURNAL',
    label: 'Open Quest Journal',
    shortLabel: 'Journal',
    category: 'STORY',
    description: 'Opens the Quest Journal & Realm Chronicle modal.',
  },
  {
    value: 'MAP',
    label: 'Open World Map',
    shortLabel: 'World Map',
    category: 'WORLD',
    description: 'Opens the interactive World Map for travel and quest tracking.',
  },
  {
    value: 'CAMP_REST',
    label: 'Trigger Camp Rest & Recovery',
    shortLabel: 'Camp Rest',
    category: 'WORLD',
    description: 'Rests at camp/inn/shrine to restore vitals and advance the realm with a transition.',
  },
  {
    value: 'SIEGE',
    label: 'Start Siege Assault',
    shortLabel: 'Siege',
    category: 'COMBAT',
    description: 'Launches an attacker-side siege battle at the current settlement.',
  },
  {
    value: 'DEFEND',
    label: 'Defend Settlement',
    shortLabel: 'Defend',
    category: 'COMBAT',
    description: 'Launches a defender-side siege battle alongside local leaders.',
  },
  {
    value: 'CLOSE',
    label: 'Close / Leave Encounter',
    shortLabel: 'Leave',
    category: 'WORLD',
    description: 'Dismisses the current card encounter immediately.',
  },
];

export interface ResolveModuleTriggerInput {
  trigger?: SystemTrigger;
  targetAgent?: Agent;
  agentsMap?: Record<string, Agent>;
  itemsCatalog?: Record<string, ItemDefinition>;
  narratives?: NarrativeScene[];
  tradePartnerId?: string;
  cutsceneId?: string;
  loreItemId?: string;
  loreTitle?: string;
  loreText?: string;
}

export interface ResolvedModuleTriggerAction {
  kind:
    | 'NONE'
    | 'COMBAT'
    | 'SIEGE'
    | 'DEFEND'
    | 'TRADE'
    | 'ALCHEMY'
    | 'MAP'
    | 'CUTSCENE'
    | 'SKILL_TREE'
    | 'LEVEL_UP'
    | 'LORE'
    | 'SPELLBOOK'
    | 'INVENTORY'
    | 'QUEST_JOURNAL'
    | 'CAMP_REST'
    | 'CLOSE';
  uiPatch?: Record<string, boolean>;
  tradePartnerId?: string;
  loreItem?: ItemDefinition;
  narrativeScene?: NarrativeScene;
  summaryLabel?: string;
}

export function buildLoreItemForTrigger(input: {
  loreItemId?: string;
  loreTitle?: string;
  loreText?: string;
  targetAgent?: Agent;
  itemsCatalog?: Record<string, ItemDefinition>;
}): ItemDefinition {
  const catalog = input.itemsCatalog || {};
  const idKey = input.loreItemId?.trim();
  if (idKey && catalog[idKey]) {
    return catalog[idKey];
  }

  const customTitle = input.loreTitle?.trim();
  const customText = input.loreText?.trim();
  if (customTitle || customText) {
    return {
      id: `inline_lore_${Date.now()}`,
      name: customTitle || input.targetAgent?.name || 'Chronicle Manuscript',
      type: 'LORE',
      value: 0,
      icon: 'scroll.png',
      stackable: false,
      rarity: 'common',
      description: customTitle ? `Recorded by ${input.targetAgent?.name || 'the Realm'}` : 'Ancient Chronicle Entry',
      loreText: customText || input.targetAgent?.dialogues?.[0] || 'The ink has faded, yet its warning endures.',
      loreFont: 'serif',
    };
  }

  const fallbackLoreItem = Object.values(catalog).find(
    (item) => item.type === 'LORE' || Boolean(item.loreText?.trim())
  );
  if (fallbackLoreItem) {
    return fallbackLoreItem;
  }

  return {
    id: `fallback_lore_${input.targetAgent?.id || 'chronicle'}`,
    name: input.targetAgent?.name ? `${input.targetAgent.name}'s Chronicle` : 'Chronicle Entry',
    type: 'LORE',
    value: 0,
    icon: 'scroll.png',
    stackable: false,
    rarity: 'common',
    description: 'Archival note discovered during your journey.',
    loreText:
      input.targetAgent?.dialogues?.join('\n\n') ||
      'An weathered page torn from a traveler’s journal, hinting at deeper secrets across Tymeria.',
    loreFont: 'serif',
  };
}

export function resolveTradePartnerId(
  explicitTradePartnerId: string | undefined,
  targetAgent: Agent | undefined,
  agentsMap: Record<string, Agent> | undefined
): string | undefined {
  const agents = agentsMap || {};
  const explicit = explicitTradePartnerId?.trim();
  if (explicit && agents[explicit]) return explicit;
  if (targetAgent && agents[targetAgent.id] && targetAgent.type !== 'PLAYER') {
    return targetAgent.id;
  }
  const anyMerchant = Object.values(agents).find(
    (a) => a.type === 'NPC' && (a.role === 'MERCHANT' || a.role === 'ALCHEMIST') && !a.isDead
  );
  if (anyMerchant) return anyMerchant.id;
  const anyNpc = Object.values(agents).find((a) => a.type === 'NPC' && !a.isDead);
  return anyNpc?.id;
}

export function resolveModuleTrigger(
  input: ResolveModuleTriggerInput
): ResolvedModuleTriggerAction {
  const { trigger } = input;
  if (!trigger) return { kind: 'NONE' };

  switch (trigger) {
    case 'COMBAT':
      return { kind: 'COMBAT', summaryLabel: 'Launches Combat Battle' };
    case 'SIEGE':
    case 'JOIN_ATTACKERS':
      return { kind: 'SIEGE', summaryLabel: 'Launches Siege Assault' };
    case 'DEFEND':
    case 'JOIN_DEFENDERS':
      return { kind: 'DEFEND', summaryLabel: 'Launches Settlement Defense' };
    case 'TRADE': {
      const partnerId = resolveTradePartnerId(
        input.tradePartnerId,
        input.targetAgent,
        input.agentsMap
      );
      return {
        kind: 'TRADE',
        tradePartnerId: partnerId,
        uiPatch: partnerId ? { isTradeOpen: true } : undefined,
        summaryLabel: partnerId ? 'Opens Merchant Trade' : 'Trade (No Merchant Found)',
      };
    }
    case 'ALCHEMY':
      return {
        kind: 'ALCHEMY',
        uiPatch: { isAlchemyOpen: true },
        summaryLabel: 'Opens Alchemy Table',
      };
    case 'MAP':
      return {
        kind: 'MAP',
        uiPatch: { isMapOpen: true },
        summaryLabel: 'Opens World Map',
      };
    case 'SKILL_TREE':
      return {
        kind: 'SKILL_TREE',
        uiPatch: {
          isSkillTreeOpen: true,
          isHeroOpen: false,
          isInventoryOpen: false,
          isSpellBookOpen: false,
        },
        summaryLabel: 'Opens Skill Tree',
      };
    case 'LEVEL_UP':
      return {
        kind: 'LEVEL_UP',
        uiPatch: { isLevelUpOpen: true },
        summaryLabel: 'Opens Level Up Screen',
      };
    case 'SPELLBOOK':
      return {
        kind: 'SPELLBOOK',
        uiPatch: {
          isSpellBookOpen: true,
          isHeroOpen: false,
          isInventoryOpen: false,
          isSkillTreeOpen: false,
        },
        summaryLabel: 'Opens Spellbook',
      };
    case 'INVENTORY':
      return {
        kind: 'INVENTORY',
        uiPatch: {
          isInventoryOpen: true,
          isHeroOpen: false,
          isSpellBookOpen: false,
          isSkillTreeOpen: false,
        },
        summaryLabel: 'Opens Inventory & Gear',
      };
    case 'QUEST_JOURNAL':
      return {
        kind: 'QUEST_JOURNAL',
        uiPatch: {
          isQuestJournalOpen: true,
          isChronicleOpen: false,
        },
        summaryLabel: 'Opens Quest Journal',
      };
    case 'LORE': {
      const loreItem = buildLoreItemForTrigger({
        loreItemId: input.loreItemId,
        loreTitle: input.loreTitle,
        loreText: input.loreText,
        targetAgent: input.targetAgent,
        itemsCatalog: input.itemsCatalog,
      });
      return {
        kind: 'LORE',
        loreItem,
        summaryLabel: `Opens Lore: ${loreItem.name}`,
      };
    }
    case 'CUTSCENE': {
      const scenes = input.narratives || [];
      const sceneId = input.cutsceneId?.trim();
      const matched =
        (sceneId ? scenes.find((s) => s.id === sceneId) : undefined) || scenes[0];
      return {
        kind: 'CUTSCENE',
        narrativeScene: matched,
        summaryLabel: matched ? `Plays Cutscene: ${matched.title}` : 'Plays Cutscene',
      };
    }
    case 'CAMP_REST':
      return {
        kind: 'CAMP_REST',
        summaryLabel: 'Triggers Camp Rest',
      };
    case 'CLOSE':
      return {
        kind: 'CLOSE',
        summaryLabel: 'Closes Encounter',
      };
    default:
      return { kind: 'NONE' };
  }
}
