import { EventOption, QuestStepOption } from '../types';

export type CharacterHubTab = 'stats' | 'skills' | 'inventory' | 'magic';
export type JournalHubTab = 'objectives' | 'story' | 'chronicle' | 'narratives';
export type CardActionDirection = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN';
export type CardActionTone = 'quest' | 'story' | 'combat' | 'leave' | 'default';

export interface CardActionBarItem {
  option: EventOption;
  direction: CardActionDirection;
  arrow: string;
  tone: CardActionTone;
}

export interface QuestActionBarItem {
  option: QuestStepOption;
  direction: CardActionDirection;
  arrow: string;
  tone: CardActionTone;
}

export interface LegacyModalUiFlags {
  isHeroOpen?: boolean;
  isSkillTreeOpen?: boolean;
  isInventoryOpen?: boolean;
  isSpellBookOpen?: boolean;
  isQuestJournalOpen?: boolean;
  isChronicleOpen?: boolean;
}

export function isCharacterHubOpen(ui: LegacyModalUiFlags): boolean {
  return Boolean(ui.isHeroOpen || ui.isSkillTreeOpen || ui.isInventoryOpen || ui.isSpellBookOpen);
}

export function resolveCharacterHubTab(
  ui: LegacyModalUiFlags,
  fallback: CharacterHubTab = 'stats'
): CharacterHubTab {
  if (ui.isSkillTreeOpen) return 'skills';
  if (ui.isInventoryOpen) return 'inventory';
  if (ui.isSpellBookOpen) return 'magic';
  if (ui.isHeroOpen) return fallback === 'skills' ? 'skills' : 'stats';
  return fallback;
}

export function isJournalHubOpen(ui: LegacyModalUiFlags): boolean {
  return Boolean(ui.isQuestJournalOpen || ui.isChronicleOpen);
}

export function resolveJournalHubTab(
  ui: LegacyModalUiFlags,
  fallback: JournalHubTab = 'objectives'
): JournalHubTab {
  if (ui.isChronicleOpen) return 'chronicle';
  if (ui.isQuestJournalOpen) return fallback === 'chronicle' ? 'objectives' : fallback;
  return fallback;
}

export function classifyCardOptionTone(option: EventOption): CardActionTone {
  const actionType = option.action?.type;
  const trigger = option.action?.success?.trigger;
  const label = (option.label || '').toLowerCase();

  if (actionType === 'QUEST_STEP_CHOICE') {
    if (
      option.action?.params?.combatEnemyId ||
      label.includes('attack') ||
      label.includes('ambush') ||
      label.includes('fight')
    ) {
      return 'combat';
    }
    if (option.action?.params?.branchTag || option.action?.isCheck) {
      return 'quest';
    }
    return 'story';
  }
  if (
    option.action?.success?.questShift ||
    actionType === 'ACCEPT_QUEST' ||
    label.startsWith('quest:')
  ) {
    return 'quest';
  }
  if (trigger === 'COMBAT' || label.includes('attack') || label.includes('ambush')) {
    return 'combat';
  }
  if (
    actionType === 'REFUSE_QUEST' ||
    option.id === 'opt_fallback_leave' ||
    label === 'leave' ||
    label === 'step away' ||
    label === 'move on' ||
    label === 'refuse'
  ) {
    return 'leave';
  }
  return 'default';
}

export function classifyQuestStepOptionTone(option: QuestStepOption): CardActionTone {
  const label = (option.label || '').toLowerCase();
  if (option.combatEnemyId || label.includes('attack') || label.includes('ambush') || label.includes('fight')) {
    return 'combat';
  }
  if (option.branchTag || option.pathLabel) {
    return 'quest';
  }
  if (option.isCheck) {
    return 'story';
  }
  if (label.includes('leave') || label.includes('retreat') || label.includes('walk away')) {
    return 'leave';
  }
  return 'default';
}

const DIRECTION_MAP: Array<{ direction: CardActionDirection; arrow: string }> = [
  { direction: 'LEFT', arrow: '←' },
  { direction: 'RIGHT', arrow: '→' },
  { direction: 'UP', arrow: '↑' },
  { direction: 'DOWN', arrow: '↓' },
];

const ARROW_BY_DIRECTION: Record<CardActionDirection, string> = {
  LEFT: '←',
  RIGHT: '→',
  UP: '↑',
  DOWN: '↓',
};

/**
 * Resolves up to 4 encounter options into their exact directional swipe slots.
 * Options with an explicit `slot` ('LEFT' | 'RIGHT' | 'UP' | 'DOWN') are placed in
 * that exact direction first; any unslotted options fill remaining directions in
 * LEFT -> RIGHT -> UP -> DOWN order.
 */
export function resolveDirectionalCardSlots(
  options: EventOption[]
): Record<CardActionDirection, EventOption | undefined> {
  const assigned: Record<CardActionDirection, EventOption | undefined> = {
    LEFT: undefined,
    RIGHT: undefined,
    UP: undefined,
    DOWN: undefined,
  };
  const overflow: EventOption[] = [];

  for (const option of (options || []).slice(0, 8)) {
    if (option.slot && !assigned[option.slot]) {
      assigned[option.slot] = option;
    } else {
      overflow.push(option);
    }
  }

  for (const dir of ['LEFT', 'RIGHT', 'UP', 'DOWN'] as CardActionDirection[]) {
    if (!assigned[dir] && overflow.length > 0) {
      assigned[dir] = overflow.shift();
    }
  }

  return assigned;
}

export function buildVisibleCardActionItems(options: EventOption[]): CardActionBarItem[] {
  const slots = resolveDirectionalCardSlots(options);
  const items: CardActionBarItem[] = [];
  for (const dir of ['LEFT', 'RIGHT', 'UP', 'DOWN'] as CardActionDirection[]) {
    const option = slots[dir];
    if (!option) continue;
    items.push({
      option,
      direction: dir,
      arrow: ARROW_BY_DIRECTION[dir],
      tone: classifyCardOptionTone(option),
    });
  }
  return items;
}

export function buildVisibleQuestActionItems(options: QuestStepOption[]): QuestActionBarItem[] {
  const assigned: Record<CardActionDirection, QuestStepOption | undefined> = {
    LEFT: undefined,
    RIGHT: undefined,
    UP: undefined,
    DOWN: undefined,
  };
  const overflow: QuestStepOption[] = [];

  for (const option of (options || []).slice(0, 8)) {
    if (option.slot && !assigned[option.slot]) {
      assigned[option.slot] = option;
    } else {
      overflow.push(option);
    }
  }

  const items: QuestActionBarItem[] = [];
  for (const dir of ['LEFT', 'RIGHT', 'UP', 'DOWN'] as CardActionDirection[]) {
    const option = assigned[dir] || overflow.shift();
    if (!option) continue;
    items.push({
      option,
      direction: dir,
      arrow: ARROW_BY_DIRECTION[dir],
      tone: classifyQuestStepOptionTone(option),
    });
  }
  return items;
}
