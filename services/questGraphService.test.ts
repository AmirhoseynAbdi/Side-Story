import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_QUESTS } from '../static/questData';
import { INITIAL_WORLD_NODES } from '../static/worldData';
import {
  buildQuestGraphLayout,
  COMPLETE_NODE_ID,
  getStepNodeId,
  STARTER_NODE_ID,
} from './questGraphService';
import { QuestDefinition } from '../types';

test('buildQuestGraphLayout computes starter, branching chapters, edges, and diagnostics for real quests', () => {
  const farmerQuest = INITIAL_QUESTS.find((q) => q.id === 'quest_farmers_missing_wife')!;
  assert.ok(farmerQuest);

  const layout = buildQuestGraphLayout(farmerQuest, INITIAL_WORLD_NODES);
  assert.equal(layout.nodes[0].id, STARTER_NODE_ID);
  assert.equal(layout.nodes[layout.nodes.length - 1].id, COMPLETE_NODE_ID);
  assert.equal(layout.diagnostics.totalChapters, farmerQuest.steps.length);
  assert.ok(layout.diagnostics.totalChoices >= farmerQuest.steps.length);
  assert.ok(layout.diagnostics.endingCount >= 1);
  assert.ok(layout.edges.some((e) => e.fromNodeId === STARTER_NODE_ID && e.toNodeId === getStepNodeId(0)));
  assert.ok(layout.edges.some((e) => e.toNodeId === COMPLETE_NODE_ID));
  assert.ok(layout.width >= 720 && layout.height >= 260);
});

test('buildQuestGraphLayout flags unreachable chapters and skill-check failure branches cleanly', () => {
  const customQuest: QuestDefinition = {
    id: 'quest_graph_branch_test',
    title: 'Branch Test',
    summary: 'Verify parallel branches and unreachable detection.',
    conditions: [],
    starterCard: {
      title: 'Start',
      npcName: 'Scout',
      locationId: 'crossroads',
      icon: 'guard.png',
      description: 'Begin the mission.',
      acceptLabel: 'Accept',
      refuseLabel: 'Decline',
    },
    rewards: { gold: 50, xp: 40, itemIds: [] },
    steps: [
      {
        id: 's0',
        stepNumber: 1,
        title: 'Gate Choice',
        objective: 'Pick a path',
        interactionType: 'LOCATION',
        targetName: 'Gate',
        icon: 'guard.png',
        description: 'Two doors stand before you.',
        options: [
          {
            id: 'o1',
            label: 'Force lock',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 12,
            nextStepIndex: 1,
            failureNextStepIndex: 2,
          },
        ],
      },
      {
        id: 's1',
        stepNumber: 2,
        title: 'Success Vault',
        objective: 'Claim loot',
        interactionType: 'LOCATION',
        targetName: 'Vault',
        icon: 'elder.png',
        description: 'You slip inside.',
        options: [{ id: 'o2', label: 'Escape', nextStepIndex: 'COMPLETE' }],
      },
      {
        id: 's2',
        stepNumber: 3,
        title: 'Alarm Ambush',
        objective: 'Fight guards',
        interactionType: 'NPC',
        targetName: 'Guard',
        icon: 'bandit.png',
        description: 'Guards rush in!',
        options: [
          {
            id: 'o3',
            label: 'Fight out',
            combatEnemyId: 'mob_crossroads_bandit',
            nextStepIndex: 'COMPLETE',
          },
        ],
      },
      {
        id: 's3',
        stepNumber: 4,
        title: 'Orphan Secret Room',
        objective: 'Unlinked',
        interactionType: 'LOCATION',
        targetName: 'Room',
        icon: 'elder.png',
        description: 'Nobody points here.',
        options: [{ id: 'o4', label: 'Leave', nextStepIndex: 'COMPLETE' }],
      },
    ],
  };

  const layout = buildQuestGraphLayout(customQuest, INITIAL_WORLD_NODES);
  assert.deepEqual(layout.diagnostics.unreachableStepIndices, [3]);
  assert.equal(layout.diagnostics.combatBeatCount, 1);
  assert.equal(layout.diagnostics.skillCheckCount, 1);
  assert.ok(layout.edges.some((e) => e.kind === 'FAIL' && e.toNodeId === getStepNodeId(2)));
  assert.ok(layout.edges.some((e) => e.kind === 'COMBAT' && e.fromNodeId === getStepNodeId(2)));

  const orphanNode = layout.nodes.find((n) => n.id === getStepNodeId(3))!;
  assert.equal(orphanNode.isUnreachable, true);
  assert.ok(orphanNode.warnings.some((w) => w.includes('Unreachable')));
});
