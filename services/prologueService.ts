import {
  Agent,
  PlayerQuestState,
  QuestDefinition,
  WorldNode,
} from '../types';
import { resolveCurrentQuestStep, resolveQuestStepLocationId } from './questService';

export const PROLOGUE_LOCATION_IDS = [
  'prologue_camp',
  'prologue_grove',
  'prologue_watchtower',
] as const;

export const PROLOGUE_START_LOCATION_ID = 'prologue_camp';
export const PROLOGUE_GATE_LOCATION_ID = 'prologue_watchtower';
export const PROLOGUE_QUEST_ID = 'quest_tymeria_prologue';
export const PROLOGUE_COMPLETED_FLAG = 'prologue_realm_unlocked';

export const DEFAULT_PROLOGUE_LOCK_REASON =
  'Sealed by the Southgate border blockade. Complete the Ashen Border Prologue at Southgate Watch to unlock the full realm.';

export interface PrologueProgressSummary {
  isActive: boolean;
  questId: string | null;
  questTitle: string;
  chapterLabel: string;
  objective: string;
  targetLocationId: string | null;
  targetLocationName: string | null;
  unlockedCount: number;
  lockedCount: number;
  totalCount: number;
}

/**
 * Detects whether the current world contains a playable in-world prologue (either explicit
 * `isPrologueZone` locations or the built-in Tymeria prologue locations).
 */
export function getPrologueLocationIds(worldNodes: Record<string, WorldNode>): string[] {
  const flagged = (Object.values(worldNodes) as WorldNode[])
    .filter((n) => n?.isPrologueZone)
    .map((n) => n.id);
  if (flagged.length > 0) return flagged;
  return PROLOGUE_LOCATION_IDS.filter((id) => Boolean(worldNodes[id]));
}

/**
 * Returns true if the world currently has prologue-sealed locations waiting to be unlocked.
 */
export function isPrologueActive(
  worldNodes: Record<string, WorldNode>,
  storyFlags: string[] = []
): boolean {
  if (storyFlags.includes(PROLOGUE_COMPLETED_FLAG)) return false;
  return (Object.values(worldNodes) as WorldNode[]).some((n) => Boolean(n?.isLocked));
}

/**
 * Prepares a fresh New Game to start natively inside the playable in-world prologue:
 * - Places the hero in the prologue starting location (e.g. Ashwood Waystation)
 * - Seals all non-prologue world locations behind the border blockade until the prologue finishes
 * - Auto-activates the prologue quest at Chapter 1 so it leads the player naturally through the loop
 *
 * For custom story packs without prologue locations, leaves the world unlocked and ready to play
 * directly in the main game screen (no external slideshow modal).
 */
export function applyPrologueWorldSetup(
  worldNodes: Record<string, WorldNode>,
  agents: Record<string, Agent>,
  quests: QuestDefinition[],
  playerAgentId: string
): {
  worldNodes: Record<string, WorldNode>;
  agents: Record<string, Agent>;
  questState: PlayerQuestState;
  startedInPrologue: boolean;
} {
  const prologueIds = getPrologueLocationIds(worldNodes);
  const emptyQuestState: PlayerQuestState = {
    activeQuests: {},
    completedQuestIds: [],
    focusedQuestId: null,
    refusedQuestIdsThisTurn: [],
  };

  if (prologueIds.length === 0) {
    return {
      worldNodes,
      agents,
      questState: emptyQuestState,
      startedInPrologue: false,
    };
  }

  const prologueSet = new Set(prologueIds);
  const startLocId = worldNodes[PROLOGUE_START_LOCATION_ID]
    ? PROLOGUE_START_LOCATION_ID
    : prologueIds[0];

  const nextNodes: Record<string, WorldNode> = {};
  (Object.entries(worldNodes) as [string, WorldNode][]).forEach(([id, node]) => {
    const cleanedPresent = (node.presentAgentIds || []).filter((aid) => aid !== playerAgentId);
    const shouldLock = !prologueSet.has(id);
    nextNodes[id] = {
      ...node,
      presentAgentIds: id === startLocId ? [playerAgentId, ...cleanedPresent] : cleanedPresent,
      isLocked: shouldLock,
      lockReason: shouldLock ? node.lockReason || DEFAULT_PROLOGUE_LOCK_REASON : undefined,
    };
  });

  const nextAgents: Record<string, Agent> = { ...agents };
  if (nextAgents[playerAgentId]) {
    nextAgents[playerAgentId] = {
      ...nextAgents[playerAgentId],
      locationId: startLocId,
    };
  }

  // Auto-start the playable prologue quest at Chapter 1 so it greets the hero immediately on the stage
  const prologueQuest =
    quests.find((q) => q.id === PROLOGUE_QUEST_ID) ||
    quests.find((q) => prologueSet.has(q.starterCard?.locationId || ''));

  let nextQuestState = emptyQuestState;
  if (prologueQuest && prologueQuest.steps.length > 0) {
    const firstStep = prologueQuest.steps[0];
    nextQuestState = {
      activeQuests: {
        [prologueQuest.id]: {
          questId: prologueQuest.id,
          currentStepIndex: 0,
          currentStepId: firstStep.id,
          activePathId: firstStep.pathId,
          activePathLabel: firstStep.pathLabel,
          visitedStepIds: [firstStep.id],
          completedObjectives: [],
          questFlags: [],
          branchHistory: [],
          startedAt: Date.now(),
          lastOutcomeLog: `Prologue begun: "${prologueQuest.title}"`,
          isCompleted: false,
        },
      },
      completedQuestIds: [],
      focusedQuestId: prologueQuest.id,
      refusedQuestIdsThisTurn: [],
    };
  }

  return {
    worldNodes: nextNodes,
    agents: nextAgents,
    questState: nextQuestState,
    startedInPrologue: true,
  };
}

/**
 * Unlocks all sealed locations on the World Map and marks the prologue complete.
 * Optionally relocates the hero to The Crossroads if they chose to skip the prologue early.
 */
export function unlockEntireRealm(
  worldNodes: Record<string, WorldNode>,
  agents: Record<string, Agent>,
  playerAgentId: string,
  storyFlags: string[] = [],
  options?: { teleportToCrossroads?: boolean }
): {
  worldNodes: Record<string, WorldNode>;
  agents: Record<string, Agent>;
  storyFlags: string[];
  unlockedCount: number;
} {
  let unlockedCount = 0;
  const nextNodes: Record<string, WorldNode> = {};
  (Object.entries(worldNodes) as [string, WorldNode][]).forEach(([id, node]) => {
    if (node.isLocked) unlockedCount += 1;
    nextNodes[id] = {
      ...node,
      isLocked: false,
      lockReason: undefined,
    };
  });

  const nextAgents: Record<string, Agent> = { ...agents };
  if (options?.teleportToCrossroads && nextNodes.crossroads && nextAgents[playerAgentId]) {
    Object.keys(nextNodes).forEach((id) => {
      nextNodes[id] = {
        ...nextNodes[id],
        presentAgentIds: (nextNodes[id].presentAgentIds || []).filter((aid) => aid !== playerAgentId),
      };
    });
    nextNodes.crossroads = {
      ...nextNodes.crossroads,
      presentAgentIds: [playerAgentId, ...nextNodes.crossroads.presentAgentIds],
    };
    nextAgents[playerAgentId] = {
      ...nextAgents[playerAgentId],
      locationId: 'crossroads',
    };
  }

  const nextFlags = storyFlags.includes(PROLOGUE_COMPLETED_FLAG)
    ? storyFlags
    : [...storyFlags, PROLOGUE_COMPLETED_FLAG];

  return {
    worldNodes: nextNodes,
    agents: nextAgents,
    storyFlags: nextFlags,
    unlockedCount,
  };
}

/**
 * Computes a clean, compact progress summary for the slim in-world prologue strip
 * displayed inside the main game screen while the realm is still sealed.
 */
export function getPrologueProgressSummary(
  worldNodes: Record<string, WorldNode>,
  quests: QuestDefinition[],
  questState: PlayerQuestState,
  storyFlags: string[] = []
): PrologueProgressSummary {
  const nodes = Object.values(worldNodes) as WorldNode[];
  const lockedCount = nodes.filter((n) => Boolean(n?.isLocked)).length;
  const totalCount = nodes.length;
  const unlockedCount = totalCount - lockedCount;
  const active = isPrologueActive(worldNodes, storyFlags);

  const prologueQuest =
    quests.find((q) => q.id === PROLOGUE_QUEST_ID) ||
    quests.find((q) => Boolean(worldNodes[q.starterCard?.locationId || '']?.isPrologueZone));

  if (!active || !prologueQuest) {
    return {
      isActive: active,
      questId: prologueQuest?.id || null,
      questTitle: prologueQuest?.title || 'Prologue',
      chapterLabel: 'Prologue',
      objective: 'Explore the borderlands and open the road into Tymeria.',
      targetLocationId: worldNodes[PROLOGUE_GATE_LOCATION_ID] ? PROLOGUE_GATE_LOCATION_ID : null,
      targetLocationName: worldNodes[PROLOGUE_GATE_LOCATION_ID]?.name || null,
      unlockedCount,
      lockedCount,
      totalCount,
    };
  }

  const progress = questState.activeQuests?.[prologueQuest.id];
  if (progress && !progress.isCompleted) {
    const { step, stepIndex } = resolveCurrentQuestStep(prologueQuest, progress);
    const targetLocId = step
      ? resolveQuestStepLocationId(prologueQuest, step, worldNodes)
      : PROLOGUE_GATE_LOCATION_ID;
    const targetNode = targetLocId && targetLocId !== 'ANY' ? worldNodes[targetLocId] : undefined;
    return {
      isActive: true,
      questId: prologueQuest.id,
      questTitle: prologueQuest.title,
      chapterLabel: `Encounter ${stepIndex + 1}/${prologueQuest.steps.length}`,
      objective: step?.objective || prologueQuest.summary,
      targetLocationId: targetNode?.id || null,
      targetLocationName: targetNode?.name || null,
      unlockedCount,
      lockedCount,
      totalCount,
    };
  }

  return {
    isActive: true,
    questId: prologueQuest.id,
    questTitle: prologueQuest.title,
    chapterLabel: 'Prologue',
    objective: 'Speak with the border scouts at Southgate Watch to open the realm.',
    targetLocationId: worldNodes[PROLOGUE_GATE_LOCATION_ID]?.id || null,
    targetLocationName: worldNodes[PROLOGUE_GATE_LOCATION_ID]?.name || null,
    unlockedCount,
    lockedCount,
    totalCount,
  };
}
