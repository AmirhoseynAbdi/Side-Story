import {
  ActiveQuestProgress,
  Agent,
  EventOption,
  GameEvent,
  PlayerQuestState,
  QuestCondition,
  QuestDefinition,
  QuestPathShift,
  QuestStepCard,
  QuestStepOption,
  QuestWorldCardOption,
  WorldNode,
} from '../types';

export const QUEST_STARTER_ID_PREFIX = 'quest_starter__';
export const QUEST_STEP_ID_PREFIX = 'quest_step__';

export function isQuestStarterCardId(cardId: string): boolean {
  return cardId.startsWith(QUEST_STARTER_ID_PREFIX);
}

export function isQuestStepCardId(cardId: string): boolean {
  return cardId.startsWith(QUEST_STEP_ID_PREFIX);
}

export function isQuestCardId(cardId: string): boolean {
  return isQuestStarterCardId(cardId) || isQuestStepCardId(cardId);
}

export function getQuestIdFromStarterCardId(cardId: string): string | null {
  if (!isQuestStarterCardId(cardId)) return null;
  return cardId.slice(QUEST_STARTER_ID_PREFIX.length);
}

export function parseQuestStepCardId(cardId: string): { questId: string; stepId: string } | null {
  if (!isQuestStepCardId(cardId)) return null;
  const rest = cardId.slice(QUEST_STEP_ID_PREFIX.length);
  const sep = rest.indexOf('::');
  if (sep < 0) return null;
  return {
    questId: rest.slice(0, sep),
    stepId: rest.slice(sep + 2),
  };
}

export function evaluateSingleCondition(
  condition: QuestCondition,
  player: Agent | null | undefined,
  location: WorldNode | null | undefined,
  agentsMap: Record<string, Agent>,
  questState: PlayerQuestState
): boolean {
  switch (condition.type) {
    case 'LOCATION_ID': {
      if (!location) return false;
      const targetLoc = String(condition.value).trim();
      if (!targetLoc || targetLoc === 'ANY') return true;
      return location.id === targetLoc;
    }
    case 'COMPLETED_QUEST_ID': {
      const reqQuestId = String(condition.value).trim();
      if (!reqQuestId) return true;
      return questState.completedQuestIds.includes(reqQuestId);
    }
    case 'MIN_LEVEL': {
      if (!player) return false;
      return player.level >= Number(condition.value || 1);
    }
    case 'MIN_POWER': {
      if (!player) return false;
      return player.power >= Number(condition.value || 0);
    }
    case 'MIN_LOCATION_STABILITY': {
      if (!location) return false;
      return (location.stability ?? 50) >= Number(condition.value || 0);
    }
    case 'HAS_ITEM': {
      if (!player) return false;
      const itemId = String(condition.value).trim();
      if (!itemId) return true;
      const inBag = (player.inventory || []).some(
        (item) => item && item.itemId === itemId && item.quantity > 0
      );
      const inEquip = (Object.values(player.equipment || {}) as (string | undefined)[]).some(
        (eqId) => eqId === itemId
      );
      return inBag || inEquip;
    }
    case 'HAS_FACTION': {
      if (!player) return false;
      const targetFaction = String(condition.value).trim();
      if (!targetFaction) return true;
      return (player.factions || []).includes(targetFaction);
    }
    case 'PRESENT_AGENT_ID': {
      if (!location) return false;
      const targetAgentId = String(condition.value).trim();
      if (!targetAgentId) return true;
      const directAgent = agentsMap[targetAgentId];
      if (directAgent?.isDead) return false;
      if ((location.presentAgentIds || []).includes(targetAgentId)) {
        return !directAgent || (directAgent.stats.hp > 0 && !directAgent.isDead);
      }
      return (Object.values(agentsMap) as Agent[]).some(
        (agent) =>
          !agent.isDead &&
          agent.stats.hp > 0 &&
          agent.locationId === location.id &&
          (agent.id === targetAgentId || agent.id.startsWith(`${targetAgentId}_`))
      );
    }
    default:
      return true;
  }
}

export function isQuestStarterBlockedByDevastation(
  quest: QuestDefinition,
  location: WorldNode | null | undefined,
  agentsMap: Record<string, Agent>,
  deadAgentIds: string[] = []
): boolean {
  const starterAgentId = quest.starterCard?.targetAgentId?.trim();
  if (starterAgentId) {
    if (deadAgentIds.includes(starterAgentId)) return true;
    const targetAgent = agentsMap[starterAgentId];
    if (targetAgent?.isDead) return true;
  }
  if (location?.isDestroyed) {
    // Only allow a starter inside scorched ruins if its starter NPC is actively present in those ruins (e.g. a survivor)
    if (starterAgentId && (location.presentAgentIds || []).includes(starterAgentId)) {
      return false;
    }
    return true;
  }
  return false;
}

export function evaluateQuestConditions(
  quest: QuestDefinition,
  player: Agent | null | undefined,
  location: WorldNode | null | undefined,
  agentsMap: Record<string, Agent>,
  questState: PlayerQuestState,
  deadAgentIds: string[] = []
): boolean {
  if (isQuestStarterBlockedByDevastation(quest, location, agentsMap, deadAgentIds)) {
    return false;
  }
  const conditions = quest.conditions || [];
  const hasExplicitLocationCondition = conditions.some((c) => c.type === 'LOCATION_ID');
  const starterLocId = quest.starterCard?.locationId?.trim();
  if (!hasExplicitLocationCondition && starterLocId && starterLocId !== 'ANY') {
    if (!location || location.id !== starterLocId) {
      return false;
    }
  }
  for (const cond of conditions) {
    if (cond.type === 'PRESENT_AGENT_ID') {
      const targetId = String(cond.value).trim();
      if (targetId && deadAgentIds.includes(targetId)) return false;
    }
    if (!evaluateSingleCondition(cond, player, location, agentsMap, questState)) {
      return false;
    }
  }
  return true;
}

export function getEligibleQuestStarters(
  quests: QuestDefinition[],
  player: Agent | null | undefined,
  location: WorldNode | null | undefined,
  agentsMap: Record<string, Agent>,
  questState: PlayerQuestState,
  deadAgentIds: string[] = []
): QuestDefinition[] {
  if (!player || !location) return [];
  return quests.filter((quest) => {
    if (questState.completedQuestIds.includes(quest.id)) return false;
    if (questState.activeQuests[quest.id]) return false;
    if ((questState.refusedQuestIdsThisTurn || []).includes(quest.id)) return false;
    return evaluateQuestConditions(quest, player, location, agentsMap, questState, deadAgentIds);
  });
}

export function buildQuestStarterCardAgentAndEvent(
  quest: QuestDefinition,
  locationId: string
): {
  cardId: string;
  agent: Agent;
  event: GameEvent;
} {
  const cardId = `${QUEST_STARTER_ID_PREFIX}${quest.id}`;
  const starter = quest.starterCard;

  const agent: Agent = {
    id: cardId,
    name: starter.title,
    type: 'NPC',
    role: 'LEADER',
    level: 1,
    icon: starter.icon || 'npc_villager_male',
    locationId,
    gold: quest.rewards?.gold || 100,
    power: 15,
    stats: {
      str: 10,
      dex: 10,
      con: 10,
      int: 12,
      wis: 12,
      cha: 12,
      hp: 30,
      maxHp: 30,
      mana: 10,
      maxMana: 10,
      stamina: 20,
      maxStamina: 20,
      concentration: 10,
      maxConcentration: 10,
      ac: 11,
      xp: 0,
      maxXp: 100,
      level: 1,
      name: starter.npcName || starter.title,
      class: 'Quest',
    },
    inventory: [],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['villagers'],
    relationships: [],
    questIds: [quest.id],
  };

  const event: GameEvent = {
    id: `event_${cardId}`,
    definitionId: `quest_starter_def_${quest.id}`,
    targetAgentId: cardId,
    locationId,
    description: starter.description,
    questId: quest.id,
    questTitle: quest.title,
    questChapterLabel: 'New Quest',
    questObjective: quest.summary,
    options: [
      {
        id: `accept_${quest.id}`,
        label: starter.acceptLabel || 'Accept Quest',
        action: {
          id: `act_accept_quest_${quest.id}`,
          type: 'ACCEPT_QUEST',
          params: { questId: quest.id },
          success: {
            log: `You accepted the quest: "${quest.title}".`,
            trigger: 'CLOSE',
          },
        },
      },
      {
        id: `refuse_${quest.id}`,
        label: starter.refuseLabel || 'Refuse',
        action: {
          id: `act_refuse_quest_${quest.id}`,
          type: 'REFUSE_QUEST',
          params: { questId: quest.id },
          success: {
            log: `You declined "${quest.title}" for now.`,
            trigger: 'CLOSE',
          },
        },
      },
      {
        id: `accept_inquire_${quest.id}`,
        label: 'Ask Details & Accept',
        action: {
          id: `act_accept_inquire_${quest.id}`,
          type: 'ACCEPT_QUEST',
          params: { questId: quest.id },
          success: {
            log: `After questioning ${starter.npcName || 'the messenger'}, you accepted "${quest.title}".`,
            trigger: 'CLOSE',
          },
        },
      },
    ],
  };

  return { cardId, agent, event };
}

/**
 * Resolves which world location hosts a quest's current step card.
 * Never strands a quest: if a step's locationId isn't present in the current world map
 * (e.g. focused 6-node packs), falls back cleanly to the quest starter location or 'ANY'.
 */
export function resolveQuestStepLocationId(
  quest: QuestDefinition,
  step: QuestStepCard | null | undefined,
  worldNodes?: Record<string, WorldNode>
): string {
  const rawStepLoc = step?.locationId?.trim();
  if (rawStepLoc === 'ANY') return 'ANY';
  if (rawStepLoc) {
    if (!worldNodes || worldNodes[rawStepLoc]) return rawStepLoc;
  }
  const starterLoc = quest.starterCard?.locationId?.trim();
  if (starterLoc === 'ANY') return 'ANY';
  if (starterLoc && (!worldNodes || worldNodes[starterLoc])) {
    return starterLoc;
  }
  return 'ANY';
}

export interface ActiveQuestStepEntry {
  quest: QuestDefinition;
  step: QuestStepCard;
  stepIndex: number;
  progress: ActiveQuestProgress;
  resolvedLocationId: string;
}

/**
 * Returns all active (in-progress) quest steps that belong in `location`'s card deck right now.
 * If the player focused a quest from the Journal, that quest's card is placed first.
 */
export function getActiveQuestStepsForLocation(
  quests: QuestDefinition[],
  questState: PlayerQuestState,
  location: WorldNode | null | undefined,
  worldNodes?: Record<string, WorldNode>
): ActiveQuestStepEntry[] {
  if (!location || !quests || quests.length === 0) return [];
  const entries: ActiveQuestStepEntry[] = [];

  for (const quest of quests) {
    const progress = questState.activeQuests?.[quest.id];
    if (!progress || progress.isCompleted) continue;
    if (questState.completedQuestIds.includes(quest.id)) continue;

    const { step, stepIndex } = resolveCurrentQuestStep(quest, progress);
    if (!step) continue;

    const resolvedLocationId = resolveQuestStepLocationId(quest, step, worldNodes);
    if (resolvedLocationId === 'ANY' || resolvedLocationId === location.id) {
      entries.push({ quest, step, stepIndex, progress, resolvedLocationId });
    }
  }

  // Sort focused quest first, then most recently started
  const focusedId = questState.focusedQuestId;
  entries.sort((a, b) => {
    if (focusedId && a.quest.id === focusedId && b.quest.id !== focusedId) return -1;
    if (focusedId && b.quest.id === focusedId && a.quest.id !== focusedId) return 1;
    return (b.progress.startedAt || 0) - (a.progress.startedAt || 0);
  });

  return entries;
}

/**
 * Builds a native swipeable deck card (Agent + GameEvent) for an active quest step,
 * so the player roleplays every quest beat directly inside the location's card deck.
 */
export function buildQuestStepCardAgentAndEvent(
  quest: QuestDefinition,
  step: QuestStepCard,
  stepIndex: number,
  progress: ActiveQuestProgress,
  locationId: string
): {
  cardId: string;
  agent: Agent;
  event: GameEvent;
} {
  const cardId = `${QUEST_STEP_ID_PREFIX}${quest.id}::${step.id}`;
  const visibleOptions = getVisibleStepOptions(step, progress).slice(0, 4);
  const questStepOptions: Record<string, QuestStepOption> = {};
  const chapterLabel = progress.activePathLabel
    ? `Ch. ${stepIndex + 1} · ${progress.activePathLabel}`
    : `Chapter ${stepIndex + 1} of ${Math.max(1, quest.steps.length)}`;

  const mappedOptions: EventOption[] = visibleOptions.map((opt) => {
    questStepOptions[opt.id] = opt;
    const resolvedTrigger = opt.trigger || (opt.combatEnemyId ? 'COMBAT' : undefined);
    return {
      id: opt.id,
      label: opt.label,
      slot: opt.slot,
      action: {
        id: `act_quest_step_${quest.id}_${step.id}_${opt.id}`,
        type: 'QUEST_STEP_CHOICE',
        reqGold: opt.reqGold,
        reqItemId: opt.reqItemId,
        params: {
          questId: quest.id,
          stepId: step.id,
          optionId: opt.id,
          combatEnemyId: opt.combatEnemyId,
          trigger: resolvedTrigger,
          cutsceneId: opt.cutsceneId,
          loreItemId: opt.loreItemId,
          tradePartnerId: opt.tradePartnerId,
          branchTag: opt.branchTag,
        },
        isCheck: Boolean(opt.isCheck),
        checkAttribute: opt.checkAttribute,
        difficultyClass: opt.difficultyClass,
        success: {
          log: opt.resultLog || `You chose: ${opt.label}.`,
          trigger: resolvedTrigger,
          cutsceneId: opt.cutsceneId,
          loreItemId: opt.loreItemId,
          loreTitle: opt.loreTitle,
          loreText: opt.loreText,
          tradePartnerId: opt.tradePartnerId,
          outcomeDisplayMode: opt.outcomeDisplayMode,
          customOutcomeText: opt.customOutcomeText,
        },
      },
    };
  });

  const agent: Agent = {
    id: cardId,
    name: step.targetName || step.title,
    type: 'NPC',
    role: 'LEADER',
    level: Math.max(1, stepIndex + 1),
    icon: step.icon || quest.starterCard.icon || 'elder.png',
    locationId,
    gold: quest.rewards?.gold || 0,
    power: 15,
    stats: {
      str: 10,
      dex: 10,
      con: 10,
      int: 12,
      wis: 12,
      cha: 12,
      hp: 30,
      maxHp: 30,
      mana: 10,
      maxMana: 10,
      stamina: 20,
      maxStamina: 20,
      concentration: 10,
      maxConcentration: 10,
      ac: 11,
      xp: 0,
      maxXp: 250,
      level: 1,
      name: step.targetName || step.title,
      class: chapterLabel,
    },
    inventory: [],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: [],
    relationships: [],
    questIds: [quest.id],
    dialogues: [step.description],
  };

  const event: GameEvent = {
    id: `event_${cardId}`,
    definitionId: `quest_step_def_${quest.id}_${step.id}`,
    targetAgentId: cardId,
    locationId,
    description: step.description,
    options: mappedOptions,
    questId: quest.id,
    questStepId: step.id,
    questTitle: quest.title,
    questObjective: step.objective,
    questChapterLabel: chapterLabel,
    questStepOptions,
  };

  return { cardId, agent, event };
}

export interface LocationQuestMarker {
  locationId: string;
  activeSteps: ActiveQuestStepEntry[];
  availableQuests: QuestDefinition[];
}

/**
 * Computes World Map pins showing which locations have Active Quest chapters
 * or Available Quest offers waiting inside their card deck.
 */
export function getQuestLocationMarkers(
  quests: QuestDefinition[],
  questState: PlayerQuestState,
  player: Agent | null | undefined,
  worldNodes: Record<string, WorldNode>,
  agentsMap: Record<string, Agent>,
  deadAgentIds: string[] = []
): Record<string, LocationQuestMarker> {
  const markers: Record<string, LocationQuestMarker> = {};
  const ensure = (locId: string): LocationQuestMarker => {
    if (!markers[locId]) {
      markers[locId] = { locationId: locId, activeSteps: [], availableQuests: [] };
    }
    return markers[locId];
  };

  for (const quest of quests) {
    const progress = questState.activeQuests?.[quest.id];
    const isCompleted = questState.completedQuestIds.includes(quest.id);

    if (progress && !progress.isCompleted && !isCompleted) {
      const { step, stepIndex } = resolveCurrentQuestStep(quest, progress);
      if (!step) continue;
      const resolvedLoc = resolveQuestStepLocationId(quest, step, worldNodes);
      const pinLocId =
        resolvedLoc === 'ANY'
          ? player?.locationId || Object.keys(worldNodes)[0]
          : resolvedLoc;
      if (pinLocId && worldNodes[pinLocId]) {
        ensure(pinLocId).activeSteps.push({
          quest,
          step,
          stepIndex,
          progress,
          resolvedLocationId: resolvedLoc,
        });
      }
      continue;
    }

    if (!isCompleted && !progress) {
      const starterLocId = quest.starterCard?.locationId?.trim();
      const targetNode =
        starterLocId && starterLocId !== 'ANY'
          ? worldNodes[starterLocId]
          : player?.locationId
            ? worldNodes[player.locationId]
            : undefined;
      if (
        targetNode &&
        !targetNode.isLocked &&
        evaluateQuestConditions(quest, player, targetNode, agentsMap, questState, deadAgentIds)
      ) {
        ensure(targetNode.id).availableQuests.push(quest);
      }
    }
  }

  return markers;
}

export function resolveNextQuestStepIndex(
  currentIndex: number,
  totalSteps: number,
  directive?: number | 'NEXT' | 'COMPLETE'
): number | 'COMPLETE' {
  if (directive === 'COMPLETE') return 'COMPLETE';
  if (typeof directive === 'number') {
    if (directive < 0) return 0;
    if (directive >= totalSteps) return 'COMPLETE';
    return directive;
  }
  const next = currentIndex + 1;
  if (next >= totalSteps) return 'COMPLETE';
  return next;
}

export function resolveCurrentQuestStep(
  quest: QuestDefinition,
  progress?: ActiveQuestProgress | null
): { step: QuestStepCard | null; stepIndex: number } {
  if (!quest.steps || quest.steps.length === 0) {
    return { step: null, stepIndex: 0 };
  }
  if (progress?.currentStepId) {
    const byId = quest.steps.findIndex((s) => s.id === progress.currentStepId);
    if (byId >= 0) {
      return { step: quest.steps[byId], stepIndex: byId };
    }
  }
  const safeIdx = Math.min(
    Math.max(0, progress?.currentStepIndex ?? 0),
    quest.steps.length - 1
  );
  return { step: quest.steps[safeIdx], stepIndex: safeIdx };
}

export function resolveNextQuestStep(
  quest: QuestDefinition,
  currentStepIndex: number,
  option: QuestStepOption,
  checkPassed: boolean
): { nextStepIndex: number; nextStepId: string | null; isCompleted: boolean } {
  const totalSteps = quest.steps.length;

  const targetStepId = checkPassed
    ? option.nextStepId
    : option.failureNextStepId || (option.failureNextStepIndex ? undefined : option.nextStepId);

  if (targetStepId === 'COMPLETE') {
    return { nextStepIndex: Math.max(0, totalSteps - 1), nextStepId: null, isCompleted: true };
  }

  if (targetStepId) {
    const foundIdx = quest.steps.findIndex((s) => s.id === targetStepId);
    if (foundIdx >= 0) {
      return {
        nextStepIndex: foundIdx,
        nextStepId: quest.steps[foundIdx].id,
        isCompleted: false,
      };
    }
  }

  const directive = checkPassed
    ? option.nextStepIndex
    : option.failureNextStepIndex === 'SAME'
      ? currentStepIndex
      : option.failureNextStepIndex || option.nextStepIndex;

  const resolvedIdx = resolveNextQuestStepIndex(currentStepIndex, totalSteps, directive);
  if (resolvedIdx === 'COMPLETE') {
    return { nextStepIndex: Math.max(0, totalSteps - 1), nextStepId: null, isCompleted: true };
  }

  return {
    nextStepIndex: resolvedIdx,
    nextStepId: quest.steps[resolvedIdx]?.id || null,
    isCompleted: false,
  };
}

export function getVisibleStepOptions(
  step: QuestStepCard,
  progress?: ActiveQuestProgress | null
): QuestStepOption[] {
  const flags = new Set(progress?.questFlags || []);
  const filtered = (step.options || []).filter((opt) => {
    if (opt.reqQuestFlags && opt.reqQuestFlags.some((f) => !flags.has(f))) {
      return false;
    }
    if (opt.reqNotQuestFlags && opt.reqNotQuestFlags.some((f) => flags.has(f))) {
      return false;
    }
    return true;
  });
  return filtered.length > 0 ? filtered : step.options || [];
}

export function getQuestCardOptionsForAgent(
  target: Agent,
  quests: QuestDefinition[],
  questState?: PlayerQuestState
): Array<{ quest: QuestDefinition; override: QuestWorldCardOption; option: EventOption }> {
  if (!questState || !quests || quests.length === 0) return [];
  const matches: Array<{ quest: QuestDefinition; override: QuestWorldCardOption; option: EventOption }> = [];

  for (const quest of quests) {
    const prog = questState.activeQuests?.[quest.id];
    if (!prog || prog.isCompleted) continue;
    if (!quest.worldCardOverrides || quest.worldCardOverrides.length === 0) continue;

    const { step } = resolveCurrentQuestStep(quest, prog);
    const currentStepId = step?.id;
    const flags = new Set(prog.questFlags || []);

    for (const override of quest.worldCardOverrides) {
      if (override.activeOnStepIds && override.activeOnStepIds.length > 0) {
        if (!currentStepId || !override.activeOnStepIds.includes(currentStepId)) {
          continue;
        }
      }
      if (override.reqQuestFlags && override.reqQuestFlags.some((f) => !flags.has(f))) {
        continue;
      }
      if (override.reqNotQuestFlags && override.reqNotQuestFlags.some((f) => flags.has(f))) {
        continue;
      }

      const idMatches = override.targetAgentId
        ? target.id === override.targetAgentId || target.id.startsWith(`${override.targetAgentId}_`)
        : true;
      const roleMatches = override.targetAgentRole ? target.role === override.targetAgentRole : true;
      const factionMatches = override.targetFaction
        ? (target.factions || []).some(
            (f) => f.toUpperCase() === override.targetFaction!.toUpperCase()
          )
        : true;

      if (!override.targetAgentId && !override.targetAgentRole && !override.targetFaction) {
        continue;
      }

      if (idMatches && roleMatches && factionMatches) {
        matches.push({ quest, override, option: override.option });
      }
    }
  }

  return matches;
}

export function getActiveQuestWorldLeads(
  quest: QuestDefinition,
  progress?: ActiveQuestProgress | null
): string[] {
  if (!progress || progress.isCompleted || !quest.worldCardOverrides?.length) return [];
  const { step } = resolveCurrentQuestStep(quest, progress);
  const currentStepId = step?.id;
  const flags = new Set(progress.questFlags || []);
  const hints: string[] = [];

  for (const override of quest.worldCardOverrides) {
    if (!override.hintText) continue;
    if (override.activeOnStepIds && override.activeOnStepIds.length > 0) {
      if (!currentStepId || !override.activeOnStepIds.includes(currentStepId)) continue;
    }
    if (override.reqQuestFlags && override.reqQuestFlags.some((f) => !flags.has(f))) continue;
    if (override.reqNotQuestFlags && override.reqNotQuestFlags.some((f) => flags.has(f))) continue;
    if (!hints.includes(override.hintText)) {
      hints.push(override.hintText);
    }
  }

  return hints;
}

export interface QuestPathShiftResult {
  applied: boolean;
  questState: PlayerQuestState;
  quest?: QuestDefinition;
  newStep?: QuestStepCard | null;
  completedNow: boolean;
  logMessage?: string;
}

export function applyQuestPathShift(
  questState: PlayerQuestState,
  quests: QuestDefinition[],
  shift: QuestPathShift,
  turnCount: number,
  sourceLabel: string
): QuestPathShiftResult {
  const quest = quests.find((q) => q.id === shift.questId);
  if (!quest) {
    return { applied: false, questState, completedNow: false };
  }

  const prevProgress = questState.activeQuests?.[quest.id];
  if (!prevProgress || prevProgress.isCompleted) {
    return { applied: false, questState, quest, completedNow: false };
  }

  const { step: prevStep } = resolveCurrentQuestStep(quest, prevProgress);
  const completedObjectives = [...(prevProgress.completedObjectives || [])];
  const objectiveToRecord = shift.objectiveCompleted || prevStep?.objective;
  if (objectiveToRecord && !completedObjectives.includes(objectiveToRecord)) {
    completedObjectives.push(objectiveToRecord);
  }

  const nextFlags = Array.from(
    new Set([...(prevProgress.questFlags || []), ...(shift.addQuestFlags || [])])
  );

  const visitedStepIds = [...(prevProgress.visitedStepIds || [])];
  if (prevStep?.id && !visitedStepIds.includes(prevStep.id)) {
    visitedStepIds.push(prevStep.id);
  }

  const branchHistory = [
    ...(prevProgress.branchHistory || []),
    {
      turn: turnCount,
      source: sourceLabel,
      summary: shift.logNote,
      pathLabel: shift.pathLabel,
    },
  ];

  if (shift.completeQuest) {
    const nextProgress: ActiveQuestProgress = {
      ...prevProgress,
      currentStepIndex: Math.max(0, quest.steps.length - 1),
      currentStepId: prevStep?.id,
      activePathId: shift.pathId || prevProgress.activePathId,
      activePathLabel: shift.pathLabel || prevProgress.activePathLabel,
      visitedStepIds,
      completedObjectives,
      questFlags: nextFlags,
      branchHistory,
      endingTitle: shift.endingTitle || prevProgress.endingTitle,
      endingSummary: shift.endingSummary || shift.logNote,
      lastOutcomeLog: shift.logNote,
      isCompleted: true,
    };
    return {
      applied: true,
      quest,
      newStep: null,
      completedNow: true,
      logMessage: `Quest Path Shifted (${quest.title}): ${shift.logNote}`,
      questState: {
        ...questState,
        activeQuests: {
          ...questState.activeQuests,
          [quest.id]: nextProgress,
        },
        completedQuestIds: Array.from(new Set([...questState.completedQuestIds, quest.id])),
      },
    };
  }

  const targetIndex = quest.steps.findIndex((s) => s.id === shift.targetStepId);
  if (targetIndex < 0) {
    return { applied: false, questState, quest, completedNow: false };
  }
  const targetStep = quest.steps[targetIndex];
  if (!visitedStepIds.includes(targetStep.id)) {
    visitedStepIds.push(targetStep.id);
  }

  const nextProgress: ActiveQuestProgress = {
    ...prevProgress,
    currentStepIndex: targetIndex,
    currentStepId: targetStep.id,
    activePathId: shift.pathId || targetStep.pathId || prevProgress.activePathId,
    activePathLabel: shift.pathLabel || targetStep.pathLabel || prevProgress.activePathLabel,
    visitedStepIds,
    completedObjectives,
    questFlags: nextFlags,
    branchHistory,
    lastOutcomeLog: shift.logNote,
    isCompleted: false,
  };

  return {
    applied: true,
    quest,
    newStep: targetStep,
    completedNow: false,
    logMessage: `Quest Path Shifted (${quest.title}): ${shift.logNote}`,
    questState: {
      ...questState,
      activeQuests: {
        ...questState.activeQuests,
        [quest.id]: nextProgress,
      },
    },
  };
}
