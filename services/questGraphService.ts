import { QuestDefinition, QuestStepCard, QuestStepOption, WorldNode } from '../types';

export type QuestGraphNodeKind = 'STARTER' | 'STEP' | 'COMPLETE';

export type QuestGraphEdgeKind = 'ACCEPT' | 'NEXT' | 'BRANCH' | 'FAIL' | 'COMBAT' | 'COMPLETE';

export interface QuestGraphNode {
  id: string;
  kind: QuestGraphNodeKind;
  stepIndex?: number;
  title: string;
  subtitle: string;
  locationId?: string;
  locationLabel?: string;
  interactionType?: 'NPC' | 'LOCATION';
  icon?: string;
  optionCount: number;
  hasSkillCheck: boolean;
  hasCombat: boolean;
  hasEffects: boolean;
  isUnreachable: boolean;
  warnings: string[];
  column: number;
  row: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface QuestGraphEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  kind: QuestGraphEdgeKind;
  label: string;
  optionIndex?: number;
  isCheckFail?: boolean;
  isBackEdge?: boolean;
}

export interface QuestGraphDiagnostics {
  totalChapters: number;
  totalChoices: number;
  endingCount: number;
  branchCount: number;
  combatBeatCount: number;
  skillCheckCount: number;
  unreachableStepIndices: number[];
  warnings: string[];
}

export interface QuestGraphLayout {
  nodes: QuestGraphNode[];
  edges: QuestGraphEdge[];
  width: number;
  height: number;
  diagnostics: QuestGraphDiagnostics;
}

const NODE_WIDTH = 228;
const NODE_HEIGHT = 112;
const COMPLETE_WIDTH = 176;
const COMPLETE_HEIGHT = 86;
const COL_GAP = 86;
const ROW_GAP = 42;
const PAD_X = 48;
const PAD_Y = 48;

export const STARTER_NODE_ID = '__starter__';
export const COMPLETE_NODE_ID = '__complete__';

export function getStepNodeId(stepIndex: number): string {
  return `step_${stepIndex}`;
}

/**
 * Resolves a QuestStepOption's destination target index or COMPLETE / SAME.
 */
export function resolveOptionTarget(
  quest: QuestDefinition,
  stepIdx: number,
  opt: QuestStepOption,
  branch: 'success' | 'failure'
): { target: 'COMPLETE' | 'SAME' | number; broken: boolean } {
  const stepById = new Map<string, number>();
  quest.steps.forEach((s, idx) => {
    if (s.id) stepById.set(s.id, idx);
  });

  if (branch === 'success') {
    if (opt.nextStepId) {
      if (opt.nextStepId === 'COMPLETE') return { target: 'COMPLETE', broken: false };
      if (stepById.has(opt.nextStepId)) {
        return { target: stepById.get(opt.nextStepId)!, broken: false };
      }
      return { target: 'COMPLETE', broken: true };
    }
    const raw = opt.nextStepIndex ?? 'NEXT';
    if (raw === 'COMPLETE') return { target: 'COMPLETE', broken: false };
    if (raw === 'NEXT') {
      return stepIdx + 1 < quest.steps.length
        ? { target: stepIdx + 1, broken: false }
        : { target: 'COMPLETE', broken: false };
    }
    if (typeof raw === 'number' && raw >= 0 && raw < quest.steps.length) {
      return { target: raw, broken: false };
    }
    return { target: 'COMPLETE', broken: true };
  }

  // Failure branch
  if (opt.failureNextStepId) {
    if (opt.failureNextStepId === 'COMPLETE') return { target: 'COMPLETE', broken: false };
    if (opt.failureNextStepId === 'SAME') return { target: 'SAME', broken: false };
    if (stepById.has(opt.failureNextStepId)) {
      return { target: stepById.get(opt.failureNextStepId)!, broken: false };
    }
    return { target: 'SAME', broken: true };
  }
  const rawFail = opt.failureNextStepIndex ?? 'SAME';
  if (rawFail === 'SAME') return { target: 'SAME', broken: false };
  if (rawFail === 'COMPLETE') return { target: 'COMPLETE', broken: false };
  if (rawFail === 'NEXT') {
    return stepIdx + 1 < quest.steps.length
      ? { target: stepIdx + 1, broken: false }
      : { target: 'COMPLETE', broken: false };
  }
  if (typeof rawFail === 'number' && rawFail >= 0 && rawFail < quest.steps.length) {
    return { target: rawFail, broken: false };
  }
  return { target: 'SAME', broken: true };
}

function resolveLocationDisplay(
  rawLocId: string | undefined,
  starterLocId: string | undefined,
  worldNodes?: Record<string, WorldNode>
): { locationId: string; locationLabel: string } {
  const effective = (rawLocId || starterLocId || 'ANY').trim();
  if (!effective || effective === 'ANY') {
    return { locationId: 'ANY', locationLabel: 'Any Location Deck' };
  }
  const node = worldNodes?.[effective];
  return {
    locationId: effective,
    locationLabel: node?.name || effective,
  };
}

/**
 * Builds a deterministic, auto-laid-out branching node graph for a QuestDefinition.
 * Zero persisted coordinates required — works cleanly on every built-in and custom quest.
 */
export function buildQuestGraphLayout(
  quest: QuestDefinition,
  worldNodes?: Record<string, WorldNode>
): QuestGraphLayout {
  const steps: QuestStepCard[] = quest.steps || [];
  const edges: QuestGraphEdge[] = [];
  const outgoing = new Map<number, number[]>();
  const stepWarnings = new Map<number, string[]>();
  const globalWarnings: string[] = [];

  let totalChoices = 0;
  let endingCount = 0;
  let branchCount = 0;
  let combatBeatCount = 0;
  let skillCheckCount = 0;

  if (steps.length > 0) {
    edges.push({
      id: `${STARTER_NODE_ID}__accept__0`,
      fromNodeId: STARTER_NODE_ID,
      toNodeId: getStepNodeId(0),
      kind: 'ACCEPT',
      label: quest.starterCard?.acceptLabel || 'Accept Quest',
    });
  } else {
    edges.push({
      id: `${STARTER_NODE_ID}__empty`,
      fromNodeId: STARTER_NODE_ID,
      toNodeId: COMPLETE_NODE_ID,
      kind: 'COMPLETE',
      label: 'No chapters yet',
    });
  }

  steps.forEach((step, stepIdx) => {
    const warns: string[] = [];
    if (!step.title?.trim()) warns.push('Missing chapter title');
    if (!step.description?.trim()) warns.push('Missing narrative prose');
    if (!step.options || step.options.length === 0) warns.push('No player choices');

    const targets: number[] = [];
    const seenEdgeSignatures = new Set<string>();

    (step.options || []).forEach((opt, optIdx) => {
      totalChoices += 1;
      if (opt.isCheck) skillCheckCount += 1;
      if (opt.combatEnemyId) combatBeatCount += 1;

      const successRes = resolveOptionTarget(quest, stepIdx, opt, 'success');
      if (successRes.broken) {
        warns.push(`Choice "${opt.label || optIdx + 1}" points to a missing chapter`);
      }

      if (successRes.target === 'COMPLETE') {
        endingCount += 1;
        const sig = `${stepIdx}->COMPLETE::${optIdx}`;
        if (!seenEdgeSignatures.has(sig)) {
          seenEdgeSignatures.add(sig);
          edges.push({
            id: `e_${stepIdx}_${optIdx}_complete`,
            fromNodeId: getStepNodeId(stepIdx),
            toNodeId: COMPLETE_NODE_ID,
            kind: opt.combatEnemyId ? 'COMBAT' : 'COMPLETE',
            label: opt.endingTitle || opt.label || `Choice ${optIdx + 1}`,
            optionIndex: optIdx,
          });
        }
      } else if (typeof successRes.target === 'number') {
        targets.push(successRes.target);
        const isLinearNext = successRes.target === stepIdx + 1;
        if (!isLinearNext) branchCount += 1;
        const edgeKind: QuestGraphEdgeKind = opt.combatEnemyId
          ? 'COMBAT'
          : isLinearNext
            ? 'NEXT'
            : 'BRANCH';
        edges.push({
          id: `e_${stepIdx}_${optIdx}_to_${successRes.target}`,
          fromNodeId: getStepNodeId(stepIdx),
          toNodeId: getStepNodeId(successRes.target),
          kind: edgeKind,
          label: opt.branchTag || opt.label || `Choice ${optIdx + 1}`,
          optionIndex: optIdx,
          isBackEdge: successRes.target <= stepIdx,
        });
      }

      if (opt.isCheck) {
        const failRes = resolveOptionTarget(quest, stepIdx, opt, 'failure');
        if (failRes.broken) {
          warns.push(`Check fail on "${opt.label || optIdx + 1}" points to missing chapter`);
        }
        if (failRes.target === 'COMPLETE') {
          endingCount += 1;
          edges.push({
            id: `e_${stepIdx}_${optIdx}_fail_complete`,
            fromNodeId: getStepNodeId(stepIdx),
            toNodeId: COMPLETE_NODE_ID,
            kind: 'FAIL',
            label: `Fail: ${opt.label || `Choice ${optIdx + 1}`}`,
            optionIndex: optIdx,
            isCheckFail: true,
          });
        } else if (typeof failRes.target === 'number' && failRes.target !== stepIdx) {
          targets.push(failRes.target);
          branchCount += 1;
          edges.push({
            id: `e_${stepIdx}_${optIdx}_fail_to_${failRes.target}`,
            fromNodeId: getStepNodeId(stepIdx),
            toNodeId: getStepNodeId(failRes.target),
            kind: 'FAIL',
            label: `Fail → Ch. ${failRes.target + 1}`,
            optionIndex: optIdx,
            isCheckFail: true,
            isBackEdge: failRes.target <= stepIdx,
          });
        }
      }
    });

    outgoing.set(stepIdx, Array.from(new Set(targets)));
    stepWarnings.set(stepIdx, warns);
  });

  // BFS depth from Chapter 0 to determine reachable nodes and clean columns
  const depthByStep = new Map<number, number>();
  if (steps.length > 0) {
    const queue: number[] = [0];
    depthByStep.set(0, 1); // Column 0 is Starter, Column 1 is Chapter 1
    while (queue.length > 0) {
      const curr = queue.shift()!;
      const currDepth = depthByStep.get(curr)!;
      const nexts = outgoing.get(curr) || [];
      for (const nxt of nexts) {
        if (!depthByStep.has(nxt)) {
          depthByStep.set(nxt, currDepth + 1);
          queue.push(nxt);
        }
      }
    }
  }

  const unreachableStepIndices: number[] = [];
  let maxStepCol = 1;
  steps.forEach((_, idx) => {
    if (!depthByStep.has(idx)) {
      unreachableStepIndices.push(idx);
      const fallbackCol = Math.min(idx + 1, Math.max(1, maxStepCol + 1));
      depthByStep.set(idx, fallbackCol);
      const w = stepWarnings.get(idx) || [];
      w.push('Unreachable from Chapter 1');
      stepWarnings.set(idx, w);
    }
    const c = depthByStep.get(idx)!;
    if (c > maxStepCol) maxStepCol = c;
  });

  if (unreachableStepIndices.length > 0) {
    globalWarnings.push(
      `${unreachableStepIndices.length} chapter${unreachableStepIndices.length === 1 ? '' : 's'} not linked from Chapter 1`
    );
  }
  if (endingCount === 0 && steps.length > 0) {
    globalWarnings.push('No choice leads to Quest Complete');
  }

  // Group steps into columns and stack parallel branches vertically
  const colGroups = new Map<number, number[]>();
  steps.forEach((_, idx) => {
    const col = depthByStep.get(idx) ?? idx + 1;
    const list = colGroups.get(col) || [];
    list.push(idx);
    colGroups.set(col, list);
  });

  let maxRows = 1;
  colGroups.forEach((list) => {
    if (list.length > maxRows) maxRows = list.length;
  });

  const completeCol = steps.length > 0 ? maxStepCol + 1 : 1;
  const totalHeight =
    PAD_Y * 2 + maxRows * NODE_HEIGHT + Math.max(0, maxRows - 1) * ROW_GAP;
  const centerY = totalHeight / 2;

  const nodes: QuestGraphNode[] = [];

  // Starter Node (Column 0)
  const starterLoc = resolveLocationDisplay(
    quest.starterCard?.locationId,
    undefined,
    worldNodes
  );
  nodes.push({
    id: STARTER_NODE_ID,
    kind: 'STARTER',
    title: quest.starterCard?.title || 'Quest Starter Card',
    subtitle: quest.starterCard?.npcName || 'Quest Giver',
    locationId: starterLoc.locationId,
    locationLabel: starterLoc.locationLabel,
    icon: quest.starterCard?.icon || 'elder.png',
    optionCount: 2,
    hasSkillCheck: false,
    hasCombat: false,
    hasEffects: Boolean(
      (quest.starterCard?.acceptEffects?.length || 0) > 0 ||
        (quest.starterCard?.refuseEffects?.length || 0) > 0
    ),
    isUnreachable: false,
    warnings: [],
    column: 0,
    row: 0,
    x: PAD_X,
    y: Math.round(centerY - NODE_HEIGHT / 2),
    width: NODE_WIDTH,
    height: NODE_HEIGHT,
  });

  // Step Nodes
  colGroups.forEach((indices, col) => {
    const colHeight =
      indices.length * NODE_HEIGHT + Math.max(0, indices.length - 1) * ROW_GAP;
    const startY = centerY - colHeight / 2;
    indices.forEach((stepIdx, rowIdx) => {
      const step = steps[stepIdx];
      const locInfo = resolveLocationDisplay(
        step.locationId,
        quest.starterCard?.locationId,
        worldNodes
      );
      const opts = step.options || [];
      nodes.push({
        id: getStepNodeId(stepIdx),
        kind: 'STEP',
        stepIndex: stepIdx,
        title: step.title || `Chapter ${stepIdx + 1}`,
        subtitle: step.targetName || (step.interactionType === 'NPC' ? 'NPC Encounter' : 'Location Beat'),
        locationId: locInfo.locationId,
        locationLabel: locInfo.locationLabel,
        interactionType: step.interactionType || 'NPC',
        icon: step.icon || quest.starterCard?.icon || 'elder.png',
        optionCount: opts.length,
        hasSkillCheck: opts.some((o) => Boolean(o.isCheck)),
        hasCombat: opts.some((o) => Boolean(o.combatEnemyId)),
        hasEffects: opts.some(
          (o) => (o.effects?.length || 0) > 0 || (o.failureEffects?.length || 0) > 0
        ),
        isUnreachable: unreachableStepIndices.includes(stepIdx),
        warnings: stepWarnings.get(stepIdx) || [],
        column: col,
        row: rowIdx,
        x: PAD_X + col * (NODE_WIDTH + COL_GAP),
        y: Math.round(startY + rowIdx * (NODE_HEIGHT + ROW_GAP)),
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      });
    });
  });

  // Completion Terminal Node
  const completeX = PAD_X + completeCol * (NODE_WIDTH + COL_GAP);
  nodes.push({
    id: COMPLETE_NODE_ID,
    kind: 'COMPLETE',
    title: 'Quest Resolved',
    subtitle: `+${quest.rewards?.gold || 0} Gold · +${quest.rewards?.xp || 0} XP`,
    optionCount: 0,
    hasSkillCheck: false,
    hasCombat: false,
    hasEffects: Boolean(
      (quest.worldImpact?.worldChanges?.length || 0) > 0 ||
        Object.keys(quest.worldImpact?.factionDeltas || {}).length > 0
    ),
    isUnreachable: false,
    warnings: [],
    column: completeCol,
    row: 0,
    x: completeX,
    y: Math.round(centerY - COMPLETE_HEIGHT / 2),
    width: COMPLETE_WIDTH,
    height: COMPLETE_HEIGHT,
  });

  const totalWidth = completeX + COMPLETE_WIDTH + PAD_X;

  return {
    nodes,
    edges,
    width: Math.max(totalWidth, 720),
    height: Math.max(totalHeight, 260),
    diagnostics: {
      totalChapters: steps.length,
      totalChoices,
      endingCount,
      branchCount,
      combatBeatCount,
      skillCheckCount,
      unreachableStepIndices,
      warnings: globalWarnings,
    },
  };
}
