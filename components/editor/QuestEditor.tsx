import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActionDefinition,
  ActionEffect,
  ActionOutcome,
  Agent,
  Attribute,
  CustomAudioAsset,
  FactionDefinition,
  ItemDefinition,
  NarrativeScene,
  QuestCondition,
  QuestConditionType,
  QuestDefinition,
  QuestStepCard,
  QuestStepOption,
  StoryWorldChange,
  WorldNode,
} from '../../types';
import { modService } from '../../services/modService';
import { assetService } from '../../services/assetService';
import { useGame } from '../../context/GameContext';
import { EffectListEditor } from './shared/VariableRuleBuilder';
import { CombatOutcomesSection } from './shared/UniversalEffectEditors';
import { DelimitedTextInput } from './shared/DelimitedTextInput';
import {
  COMPLETE_NODE_ID,
  getStepNodeId,
  resolveOptionTarget,
  STARTER_NODE_ID,
} from '../../services/questGraphService';
import { QuestChapterGraph } from './quest/QuestChapterGraph';
import { QuestLiveCardPreview } from './quest/QuestLiveCardPreview';
import { QuestSwipePad } from './quest/QuestSwipePad';
import {
  BackdropVisualPicker,
  DisclosureDrawer,
  PortraitGalleryPicker,
} from './quest/QuestVisualPickers';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Columns2,
  Copy,
  Dices,
  Eye,
  Flame,
  GitFork,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Plus,
  Save,
  ScrollText,
  Search,
  ShieldAlert,
  Skull,
  Swords,
  Trash2,
} from 'lucide-react';
import { SYSTEM_TRIGGER_CATALOG } from '../../services/moduleTriggerService';

interface QuestEditorProps {
  initialSelectedId?: string | null;
  onBack: () => void;
  onPlaytestQuest?: (questId: string) => void;
}

type InspectorTab = 'overview' | 'starter' | 'chapter' | 'impact';
type StageMode = 'split' | 'graph' | 'preview';

const CONDITION_TYPES: { value: QuestConditionType; label: string }[] = [
  { value: 'MIN_LEVEL', label: 'Minimum Hero Level' },
  { value: 'COMPLETED_QUEST_ID', label: 'Completed Quest' },
  { value: 'LOCATION_ID', label: 'At Location' },
  { value: 'HAS_ITEM', label: 'Has Item in Bag' },
  { value: 'HAS_FACTION', label: 'Aligned With Faction' },
  { value: 'PRESENT_AGENT_ID', label: 'NPC Present in Location' },
  { value: 'MIN_POWER', label: 'Minimum Combat Power' },
  { value: 'MIN_LOCATION_STABILITY', label: 'Minimum Location Stability' },
];

const ATTRIBUTE_LIST: Attribute[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

const DIRECTION_LABELS = ['Swipe Right →', 'Swipe Left ←', 'Swipe Down ↓', 'Swipe Up ↑'];

const createEmptyQuest = (defaultLocId = 'crossroads'): QuestDefinition => {
  const id = `quest_custom_${Date.now()}`;
  return {
    id,
    title: 'New Narrative Quest',
    summary: 'Describe the overarching story arc and stakes of this storyline.',
    conditions: [{ type: 'MIN_LEVEL', value: 1 }],
    starterCard: {
      title: 'A Stranger’s Urgent Plea',
      npcName: 'Wayward Messenger',
      locationId: defaultLocId,
      icon: 'elder.png',
      description:
        'A breathless messenger steps from the mist with a sealed letter and asks for your aid.',
      acceptLabel: 'Accept Quest',
      refuseLabel: 'Refuse',
    },
    rewards: {
      gold: 100,
      xp: 80,
      itemIds: [],
    },
    steps: [
      {
        id: `${id}_step_1`,
        stepNumber: 1,
        title: 'The First Clue',
        objective: 'Investigate the opening lead and decide your approach.',
        interactionType: 'LOCATION',
        locationId: defaultLocId,
        targetName: 'Old Crossroads Milestone',
        icon: 'guard.png',
        description: 'You arrive at the scene and examine the tracks left behind in the mud.',
        options: [
          {
            id: `${id}_opt_1`,
            label: 'Follow the trail directly',
            nextStepIndex: 'COMPLETE',
            xpDelta: 25,
            resultLog: 'You follow the trail and resolve the mystery.',
          },
          {
            id: `${id}_opt_2`,
            label: 'Inspect the tracks closely',
            isCheck: true,
            checkAttribute: 'wis',
            difficultyClass: 10,
            nextStepIndex: 'COMPLETE',
            xpDelta: 40,
            resultLog: 'Your sharp instincts uncover a hidden clue before completing the lead.',
          },
        ],
      },
    ],
  };
};

export const QuestEditor: React.FC<QuestEditorProps> = ({ initialSelectedId, onPlaytestQuest }) => {
  const { actions } = useGame();
  const [quests, setQuests] = useState<QuestDefinition[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [formData, setFormData] = useState<QuestDefinition>(() => createEmptyQuest());
  const [savedSnapshot, setSavedSnapshot] = useState<string>('');

  const [search, setSearch] = useState('');
  const [rosterOpen, setRosterOpen] = useState(true);
  const [stageMode, setStageMode] = useState<StageMode>('split');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('chapter');
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number>(0);
  const [previewMode, setPreviewMode] = useState<'starter' | 'step'>('step');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(getStepNodeId(0));
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const allAgentsMap = useMemo(() => modService.getAllAgentsAndMobs(), [quests]);
  const worldNodesMap = useMemo(() => modService.getMergedWorldNodes(), [quests]);
  const factionsList = useMemo<FactionDefinition[]>(() => modService.getMergedFactions(), [quests]);
  const itemsMap = useMemo<Record<string, ItemDefinition>>(() => modService.getMergedItems(), [quests]);
  const actionsMap = useMemo<Record<string, ActionDefinition>>(() => modService.getMergedActions(), [quests]);
  const narrativesList = useMemo<NarrativeScene[]>(() => modService.getMergedNarratives(), [quests]);
  const customAudioAssets = useMemo<CustomAudioAsset[]>(() => modService.getCustomAudioAssets(), [quests]);
  const customBackgrounds = useMemo(() => modService.getCustomBackgrounds(), [quests]);

  const worldNodesList = useMemo(
    () => Object.values(worldNodesMap) as WorldNode[],
    [worldNodesMap]
  );
  const npcList = useMemo(
    () => (Object.values(allAgentsMap) as Agent[]).filter((a) => a.id !== 'player'),
    [allAgentsMap]
  );
  const monsterList = useMemo(
    () => (Object.values(allAgentsMap) as Agent[]).filter((a) => a.type === 'MONSTER'),
    [allAgentsMap]
  );
  const itemsList = useMemo(
    () => Object.values(itemsMap) as ItemDefinition[],
    [itemsMap]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const loadQuestIntoForm = useCallback((quest: QuestDefinition) => {
    const cloned = JSON.parse(JSON.stringify(quest)) as QuestDefinition;
    setSelectedId(cloned.id);
    setFormData(cloned);
    setSavedSnapshot(JSON.stringify(cloned));
    setSelectedStepIdx(0);
    setSelectedOptionIdx(0);
    setPreviewMode(cloned.steps.length > 0 ? 'step' : 'starter');
    setSelectedNodeId(cloned.steps.length > 0 ? getStepNodeId(0) : STARTER_NODE_ID);
    setInspectorTab(cloned.steps.length > 0 ? 'chapter' : 'starter');
    setPendingDeleteId(null);
  }, []);

  const refreshQuests = useCallback(
    (targetId?: string | null) => {
      const merged = modService.getMergedQuests();
      setQuests(merged);
      const preferred =
        (targetId && merged.find((q) => q.id === targetId)) ||
        (selectedId && merged.find((q) => q.id === selectedId)) ||
        merged[0];
      if (preferred) {
        loadQuestIntoForm(preferred);
      } else {
        const blank = createEmptyQuest(worldNodesList[0]?.id || 'crossroads');
        setSelectedId('');
        setFormData(blank);
        setSavedSnapshot(JSON.stringify(blank));
      }
    },
    [selectedId, loadQuestIntoForm, worldNodesList]
  );

  useEffect(() => {
    refreshQuests(initialSelectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSelectedId]);

  const isDirty = useMemo(
    () => Boolean(savedSnapshot) && JSON.stringify(formData) !== savedSnapshot,
    [formData, savedSnapshot]
  );

  const handleSaveQuest = useCallback(() => {
    const cleanId = formData.id.trim() || `quest_custom_${Date.now()}`;
    const normalizedSteps = formData.steps.map((s, idx) => ({
      ...s,
      id: s.id?.trim() || `${cleanId}_step_${idx + 1}`,
      stepNumber: idx + 1,
    }));
    const payload: QuestDefinition = {
      ...formData,
      id: cleanId,
      title: formData.title.trim() || 'Untitled Quest',
      steps: normalizedSteps,
    };

    modService.upsertQuest(payload);
    actions.reloadMods();
    const updatedList = modService.getMergedQuests();
    setQuests(updatedList);
    setSelectedId(cleanId);
    setFormData(payload);
    setSavedSnapshot(JSON.stringify(payload));
    showToast(`Saved "${payload.title}"`);
  }, [formData, actions, showToast]);

  // Cmd/Ctrl+S shortcut for effortless saving
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveQuest();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSaveQuest]);

  const handleCreateNew = () => {
    const blank = createEmptyQuest(worldNodesList[0]?.id || 'crossroads');
    setSelectedId('');
    setFormData(blank);
    setSavedSnapshot('');
    setSelectedStepIdx(0);
    setSelectedOptionIdx(0);
    setPreviewMode('starter');
    setSelectedNodeId(STARTER_NODE_ID);
    setInspectorTab('overview');
  };

  const handleDuplicateQuest = () => {
    const copyId = `${formData.id}_copy_${Date.now().toString().slice(-4)}`;
    const cloned: QuestDefinition = {
      ...(JSON.parse(JSON.stringify(formData)) as QuestDefinition),
      id: copyId,
      title: `${formData.title} (Copy)`,
    };
    modService.upsertQuest(cloned);
    actions.reloadMods();
    setQuests(modService.getMergedQuests());
    loadQuestIntoForm(cloned);
    showToast(`Duplicated as "${cloned.title}"`);
  };

  const handleDeleteQuest = (id: string) => {
    modService.deleteQuest(id);
    actions.reloadMods();
    setPendingDeleteId(null);
    const merged = modService.getMergedQuests();
    setQuests(merged);
    if (merged.length > 0) {
      loadQuestIntoForm(merged[0]);
    } else {
      handleCreateNew();
    }
    showToast('Quest deleted');
  };

  // --- CONDITION HELPERS ---
  const handleAddCondition = () => {
    const nextCond: QuestCondition = { type: 'MIN_LEVEL', value: 1 };
    setFormData((prev) => ({
      ...prev,
      conditions: [...(prev.conditions || []), nextCond],
    }));
  };

  const handleUpdateCondition = (idx: number, updates: Partial<QuestCondition>) => {
    setFormData((prev) => ({
      ...prev,
      conditions: prev.conditions.map((c, i) => (i === idx ? { ...c, ...updates } : c)),
    }));
  };

  const handleRemoveCondition = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== idx),
    }));
  };

  // --- CHAPTER STEP HELPERS ---
  const handleSelectStarterNode = () => {
    setSelectedNodeId(STARTER_NODE_ID);
    setPreviewMode('starter');
    setInspectorTab('starter');
  };

  const handleSelectStepNode = (stepIdx: number) => {
    const clamped = Math.max(0, Math.min(stepIdx, Math.max(0, formData.steps.length - 1)));
    setSelectedStepIdx(clamped);
    setSelectedOptionIdx(0);
    setSelectedNodeId(getStepNodeId(clamped));
    setPreviewMode('step');
    setInspectorTab('chapter');
  };

  const handleSelectCompleteNode = () => {
    setSelectedNodeId(COMPLETE_NODE_ID);
    setInspectorTab('impact');
  };

  const handleAddStep = () => {
    const nextNum = formData.steps.length + 1;
    const defaultLoc =
      formData.steps[selectedStepIdx]?.locationId ||
      formData.starterCard.locationId ||
      'ANY';
    const newStep: QuestStepCard = {
      id: `${formData.id}_step_${Date.now()}`,
      stepNumber: nextNum,
      title: `Chapter ${nextNum}: New Encounter`,
      objective: 'Describe what the hero needs to accomplish here.',
      interactionType: 'NPC',
      locationId: defaultLoc,
      targetName: 'Encounter Target',
      icon: 'guard.png',
      description: 'Write the narrative moment players read when drawing this quest card.',
      options: [
        {
          id: `opt_${Date.now()}_1`,
          label: 'Press forward',
          nextStepIndex: 'COMPLETE',
          xpDelta: 20,
          resultLog: 'You press forward into the next chapter.',
        },
        {
          id: `opt_${Date.now()}_2`,
          label: 'Inspect carefully',
          isCheck: true,
          checkAttribute: 'wis',
          difficultyClass: 11,
          nextStepIndex: 'COMPLETE',
          xpDelta: 30,
          resultLog: 'Your sharp observation pays off.',
        },
      ],
    };

    const nextIdx = formData.steps.length;
    setFormData((prev) => ({
      ...prev,
      steps: [...prev.steps, newStep],
    }));
    setSelectedStepIdx(nextIdx);
    setSelectedOptionIdx(0);
    setSelectedNodeId(getStepNodeId(nextIdx));
    setPreviewMode('step');
    setInspectorTab('chapter');
  };

  const handleDuplicateStep = (idx: number) => {
    const src = formData.steps[idx];
    if (!src) return;
    const copy: QuestStepCard = {
      ...(JSON.parse(JSON.stringify(src)) as QuestStepCard),
      id: `${formData.id}_step_${Date.now()}`,
      title: `${src.title} (Branch)`,
    };
    const nextSteps = [...formData.steps];
    nextSteps.splice(idx + 1, 0, copy);
    setFormData((prev) => ({
      ...prev,
      steps: nextSteps.map((s, i) => ({ ...s, stepNumber: i + 1 })),
    }));
    handleSelectStepNode(idx + 1);
  };

  const handleRemoveStep = (idx: number) => {
    if (formData.steps.length <= 1) {
      showToast('A quest needs at least 1 chapter card.');
      return;
    }
    const nextSteps = formData.steps
      .filter((_, i) => i !== idx)
      .map((s, i) => ({ ...s, stepNumber: i + 1 }));
    setFormData((prev) => ({ ...prev, steps: nextSteps }));
    const nextIdx = Math.max(0, Math.min(idx, nextSteps.length - 1));
    setSelectedStepIdx(nextIdx);
    setSelectedOptionIdx(0);
    setSelectedNodeId(getStepNodeId(nextIdx));
  };

  const handleMoveStep = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= formData.steps.length) return;
    setFormData((prev) => {
      const copy = [...prev.steps];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return {
        ...prev,
        steps: copy.map((s, i) => ({ ...s, stepNumber: i + 1 })),
      };
    });
    setSelectedStepIdx(targetIdx);
    setSelectedNodeId(getStepNodeId(targetIdx));
  };

  const handleUpdateStep = (idx: number, updates: Partial<QuestStepCard>) => {
    setFormData((prev) => ({
      ...prev,
      steps: prev.steps.map((s, i) => (i === idx ? { ...s, ...updates } : s)),
    }));
  };

  // --- OPTION HELPERS ---
  const handleAddStepOption = (stepIdx: number) => {
    const step = formData.steps[stepIdx];
    if (!step) return;
    if (step.options.length >= 4) {
      showToast('Each quest card supports up to 4 directional choices.');
      return;
    }
    const nextIdx = step.options.length;
    const newOpt: QuestStepOption = {
      id: `opt_${Date.now()}_${nextIdx + 1}`,
      label: `Choice ${nextIdx + 1}`,
      nextStepIndex: stepIdx === formData.steps.length - 1 ? 'COMPLETE' : 'NEXT',
      resultLog: 'You make your choice and continue onward.',
    };
    handleUpdateStep(stepIdx, { options: [...step.options, newOpt] });
    setSelectedOptionIdx(nextIdx);
  };

  const handleUpdateStepOption = (
    stepIdx: number,
    optIdx: number,
    updates: Partial<QuestStepOption>
  ) => {
    const step = formData.steps[stepIdx];
    if (!step) return;
    const nextOptions = step.options.map((o, i) => (i === optIdx ? { ...o, ...updates } : o));
    handleUpdateStep(stepIdx, { options: nextOptions });
  };

  const handleRemoveStepOption = (stepIdx: number, optIdx: number) => {
    const step = formData.steps[stepIdx];
    if (!step) return;
    if (step.options.length <= 1) {
      showToast('Each chapter needs at least 1 player choice.');
      return;
    }
    const nextOptions = step.options.filter((_, i) => i !== optIdx);
    handleUpdateStep(stepIdx, { options: nextOptions });
    setSelectedOptionIdx((prev) => Math.max(0, Math.min(prev, nextOptions.length - 1)));
  };

  const handleSwapStepOption = (stepIdx: number, optIdx: number, delta: -1 | 1) => {
    const step = formData.steps[stepIdx];
    if (!step) return;
    const targetIdx = optIdx + delta;
    if (targetIdx < 0 || targetIdx >= step.options.length) return;
    const copy = [...step.options];
    const [moved] = copy.splice(optIdx, 1);
    copy.splice(targetIdx, 0, moved);
    handleUpdateStep(stepIdx, { options: copy });
    setSelectedOptionIdx(targetIdx);
  };

  const handleSimulateFollowOption = (optIdx: number) => {
    const step = formData.steps[selectedStepIdx];
    const opt = step?.options[optIdx];
    if (!step || !opt) return;
    const dest = resolveOptionTarget(formData, selectedStepIdx, opt, 'success');
    if (dest.target === 'COMPLETE') {
      handleSelectCompleteNode();
      showToast(`Simulated "${opt.label}" → Quest Completed`);
    } else if (typeof dest.target === 'number') {
      handleSelectStepNode(dest.target);
      showToast(`Simulated "${opt.label}" → Chapter ${dest.target + 1}`);
    }
  };

  const filteredQuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quests;
    return quests.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        (worldNodesMap[item.starterCard.locationId]?.name || '').toLowerCase().includes(q)
    );
  }, [quests, search, worldNodesMap]);

  const activeStep = formData.steps[selectedStepIdx];
  const clampedOptIdx = activeStep
    ? Math.max(0, Math.min(selectedOptionIdx, Math.max(0, activeStep.options.length - 1)))
    : 0;
  const activeOption = activeStep?.options[clampedOptIdx];

  const renderConditionValueControl = (cond: QuestCondition, idx: number) => {
    const baseCls =
      'flex-1 min-w-0 bg-[#14110e] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]';

    if (cond.type === 'LOCATION_ID') {
      return (
        <select
          value={String(cond.value || '')}
          onChange={(e) => handleUpdateCondition(idx, { value: e.target.value })}
          className={baseCls}
        >
          <option value="">Select location...</option>
          {worldNodesList.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
      );
    }

    if (cond.type === 'COMPLETED_QUEST_ID') {
      return (
        <select
          value={String(cond.value || '')}
          onChange={(e) => handleUpdateCondition(idx, { value: e.target.value })}
          className={baseCls}
        >
          <option value="">Select prerequisite quest...</option>
          {quests
            .filter((q) => q.id !== formData.id)
            .map((q) => (
              <option key={q.id} value={q.id}>
                {q.title}
              </option>
            ))}
        </select>
      );
    }

    if (cond.type === 'HAS_ITEM') {
      return (
        <select
          value={String(cond.value || '')}
          onChange={(e) => handleUpdateCondition(idx, { value: e.target.value })}
          className={baseCls}
        >
          <option value="">Select required item...</option>
          {itemsList.map((it) => (
            <option key={it.id} value={it.id}>
              {it.name}
            </option>
          ))}
        </select>
      );
    }

    if (cond.type === 'HAS_FACTION') {
      return (
        <select
          value={String(cond.value || '')}
          onChange={(e) => handleUpdateCondition(idx, { value: e.target.value })}
          className={baseCls}
        >
          <option value="">Select faction...</option>
          {factionsList.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      );
    }

    if (cond.type === 'PRESENT_AGENT_ID') {
      return (
        <select
          value={String(cond.value || '')}
          onChange={(e) => handleUpdateCondition(idx, { value: e.target.value })}
          className={baseCls}
        >
          <option value="">Select NPC...</option>
          {npcList.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      );
    }

    return (
      <input
        type="number"
        value={cond.value}
        onChange={(e) => handleUpdateCondition(idx, { value: Number(e.target.value) || 0 })}
        className={`${baseCls} font-mono`}
      />
    );
  };

  const renderWorldChangesEditor = (
    changes: StoryWorldChange[],
    onChangeList: (next: StoryWorldChange[]) => void,
    testIdPrefix: string
  ) => {
    const defaultLoc =
      formData.starterCard.locationId && formData.starterCard.locationId !== 'ANY'
        ? formData.starterCard.locationId
        : worldNodesList[0]?.id || 'crossroads';

    const addMutation = (kind: StoryWorldChange['kind']) => {
      if (kind === 'DESTROY_LOCATION') {
        const node = worldNodesMap[defaultLoc];
        onChangeList([
          ...changes,
          {
            kind: 'DESTROY_LOCATION',
            locationId: defaultLoc,
            ruinedName: node?.ruinedName || `Scorched Ruins of ${node?.name || defaultLoc}`,
            ruinedDescription:
              node?.ruinedDescription ||
              'Smoldering ruins haunted by desperate survivors and ash-looters.',
            casualtyAgentIds: [],
            causeOfDeath: `Perished when ${node?.name || defaultLoc} was destroyed.`,
            summary: `${node?.name || defaultLoc} Destroyed (Scorched Ruins)`,
          },
        ]);
        return;
      }
      if (kind === 'KILL_AGENT') {
        const target = npcList[0];
        onChangeList([
          ...changes,
          {
            kind: 'KILL_AGENT',
            agentId: target?.id || '',
            causeOfDeath: 'Slain permanently during the quest.',
            summary: `${target?.name || 'NPC'} Slain (Permanent Death)`,
          },
        ]);
        return;
      }
      if (kind === 'DESTROY_FACTION') {
        const fac = factionsList[0];
        onChangeList([
          ...changes,
          {
            kind: 'DESTROY_FACTION',
            factionId: fac?.id || '',
            summary: `${fac?.name || 'Faction'} Shattered Permanently`,
          },
        ]);
        return;
      }
      if (kind === 'UNLOCK_LOCATION') {
        onChangeList([
          ...changes,
          {
            kind: 'UNLOCK_LOCATION',
            locationId: 'ALL',
            summary: 'Realm Unlocked · All Sealed Regions Opened',
          },
        ]);
        return;
      }
      if (kind === 'LOCK_LOCATION') {
        const node = worldNodesMap[defaultLoc];
        onChangeList([
          ...changes,
          {
            kind: 'LOCK_LOCATION',
            locationId: defaultLoc,
            lockReason: 'Sealed until the blockade is lifted.',
            summary: `${node?.name || defaultLoc} Sealed`,
          },
        ]);
        return;
      }
      onChangeList([
        ...changes,
        {
          kind: 'LOCATION_MUTATION',
          locationId: defaultLoc,
          stabilityDelta: 5,
          summary: `${worldNodesMap[defaultLoc]?.name || defaultLoc}: +5% Stability`,
        },
      ]);
    };

    const updateAt = (idx: number, patch: Partial<StoryWorldChange>) => {
      onChangeList(changes.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
    };

    const removeAt = (idx: number) => {
      onChangeList(changes.filter((_, i) => i !== idx));
    };

    return (
      <div className="space-y-2.5" data-testid={testIdPrefix}>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid={`${testIdPrefix}-add-stability`}
            onClick={() => addMutation('LOCATION_MUTATION')}
            className="px-2 py-1 rounded-lg bg-[#221c17] hover:bg-[#2c241d] border border-[#e8ce9e]/14 text-[11px] font-medium text-[#59a976] flex items-center gap-1 cursor-pointer"
          >
            <Plus size={11} />
            <span>Stability</span>
          </button>
          <button
            type="button"
            data-testid={`${testIdPrefix}-add-unlock-location`}
            onClick={() => addMutation('UNLOCK_LOCATION')}
            className="px-2 py-1 rounded-lg bg-[#221c17] hover:bg-[#2c241d] border border-[#dfb563]/35 text-[11px] font-medium text-[#dfb563] flex items-center gap-1 cursor-pointer"
          >
            <Plus size={11} />
            <span>Unlock Map</span>
          </button>
          <button
            type="button"
            data-testid={`${testIdPrefix}-add-destroy-location`}
            onClick={() => addMutation('DESTROY_LOCATION')}
            className="px-2 py-1 rounded-lg bg-[#261413] hover:bg-[#331a18] border border-[#cf564e]/35 text-[11px] font-medium text-[#ef6a63] flex items-center gap-1 cursor-pointer"
          >
            <Flame size={11} />
            <span>Raze Location</span>
          </button>
          <button
            type="button"
            data-testid={`${testIdPrefix}-add-kill-agent`}
            onClick={() => addMutation('KILL_AGENT')}
            className="px-2 py-1 rounded-lg bg-[#261413] hover:bg-[#331a18] border border-[#cf564e]/35 text-[11px] font-medium text-[#ef6a63] flex items-center gap-1 cursor-pointer"
          >
            <Skull size={11} />
            <span>Kill NPC</span>
          </button>
          <button
            type="button"
            data-testid={`${testIdPrefix}-add-destroy-faction`}
            onClick={() => addMutation('DESTROY_FACTION')}
            className="px-2 py-1 rounded-lg bg-[#261413] hover:bg-[#331a18] border border-[#cf564e]/35 text-[11px] font-medium text-[#ef6a63] flex items-center gap-1 cursor-pointer"
          >
            <ShieldAlert size={11} />
            <span>Shatter Faction</span>
          </button>
        </div>

        {changes.length === 0 ? (
          <div className="text-xs text-[#8d7e69]">
            No world mutations configured yet. Add stability shifts, map unlocks, or permanent tragedies above.
          </div>
        ) : (
          <div className="space-y-2.5">
            {changes.map((chg, idx) => {
              const isDevastating =
                chg.kind === 'DESTROY_LOCATION' ||
                chg.kind === 'KILL_AGENT' ||
                chg.kind === 'DESTROY_FACTION';

              return (
                <div
                  key={idx}
                  className={`p-2.5 rounded-lg border space-y-2 ${
                    isDevastating
                      ? 'bg-[#1a100f] border-[#cf564e]/40'
                      : 'bg-[#120f0c] border-[#e8ce9e]/10'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <select
                      value={chg.kind}
                      onChange={(e) =>
                        updateAt(idx, { kind: e.target.value as StoryWorldChange['kind'] })
                      }
                      className={`bg-[#191512] border rounded-lg px-2 py-1 text-[11px] font-semibold ${
                        isDevastating
                          ? 'border-[#cf564e]/45 text-[#ef6a63]'
                          : 'border-[#e8ce9e]/14 text-[#dfb563]'
                      }`}
                    >
                      <option value="LOCATION_MUTATION">Location Stability</option>
                      <option value="UNLOCK_LOCATION">Unlock Location / Whole Map</option>
                      <option value="LOCK_LOCATION">Seal Location</option>
                      <option value="DESTROY_LOCATION">Raze Location (Ruins)</option>
                      <option value="KILL_AGENT">Kill NPC (Permanent)</option>
                      <option value="DESTROY_FACTION">Shatter Faction</option>
                    </select>

                    {(chg.kind === 'LOCATION_MUTATION' ||
                      chg.kind === 'DESTROY_LOCATION' ||
                      chg.kind === 'UNLOCK_LOCATION' ||
                      chg.kind === 'LOCK_LOCATION') && (
                      <select
                        value={chg.locationId || ''}
                        onChange={(e) => updateAt(idx, { locationId: e.target.value })}
                        className="flex-1 min-w-0 bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1 text-xs text-[#f3ead8]"
                      >
                        {chg.kind === 'UNLOCK_LOCATION' && (
                          <option value="ALL">★ Entire World Map (Unlock All)</option>
                        )}
                        {worldNodesList.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {chg.kind === 'KILL_AGENT' && (
                      <select
                        value={chg.agentId || ''}
                        onChange={(e) => updateAt(idx, { agentId: e.target.value })}
                        className="flex-1 min-w-0 bg-[#191512] border border-[#cf564e]/35 rounded-lg px-2 py-1 text-xs text-[#f3ead8]"
                      >
                        <option value="">Select NPC to slay permanently...</option>
                        {npcList.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} ({a.id})
                          </option>
                        ))}
                      </select>
                    )}

                    {chg.kind === 'DESTROY_FACTION' && (
                      <select
                        value={chg.factionId || ''}
                        onChange={(e) => updateAt(idx, { factionId: e.target.value })}
                        className="flex-1 min-w-0 bg-[#191512] border border-[#cf564e]/35 rounded-lg px-2 py-1 text-xs text-[#f3ead8]"
                      >
                        <option value="">Select Faction to shatter...</option>
                        {factionsList.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {chg.kind === 'LOCATION_MUTATION' && (
                      <input
                        type="number"
                        value={chg.stabilityDelta ?? 0}
                        onChange={(e) =>
                          updateAt(idx, { stabilityDelta: Number(e.target.value) || 0 })
                        }
                        title="Stability Delta (%)"
                        className="w-16 bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1 text-xs font-mono text-[#59a976] text-right"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => removeAt(idx)}
                      className="p-1 text-[#7f715d] hover:text-[#cf564e] cursor-pointer shrink-0"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {chg.kind === 'DESTROY_LOCATION' && (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={chg.ruinedName || ''}
                        onChange={(e) => updateAt(idx, { ruinedName: e.target.value })}
                        placeholder="Ruined location title (e.g. Ashes of Oakhaven)"
                        className="w-full bg-[#191512] border border-[#cf564e]/30 rounded-lg px-2.5 py-1 text-xs text-[#f3ead8]"
                      />
                      <textarea
                        rows={2}
                        value={chg.ruinedDescription || ''}
                        onChange={(e) => updateAt(idx, { ruinedDescription: e.target.value })}
                        placeholder="Scorched ruins description shown on map & deck..."
                        className="w-full bg-[#191512] border border-[#cf564e]/30 rounded-lg px-2.5 py-1 text-xs text-[#d9cbb4]"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#c99d99]">
                            Casualty NPCs (permanently slain)
                          </span>
                          <select
                            value=""
                            onChange={(e) => {
                              const id = e.target.value;
                              if (!id) return;
                              updateAt(idx, {
                                casualtyAgentIds: Array.from(
                                  new Set([...(chg.casualtyAgentIds || []), id])
                                ),
                              });
                            }}
                            className="bg-[#191512] border border-[#cf564e]/30 rounded px-2 py-0.5 text-[11px] text-[#ef6a63]"
                          >
                            <option value="">+ Add casualty...</option>
                            {npcList.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <DelimitedTextInput
                          values={chg.casualtyAgentIds}
                          onChange={(casualtyAgentIds) => updateAt(idx, { casualtyAgentIds })}
                          delimiter=","
                          placeholder="npc_innkeeper_bram, npc_broker_tamsin"
                          className="w-full bg-[#191512] border border-[#cf564e]/30 rounded-lg px-2.5 py-1 text-xs font-mono text-[#e5a8a3]"
                        />
                      </div>
                    </div>
                  )}

                  {(chg.kind === 'KILL_AGENT' || chg.kind === 'DESTROY_LOCATION') && (
                    <input
                      type="text"
                      value={chg.causeOfDeath || ''}
                      onChange={(e) => updateAt(idx, { causeOfDeath: e.target.value })}
                      placeholder="Cause of death recorded in Fallen Souls memorial..."
                      className="w-full bg-[#191512] border border-[#cf564e]/30 rounded-lg px-2.5 py-1 text-xs text-[#d9cbb4]"
                    />
                  )}

                  <input
                    type="text"
                    value={chg.summary}
                    onChange={(e) => updateAt(idx, { summary: e.target.value })}
                    placeholder="Summary shown to players in Chronicle & Outcome Card..."
                    className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1 text-xs text-[#d9cbb4]"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      data-testid="quest-studio"
      className="flex flex-col h-full bg-[#100d0b] text-[#f3ead8] overflow-hidden"
    >
      {/* Quest Studio Action Sub-Bar */}
      <div className="px-3.5 py-2.5 border-b border-[#e8ce9e]/10 bg-[#15120f] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setRosterOpen((v) => !v)}
            aria-label={rosterOpen ? 'Hide quest roster' : 'Show quest roster'}
            title={rosterOpen ? 'Hide Quest List' : 'Show Quest List'}
            className="p-1.5 rounded-lg bg-[#1d1814] hover:bg-[#261f19] border border-[#e8ce9e]/12 text-[#a6967f] hover:text-[#f3ead8] transition-colors cursor-pointer shrink-0"
          >
            {rosterOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm md:text-base font-serif font-semibold text-[#f3ead8] truncate">
                {formData.title || 'Untitled Quest'}
              </h1>
              {isDirty && (
                <span className="text-[11px] text-[#dfb563] whitespace-nowrap shrink-0">
                  · Unsaved changes
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#8d7e69] flex items-center gap-2">
              <span>{formData.steps.length} chapters</span>
              <span aria-hidden="true">·</span>
              <span>
                {worldNodesMap[formData.starterCard.locationId]?.name ||
                  formData.starterCard.locationId ||
                  'Any Deck'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {toast && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#18241b] border border-[#59a976]/40 text-[#79c996] text-xs font-medium">
              <CheckCircle2 size={13} />
              <span>{toast}</span>
            </div>
          )}

          {/* Stage View Mode Switcher */}
          <div className="hidden sm:flex items-center bg-[#100d0b] border border-[#e8ce9e]/12 rounded-lg p-0.5">
            {(
              [
                { id: 'split', label: 'Split', icon: Columns2 },
                { id: 'graph', label: 'Graph', icon: GitFork },
                { id: 'preview', label: 'Preview', icon: Eye },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = stageMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStageMode(id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#261f18] text-[#dfb563]'
                      : 'text-[#8d7e69] hover:text-[#f3ead8]'
                  }`}
                >
                  <Icon size={12} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {onPlaytestQuest && formData.id && (
            <button
              type="button"
              data-testid="quest-editor-playtest-btn"
              onClick={() => onPlaytestQuest(formData.id)}
              className="px-2.5 py-1.5 rounded-lg bg-[#18291e] hover:bg-[#213829] border border-[#59a976]/45 text-xs font-semibold text-[#8be0aa] flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play size={13} />
              <span>Playtest Quest</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCreateNew}
            className="px-2.5 py-1.5 rounded-lg bg-[#1d1814] hover:bg-[#261f19] border border-[#e8ce9e]/14 text-xs font-medium text-[#f3ead8] flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus size={13} />
            <span>New</span>
          </button>

          <button
            type="button"
            onClick={handleDuplicateQuest}
            title="Duplicate Quest"
            className="p-1.5 rounded-lg bg-[#1d1814] hover:bg-[#261f19] border border-[#e8ce9e]/14 text-[#a6967f] hover:text-[#f3ead8] transition-colors cursor-pointer"
          >
            <Copy size={14} />
          </button>

          <button
            type="button"
            data-testid="quest-save-btn"
            onClick={handleSaveQuest}
            className="px-3.5 py-1.5 rounded-lg bg-[#dfb563] hover:bg-[#ecc981] text-[#100d0b] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Save size={13} />
            <span>Save Quest</span>
          </button>
        </div>
      </div>

      {/* 3-Pane Split Atelier Workspace */}
      <div className="flex-1 flex flex-col xl:flex-row min-h-0 overflow-hidden">
        {/* Pane 1: Collapsible Quest Roster Drawer */}
        {rosterOpen && (
          <aside className="w-full xl:w-64 border-b xl:border-b-0 xl:border-r border-[#e8ce9e]/10 bg-[#14110e] flex flex-col shrink-0 max-h-48 xl:max-h-none">
            <div className="p-2.5 border-b border-[#e8ce9e]/8">
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7f715d]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Filter ${quests.length} quests...`}
                  className="w-full bg-[#100d0b] border border-[#e8ce9e]/12 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-[#f3ead8] placeholder-[#70624f] outline-none focus:border-[#dfb563]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredQuests.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-[#8d7e69]">
                  No quests match your filter.
                </div>
              ) : (
                filteredQuests.map((q) => {
                  const isSelected = q.id === formData.id;
                  const startLoc =
                    worldNodesMap[q.starterCard.locationId]?.name ||
                    q.starterCard.locationId ||
                    'Any Deck';
                  const confirmingDelete = pendingDeleteId === q.id;
                  return (
                    <div
                      key={q.id}
                      onClick={() => loadQuestIntoForm(q)}
                      className={`p-2 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#251e18] border-[#dfb563]/65 text-[#f3ead8]'
                          : 'bg-transparent border-transparent hover:bg-[#1b1612] text-[#c8b9a3]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <img
                          src={assetService.getAvatarUrl(q.starterCard.icon)}
                          alt={q.title}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-md object-cover bg-[#100d0b] border border-[#e8ce9e]/14 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#f3ead8] truncate">
                            {q.title}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-[#8d7e69] truncate">
                            {q.steps.length} ch. · {startLoc}
                          </div>
                        </div>
                      </div>

                      {confirmingDelete ? (
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleDeleteQuest(q.id)}
                            className="px-1.5 py-0.5 rounded bg-[#cf564e] text-white text-[10px] font-semibold cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="px-1.5 py-0.5 rounded bg-[#241d17] text-[#a6967f] text-[10px] cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteId(q.id);
                          }}
                          title="Delete quest"
                          className="p-1 rounded text-[#70624f] hover:text-[#cf564e] hover:bg-[#2a1716] shrink-0 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* Pane 2: Interactive Visual Stage (Chapter Graph + Live Playable Card Preview) */}
        <section className="flex-1 min-w-0 flex flex-col border-b xl:border-b-0 xl:border-r border-[#e8ce9e]/10 min-h-[340px] overflow-hidden">
          {stageMode === 'split' && (
            <>
              <div className="flex-[1.15] min-h-[210px] border-b border-[#e8ce9e]/10 overflow-hidden">
                <QuestChapterGraph
                  quest={formData}
                  worldNodes={worldNodesMap}
                  selectedNodeId={selectedNodeId}
                  onSelectStarter={handleSelectStarterNode}
                  onSelectStep={handleSelectStepNode}
                  onSelectComplete={handleSelectCompleteNode}
                  onAddStep={handleAddStep}
                />
              </div>
              <div className="flex-1 min-h-[240px] overflow-hidden">
                <QuestLiveCardPreview
                  quest={formData}
                  mode={previewMode}
                  step={activeStep}
                  stepIndex={selectedStepIdx}
                  selectedOptionIdx={clampedOptIdx}
                  worldNodes={worldNodesMap}
                  customBackgrounds={customBackgrounds}
                  onSelectOption={(optIdx) => {
                    setSelectedOptionIdx(optIdx);
                    setInspectorTab('chapter');
                  }}
                  onSimulateFollowOption={handleSimulateFollowOption}
                  onSimulateAcceptStarter={() => {
                    if (formData.steps.length > 0) handleSelectStepNode(0);
                  }}
                />
              </div>
            </>
          )}

          {stageMode === 'graph' && (
            <div className="flex-1 min-h-0 overflow-hidden">
              <QuestChapterGraph
                quest={formData}
                worldNodes={worldNodesMap}
                selectedNodeId={selectedNodeId}
                onSelectStarter={handleSelectStarterNode}
                onSelectStep={handleSelectStepNode}
                onSelectComplete={handleSelectCompleteNode}
                onAddStep={handleAddStep}
              />
            </div>
          )}

          {stageMode === 'preview' && (
            <div className="flex-1 min-h-0 overflow-hidden">
              <QuestLiveCardPreview
                quest={formData}
                mode={previewMode}
                step={activeStep}
                stepIndex={selectedStepIdx}
                selectedOptionIdx={clampedOptIdx}
                worldNodes={worldNodesMap}
                customBackgrounds={customBackgrounds}
                onSelectOption={(optIdx) => {
                  setSelectedOptionIdx(optIdx);
                  setInspectorTab('chapter');
                }}
                onSimulateFollowOption={handleSimulateFollowOption}
                onSimulateAcceptStarter={() => {
                  if (formData.steps.length > 0) handleSelectStepNode(0);
                }}
              />
            </div>
          )}
        </section>

        {/* Pane 3: Tabbed Contextual Inspector */}
        <section className="w-full xl:w-[460px] 2xl:w-[500px] bg-[#181411] flex flex-col shrink-0 min-h-0 overflow-hidden">
          {/* 4-Tab Bar */}
          <div className="px-3 pt-2.5 border-b border-[#e8ce9e]/10 bg-[#15120f] flex items-center gap-1 shrink-0 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'starter', label: 'Starter Card' },
                { id: 'chapter', label: `Chapter ${selectedStepIdx + 1}` },
                { id: 'impact', label: 'World Impact' },
              ] as { id: InspectorTab; label: string }[]
            ).map((tab) => {
              const active = inspectorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`quest-inspector-tab-${tab.id}`}
                  onClick={() => {
                    setInspectorTab(tab.id);
                    if (tab.id === 'starter') {
                      setPreviewMode('starter');
                      setSelectedNodeId(STARTER_NODE_ID);
                    } else if (tab.id === 'chapter' && formData.steps.length > 0) {
                      setPreviewMode('step');
                      setSelectedNodeId(getStepNodeId(selectedStepIdx));
                    } else if (tab.id === 'impact') {
                      setSelectedNodeId(COMPLETE_NODE_ID);
                    }
                  }}
                  className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#dfb563] text-[#dfb563]'
                      : 'border-transparent text-[#9d8e77] hover:text-[#f3ead8]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Inspector Scroll Body */}
          <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-5">
            {/* TAB 1: OVERVIEW & PREREQUISITES */}
            {inspectorTab === 'overview' && (
              <div className="space-y-5">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1.5">
                      Quest Title
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-2 text-sm font-serif font-semibold text-[#f3ead8] outline-none focus:border-[#dfb563]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1.5">
                      Storyline Summary
                    </label>
                    <textarea
                      rows={3}
                      value={formData.summary}
                      onChange={(e) => setFormData((prev) => ({ ...prev, summary: e.target.value }))}
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-2 text-xs text-[#f3ead8] leading-relaxed outline-none focus:border-[#dfb563]"
                    />
                  </div>
                </div>

                {/* Completion Rewards */}
                <div className="border-t border-[#e8ce9e]/10 pt-4 space-y-3">
                  <h3 className="text-xs font-semibold text-[#f3ead8]">Completion Rewards</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#a6967f] mb-1">
                        Gold Reward
                      </label>
                      <input
                        type="number"
                        value={formData.rewards.gold}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            rewards: { ...prev.rewards, gold: Number(e.target.value) || 0 },
                          }))
                        }
                        className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs font-mono text-[#dfb563] outline-none focus:border-[#dfb563]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#a6967f] mb-1">
                        XP Reward
                      </label>
                      <input
                        type="number"
                        value={formData.rewards.xp}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            rewards: { ...prev.rewards, xp: Number(e.target.value) || 0 },
                          }))
                        }
                        className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs font-mono text-[#59a976] outline-none focus:border-[#dfb563]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-[#a6967f]">Reward Items</label>
                      <select
                        value=""
                        onChange={(e) => {
                          const itemId = e.target.value;
                          if (!itemId) return;
                          setFormData((prev) => ({
                            ...prev,
                            rewards: {
                              ...prev.rewards,
                              itemIds: Array.from(new Set([...prev.rewards.itemIds, itemId])),
                            },
                          }));
                        }}
                        className="bg-[#120f0c] border border-[#e8ce9e]/14 rounded-md px-2 py-1 text-[11px] text-[#dfb563] outline-none"
                      >
                        <option value="">+ Add item...</option>
                        {itemsList.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <DelimitedTextInput
                      values={formData.rewards.itemIds}
                      onChange={(itemIds) =>
                        setFormData((prev) => ({
                          ...prev,
                          rewards: { ...prev.rewards, itemIds },
                        }))
                      }
                      delimiter=","
                      placeholder="potion_heal, iron_sword"
                      testId="quest-reward-items-input"
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs font-mono text-[#d9cbb4] outline-none focus:border-[#dfb563]"
                    />
                  </div>
                </div>

                {/* Starter Conditions */}
                <div className="border-t border-[#e8ce9e]/10 pt-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-[#f3ead8]">Unlock Prerequisites</h3>
                      <p className="text-[11px] text-[#8d7e69]">
                        Conditions required before the Starter Card enters its location deck.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCondition}
                      className="px-2.5 py-1 rounded-lg bg-[#221c17] hover:bg-[#2c241d] border border-[#e8ce9e]/14 text-xs font-medium text-[#dfb563] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Add Rule</span>
                    </button>
                  </div>

                  {formData.conditions.length === 0 ? (
                    <div className="text-xs text-[#8d7e69] py-2">
                      Always eligible — no unlock rules set.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {formData.conditions.map((cond, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-lg bg-[#120f0c] border border-[#e8ce9e]/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                        >
                          <select
                            value={cond.type}
                            onChange={(e) =>
                              handleUpdateCondition(idx, {
                                type: e.target.value as QuestConditionType,
                                value: e.target.value.startsWith('MIN_') ? 1 : '',
                              })
                            }
                            className="bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs text-[#dfb563] outline-none"
                          >
                            {CONDITION_TYPES.map((t) => (
                              <option key={t.value} value={t.value}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                          {renderConditionValueControl(cond, idx)}
                          <button
                            type="button"
                            onClick={() => handleRemoveCondition(idx)}
                            aria-label="Remove prerequisite"
                            className="p-1.5 rounded text-[#7f715d] hover:text-[#cf564e] self-end sm:self-center cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Technical ID Disclosure */}
                <DisclosureDrawer
                  title="Technical Identifier"
                  activeBadgeText={formData.id}
                >
                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1">
                      Quest ID
                    </label>
                    <input
                      type="text"
                      value={formData.id}
                      onChange={(e) => setFormData((prev) => ({ ...prev, id: e.target.value }))}
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs font-mono text-[#dfb563] outline-none focus:border-[#dfb563]"
                    />
                  </div>
                </DisclosureDrawer>
              </div>
            )}

            {/* TAB 2: STARTER CARD */}
            {inspectorTab === 'starter' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1.5">
                      Starter Card Title
                    </label>
                    <input
                      type="text"
                      value={formData.starterCard.title}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          starterCard: { ...prev.starterCard, title: e.target.value },
                        }))
                      }
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-2 text-xs font-semibold text-[#f3ead8] outline-none focus:border-[#dfb563]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1.5">
                      Quest Giver Name
                    </label>
                    <input
                      type="text"
                      value={formData.starterCard.npcName}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          starterCard: { ...prev.starterCard, npcName: e.target.value },
                        }))
                      }
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-2 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1.5">
                      Starter Location Deck
                    </label>
                    <select
                      value={formData.starterCard.locationId || 'ANY'}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          starterCard: { ...prev.starterCard, locationId: e.target.value },
                        }))
                      }
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-2 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                    >
                      <option value="ANY">Any Location Deck</option>
                      {worldNodesList.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1.5">
                      Linked Giver NPC
                    </label>
                    <select
                      value={formData.starterCard.targetAgentId || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          starterCard: {
                            ...prev.starterCard,
                            targetAgentId: e.target.value || undefined,
                          },
                        }))
                      }
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-2 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                    >
                      <option value="">Auto-match by Name</option>
                      {npcList.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.role || a.type})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <PortraitGalleryPicker
                  value={formData.starterCard.icon}
                  onChange={(icon) =>
                    setFormData((prev) => ({
                      ...prev,
                      starterCard: { ...prev.starterCard, icon },
                    }))
                  }
                  npcList={npcList}
                  label="Starter Card Portrait"
                />

                <div>
                  <label className="block text-xs font-medium text-[#a6967f] mb-1.5">
                    Starter Narrative Pitch
                  </label>
                  <textarea
                    rows={3}
                    value={formData.starterCard.description}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        starterCard: { ...prev.starterCard, description: e.target.value },
                      }))
                    }
                    className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-2 text-xs text-[#f3ead8] leading-relaxed outline-none focus:border-[#dfb563]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#59a976] mb-1">
                      Accept Label (Swipe →)
                    </label>
                    <input
                      type="text"
                      value={formData.starterCard.acceptLabel}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          starterCard: { ...prev.starterCard, acceptLabel: e.target.value },
                        }))
                      }
                      className="w-full bg-[#120f0c] border border-[#59a976]/35 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#f3ead8] outline-none focus:border-[#59a976]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#cf564e] mb-1">
                      Refuse Label (Swipe ←)
                    </label>
                    <input
                      type="text"
                      value={formData.starterCard.refuseLabel}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          starterCard: { ...prev.starterCard, refuseLabel: e.target.value },
                        }))
                      }
                      className="w-full bg-[#120f0c] border border-[#cf564e]/35 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#f3ead8] outline-none focus:border-[#cf564e]"
                    />
                  </div>
                </div>

                <DisclosureDrawer
                  title="On Accept: World & Narrative Effects"
                  summary="Optional"
                  activeBadgeText={
                    formData.starterCard.acceptEffects?.length
                      ? `${formData.starterCard.acceptEffects.length} active`
                      : undefined
                  }
                  defaultOpen={Boolean(formData.starterCard.acceptEffects?.length)}
                >
                  <EffectListEditor
                    effects={formData.starterCard.acceptEffects || []}
                    onChange={(nextEffects: ActionEffect[]) =>
                      setFormData((prev) => ({
                        ...prev,
                        starterCard: {
                          ...prev.starterCard,
                          acceptEffects: nextEffects.length > 0 ? nextEffects : undefined,
                        },
                      }))
                    }
                    agents={allAgentsMap}
                    worldNodes={worldNodesMap}
                    factions={factionsList}
                    items={itemsMap}
                    actionsMap={actionsMap}
                    narratives={narrativesList}
                    quests={quests}
                    customAudioAssets={customAudioAssets}
                    addButtonLabel="Add Accept Effect"
                    emptyText="Optional: modify NPCs, locations, music, or trigger a cutscene on accept."
                    testIdPrefix="quest-starter-accept-effects"
                  />
                </DisclosureDrawer>

                <DisclosureDrawer
                  title="On Refuse: World & Narrative Effects"
                  summary="Optional"
                  activeBadgeText={
                    formData.starterCard.refuseEffects?.length
                      ? `${formData.starterCard.refuseEffects.length} active`
                      : undefined
                  }
                  defaultOpen={Boolean(formData.starterCard.refuseEffects?.length)}
                >
                  <EffectListEditor
                    effects={formData.starterCard.refuseEffects || []}
                    onChange={(nextEffects: ActionEffect[]) =>
                      setFormData((prev) => ({
                        ...prev,
                        starterCard: {
                          ...prev.starterCard,
                          refuseEffects: nextEffects.length > 0 ? nextEffects : undefined,
                        },
                      }))
                    }
                    agents={allAgentsMap}
                    worldNodes={worldNodesMap}
                    factions={factionsList}
                    items={itemsMap}
                    actionsMap={actionsMap}
                    narratives={narrativesList}
                    quests={quests}
                    customAudioAssets={customAudioAssets}
                    addButtonLabel="Add Refuse Effect"
                    emptyText="Optional: shift reputation or trigger consequences if declined."
                    testIdPrefix="quest-starter-refuse-effects"
                  />
                </DisclosureDrawer>
              </div>
            )}

            {/* TAB 3: SELECTED CHAPTER & 4-DIRECTION SWIPE PAD */}
            {inspectorTab === 'chapter' && (
              <div className="space-y-5">
                {!activeStep ? (
                  <div className="py-10 text-center space-y-3">
                    <ScrollText size={24} className="mx-auto text-[#7f715d]" />
                    <p className="text-sm text-[#f3ead8]">No chapters yet</p>
                    <button
                      type="button"
                      onClick={handleAddStep}
                      className="px-3.5 py-2 rounded-lg bg-[#dfb563] text-[#100d0b] text-xs font-semibold cursor-pointer"
                    >
                      Create First Chapter
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Chapter Switcher & Order Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e8ce9e]/10">
                      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-[260px]">
                        {formData.steps.map((s, idx) => (
                          <button
                            key={s.id || idx}
                            type="button"
                            onClick={() => handleSelectStepNode(idx)}
                            className={`px-2 py-1 rounded-md text-xs font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              idx === selectedStepIdx
                                ? 'bg-[#2a2219] text-[#dfb563] font-semibold'
                                : 'text-[#8d7e69] hover:text-[#f3ead8] hover:bg-[#1e1915]'
                            }`}
                          >
                            Ch.{idx + 1}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveStep(selectedStepIdx, -1)}
                          disabled={selectedStepIdx === 0}
                          title="Move Chapter Earlier"
                          className="p-1.5 rounded-md bg-[#120f0c] border border-[#e8ce9e]/12 text-[#a6967f] hover:text-[#f3ead8] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveStep(selectedStepIdx, 1)}
                          disabled={selectedStepIdx === formData.steps.length - 1}
                          title="Move Chapter Later"
                          className="p-1.5 rounded-md bg-[#120f0c] border border-[#e8ce9e]/12 text-[#a6967f] hover:text-[#f3ead8] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateStep(selectedStepIdx)}
                          title="Duplicate Chapter"
                          className="p-1.5 rounded-md bg-[#120f0c] border border-[#e8ce9e]/12 text-[#a6967f] hover:text-[#f3ead8] cursor-pointer"
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(selectedStepIdx)}
                          title="Delete Chapter"
                          className="p-1.5 rounded-md bg-[#120f0c] border border-[#e8ce9e]/12 text-[#a6967f] hover:text-[#cf564e] cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>

                    {/* Core Narrative Fields */}
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-[#a6967f] mb-1">
                            Chapter Title
                          </label>
                          <input
                            type="text"
                            value={activeStep.title}
                            onChange={(e) =>
                              handleUpdateStep(selectedStepIdx, { title: e.target.value })
                            }
                            className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#f3ead8] outline-none focus:border-[#dfb563]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#a6967f] mb-1">
                            Type
                          </label>
                          <select
                            value={activeStep.interactionType}
                            onChange={(e) =>
                              handleUpdateStep(selectedStepIdx, {
                                interactionType: e.target.value as 'NPC' | 'LOCATION',
                              })
                            }
                            className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#dfb563] outline-none focus:border-[#dfb563]"
                          >
                            <option value="NPC">NPC</option>
                            <option value="LOCATION">Location</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#a6967f] mb-1">
                            Appears in Location Deck
                          </label>
                          <select
                            value={activeStep.locationId || ''}
                            onChange={(e) =>
                              handleUpdateStep(selectedStepIdx, {
                                locationId: e.target.value || undefined,
                              })
                            }
                            className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                          >
                            <option value="">
                              Inherit Starter (
                              {worldNodesMap[formData.starterCard.locationId]?.name || 'Any Deck'})
                            </option>
                            <option value="ANY">Any Location Deck</option>
                            {worldNodesList.map((n) => (
                              <option key={n.id} value={n.id}>
                                {n.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#a6967f] mb-1">
                            Speaker / Target Name
                          </label>
                          <input
                            type="text"
                            value={activeStep.targetName}
                            onChange={(e) =>
                              handleUpdateStep(selectedStepIdx, { targetName: e.target.value })
                            }
                            className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#dfb563] mb-1">
                          Player Objective
                        </label>
                        <input
                          type="text"
                          value={activeStep.objective}
                          onChange={(e) =>
                            handleUpdateStep(selectedStepIdx, { objective: e.target.value })
                          }
                          className="w-full bg-[#120f0c] border border-[#dfb563]/30 rounded-lg px-3 py-1.5 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#a6967f] mb-1">
                          Card Narrative Prose
                        </label>
                        <textarea
                          rows={3}
                          value={activeStep.description}
                          onChange={(e) =>
                            handleUpdateStep(selectedStepIdx, { description: e.target.value })
                          }
                          className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-2 text-xs text-[#f3ead8] leading-relaxed outline-none focus:border-[#dfb563]"
                        />
                      </div>
                    </div>

                    {/* Visual Artwork Disclosure */}
                    <DisclosureDrawer
                      title="Portrait, Backdrop & Linked NPC"
                      summary={activeStep.icon || 'elder.png'}
                    >
                      <PortraitGalleryPicker
                        value={activeStep.icon}
                        onChange={(icon) => handleUpdateStep(selectedStepIdx, { icon })}
                        npcList={npcList}
                      />

                      <BackdropVisualPicker
                        value={activeStep.backgroundImage || ''}
                        previewHintText={`${activeStep.title} ${activeStep.targetName} ${activeStep.description}`}
                        customBackgrounds={customBackgrounds}
                        onChange={(backgroundImage) =>
                          handleUpdateStep(selectedStepIdx, { backgroundImage })
                        }
                      />

                      <div>
                        <label className="block text-xs font-medium text-[#a6967f] mb-1">
                          Linked NPC (for TARGET effects)
                        </label>
                        <select
                          value={activeStep.targetAgentId || ''}
                          onChange={(e) =>
                            handleUpdateStep(selectedStepIdx, {
                              targetAgentId: e.target.value || undefined,
                            })
                          }
                          className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                        >
                          <option value="">Auto-match by Target Name</option>
                          {npcList.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.role || a.type})
                            </option>
                          ))}
                        </select>
                      </div>
                    </DisclosureDrawer>

                    {/* 4-Direction Swipe Pad */}
                    <div className="border-t border-[#e8ce9e]/10 pt-4 space-y-4">
                      <QuestSwipePad
                        quest={formData}
                        stepIndex={selectedStepIdx}
                        options={activeStep.options}
                        selectedOptionIdx={clampedOptIdx}
                        onSelectOption={setSelectedOptionIdx}
                        onAddOption={() => handleAddStepOption(selectedStepIdx)}
                      />

                      {/* Focused Single-Choice Inspector */}
                      {activeOption && (
                        <div className="p-3.5 rounded-xl bg-[#13100d] border border-[#e8ce9e]/12 space-y-3.5">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e8ce9e]/8">
                            <span className="text-xs font-semibold text-[#dfb563]">
                              {DIRECTION_LABELS[clampedOptIdx] || `Choice ${clampedOptIdx + 1}`}
                            </span>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={clampedOptIdx === 0}
                                onClick={() =>
                                  handleSwapStepOption(selectedStepIdx, clampedOptIdx, -1)
                                }
                                title="Move to earlier swipe slot"
                                className="px-1.5 py-0.5 rounded bg-[#1b1612] text-[11px] text-[#a6967f] hover:text-[#f3ead8] disabled:opacity-30 cursor-pointer"
                              >
                                Prev Slot
                              </button>
                              <button
                                type="button"
                                disabled={clampedOptIdx === activeStep.options.length - 1}
                                onClick={() =>
                                  handleSwapStepOption(selectedStepIdx, clampedOptIdx, 1)
                                }
                                title="Move to next swipe slot"
                                className="px-1.5 py-0.5 rounded bg-[#1b1612] text-[11px] text-[#a6967f] hover:text-[#f3ead8] disabled:opacity-30 cursor-pointer"
                              >
                                Next Slot
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveStepOption(selectedStepIdx, clampedOptIdx)
                                }
                                title="Remove Choice"
                                className="p-1 rounded text-[#7f715d] hover:text-[#cf564e] cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>

                          {/* Choice Label & Destination */}
                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-medium text-[#a6967f] mb-1">
                                Choice Label
                              </label>
                              <input
                                type="text"
                                value={activeOption.label}
                                onChange={(e) =>
                                  handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                    label: e.target.value,
                                  })
                                }
                                className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs font-medium text-[#f3ead8] outline-none focus:border-[#dfb563]"
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div className="sm:col-span-2">
                                <label className="block text-xs font-medium text-[#a6967f] mb-1">
                                  Leads To
                                </label>
                                <select
                                  value={String(activeOption.nextStepIndex ?? 'NEXT')}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    const parsed =
                                      val === 'NEXT' || val === 'COMPLETE' ? val : Number(val);
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      nextStepIndex: parsed,
                                      nextStepId: undefined,
                                    });
                                  }}
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#dfb563] outline-none focus:border-[#dfb563]"
                                >
                                  <option value="NEXT">Next Chapter in Order</option>
                                  <option value="COMPLETE">Complete Quest</option>
                                  {formData.steps.map((s, idx) => (
                                    <option key={s.id || idx} value={idx}>
                                      Jump to Ch. {idx + 1}: {s.title}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="grid grid-cols-2 gap-1.5">
                                <div>
                                  <label className="block text-[11px] text-[#8d7e69] mb-1">
                                    Gold
                                  </label>
                                  <input
                                    type="number"
                                    value={activeOption.goldDelta || 0}
                                    onChange={(e) =>
                                      handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                        goldDelta: Number(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs font-mono text-[#dfb563] outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8d7e69] mb-1">
                                    XP
                                  </label>
                                  <input
                                    type="number"
                                    value={activeOption.xpDelta || 0}
                                    onChange={(e) =>
                                      handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                        xpDelta: Number(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs font-mono text-[#59a976] outline-none"
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] text-[#8d7e69] mb-1">
                                  Swipe Direction Slot
                                </label>
                                <select
                                  data-testid={`quest-step-${selectedStepIdx}-opt-${clampedOptIdx}-slot`}
                                  value={activeOption.slot || ''}
                                  onChange={(e) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      slot: (e.target.value || undefined) as
                                        | 'RIGHT'
                                        | 'LEFT'
                                        | 'DOWN'
                                        | 'UP'
                                        | undefined,
                                    })
                                  }
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs text-[#f3ead8] outline-none"
                                >
                                  <option value="">Auto ({DIRECTION_LABELS[clampedOptIdx] || 'Order'})</option>
                                  <option value="RIGHT">Swipe Right →</option>
                                  <option value="LEFT">Swipe Left ←</option>
                                  <option value="DOWN">Swipe Down ↓</option>
                                  <option value="UP">Swipe Up ↑</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#8d7e69] mb-1">
                                  Gold Cost (Req)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  value={activeOption.reqGold || 0}
                                  onChange={(e) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      reqGold: Math.max(0, Number(e.target.value) || 0) || undefined,
                                    })
                                  }
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs font-mono text-[#dfb563] outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#8d7e69] mb-1">
                                  Required Item
                                </label>
                                <select
                                  value={activeOption.reqItemId || ''}
                                  onChange={(e) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      reqItemId: e.target.value || undefined,
                                    })
                                  }
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs text-[#f3ead8] outline-none"
                                >
                                  <option value="">None</option>
                                  {(Object.values(itemsMap) as ItemDefinition[]).map((it) => (
                                    <option key={it.id} value={it.id}>
                                      {it.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-[#a6967f] mb-1">
                                Outcome Log {activeOption.isCheck ? '(On Check Pass)' : ''}
                              </label>
                              <input
                                type="text"
                                value={activeOption.resultLog || ''}
                                onChange={(e) =>
                                  handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                    resultLog: e.target.value,
                                  })
                                }
                                placeholder="What happens when the player makes this choice..."
                                className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                              />
                            </div>
                          </div>

                          {/* Progressive Disclosure 1: D20 Skill Check */}
                          <DisclosureDrawer
                            title="D20 Skill Check"
                            summary="Off"
                            activeBadgeText={
                              activeOption.isCheck
                                ? `${(activeOption.checkAttribute || 'wis').toUpperCase()} DC ${activeOption.difficultyClass || 10}`
                                : undefined
                            }
                            defaultOpen={Boolean(activeOption.isCheck)}
                          >
                            <label className="flex items-center gap-2 text-xs text-[#f3ead8] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(activeOption.isCheck)}
                                onChange={(e) =>
                                  handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                    isCheck: e.target.checked,
                                    checkAttribute: activeOption.checkAttribute || 'wis',
                                    difficultyClass: activeOption.difficultyClass || 11,
                                  })
                                }
                              />
                              <Dices size={13} className="text-[#6c9be8]" />
                              <span>Require D20 attribute roll</span>
                            </label>

                            {activeOption.isCheck && (
                              <div className="space-y-3">
                                <div className="grid grid-cols-3 gap-2">
                                  <div>
                                    <label className="block text-[11px] text-[#8d7e69] mb-1">
                                      Attribute
                                    </label>
                                    <select
                                      value={activeOption.checkAttribute || 'wis'}
                                      onChange={(e) =>
                                        handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                          checkAttribute: e.target.value as Attribute,
                                        })
                                      }
                                      className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs uppercase text-[#6c9be8]"
                                    >
                                      {ATTRIBUTE_LIST.map((attr) => (
                                        <option key={attr} value={attr}>
                                          {attr.toUpperCase()}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-[#8d7e69] mb-1">
                                      DC
                                    </label>
                                    <input
                                      type="number"
                                      value={activeOption.difficultyClass || 10}
                                      onChange={(e) =>
                                        handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                          difficultyClass: Number(e.target.value) || 10,
                                        })
                                      }
                                      className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs font-mono text-[#f3ead8]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-[#8d7e69] mb-1">
                                      Fail HP Loss
                                    </label>
                                    <input
                                      type="number"
                                      value={activeOption.failureHpLoss || 0}
                                      onChange={(e) =>
                                        handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                          failureHpLoss: Number(e.target.value) || 0,
                                        })
                                      }
                                      className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs font-mono text-[#cf564e]"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-[11px] text-[#8d7e69] mb-1">
                                    On Check Failure
                                  </label>
                                  <select
                                    value={String(activeOption.failureNextStepIndex ?? 'SAME')}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      const parsed =
                                        val === 'SAME' || val === 'NEXT' || val === 'COMPLETE'
                                          ? val
                                          : Number(val);
                                      handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                        failureNextStepIndex: parsed,
                                        failureNextStepId: undefined,
                                      });
                                    }}
                                    className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#e58b84]"
                                  >
                                    <option value="SAME">Stay on Same Chapter</option>
                                    <option value="NEXT">Advance to Next Chapter</option>
                                    <option value="COMPLETE">Complete Quest Anyway</option>
                                    {formData.steps.map((s, idx) => (
                                      <option key={s.id || idx} value={idx}>
                                        Jump to Ch. {idx + 1}: {s.title}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[11px] text-[#8d7e69] mb-1">
                                    Failure Log
                                  </label>
                                  <input
                                    type="text"
                                    value={activeOption.failureLog || ''}
                                    onChange={(e) =>
                                      handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                        failureLog: e.target.value,
                                      })
                                    }
                                    placeholder="Narrative outcome when the roll fails..."
                                    className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8]"
                                  />
                                </div>

                                <EffectListEditor
                                  effects={activeOption.failureEffects || []}
                                  onChange={(nextEffects: ActionEffect[]) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      failureEffects:
                                        nextEffects.length > 0 ? nextEffects : undefined,
                                    })
                                  }
                                  agents={allAgentsMap}
                                  worldNodes={worldNodesMap}
                                  factions={factionsList}
                                  items={itemsMap}
                                  actionsMap={actionsMap}
                                  narratives={narrativesList}
                                  quests={quests}
                                  customAudioAssets={customAudioAssets}
                                  addButtonLabel="Add Failure Effect"
                                  testIdPrefix={`quest-step-${selectedStepIdx}-opt-${clampedOptIdx}-failure-effects`}
                                />
                              </div>
                            )}
                          </DisclosureDrawer>

                          {/* Progressive Disclosure 2: Combat Encounter */}
                          <DisclosureDrawer
                            title="Combat Encounter"
                            summary="None"
                            activeBadgeText={
                              activeOption.combatEnemyId
                                ? allAgentsMap[activeOption.combatEnemyId]?.name ||
                                  activeOption.combatEnemyId
                                : undefined
                            }
                            defaultOpen={Boolean(activeOption.combatEnemyId)}
                          >
                            <div className="space-y-3">
                              <div>
                                <label className="block text-[11px] text-[#8d7e69] mb-1 flex items-center gap-1">
                                  <Swords size={11} className="text-[#cf564e]" />
                                  <span>Enemy Opponent</span>
                                </label>
                                <select
                                  data-testid={`quest-step-${selectedStepIdx}-opt-${clampedOptIdx}-combat`}
                                  value={activeOption.combatEnemyId || ''}
                                  onChange={(e) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      combatEnemyId: e.target.value || undefined,
                                    })
                                  }
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8]"
                                >
                                  <option value="">None (Narrative Only)</option>
                                  {monsterList.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.name} ({m.id})
                                    </option>
                                  ))}
                                  {npcList
                                    .filter((a) => a.type !== 'MONSTER')
                                    .map((npc) => (
                                      <option key={npc.id} value={npc.id}>
                                        NPC: {npc.name}
                                      </option>
                                    ))}
                                </select>
                              </div>

                              {activeOption.isCheck && activeOption.combatEnemyId && (
                                <div>
                                  <label className="block text-[11px] text-[#8d7e69] mb-1">
                                    Trigger Combat On
                                  </label>
                                  <select
                                    value={activeOption.combatTriggerOn || 'ALWAYS'}
                                    onChange={(e) =>
                                      handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                        combatTriggerOn: e.target.value as
                                          | 'ALWAYS'
                                          | 'SUCCESS'
                                          | 'FAILURE',
                                      })
                                    }
                                    className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8]"
                                  >
                                    <option value="ALWAYS">Always (Pass or Fail)</option>
                                    <option value="FAILURE">Only on Check Failure</option>
                                    <option value="SUCCESS">Only on Check Success</option>
                                  </select>
                                </div>
                              )}

                              {activeOption.combatEnemyId && (
                                <CombatOutcomesSection
                                  outcome={{
                                    trigger: 'COMBAT',
                                    combatVictoryOutcome: activeOption.combatVictoryOutcome,
                                    combatDefeatOutcome: activeOption.combatDefeatOutcome,
                                    combatFleeOutcome: activeOption.combatFleeOutcome,
                                  }}
                                  onChange={(nextOutcome: ActionOutcome) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      combatVictoryOutcome: nextOutcome.combatVictoryOutcome,
                                      combatDefeatOutcome: nextOutcome.combatDefeatOutcome,
                                      combatFleeOutcome: nextOutcome.combatFleeOutcome,
                                    })
                                  }
                                  testIdPrefix={`quest-step-${selectedStepIdx}-opt-${clampedOptIdx}-combat-outcomes`}
                                  renderEffectList={(branchEffects, onBranchChange, branchTestId) => (
                                    <EffectListEditor
                                      effects={branchEffects}
                                      onChange={onBranchChange}
                                      agents={allAgentsMap}
                                      worldNodes={worldNodesMap}
                                      factions={factionsList}
                                      items={itemsMap}
                                      actionsMap={actionsMap}
                                      narratives={narrativesList}
                                      quests={quests}
                                      customAudioAssets={customAudioAssets}
                                      testIdPrefix={branchTestId}
                                    />
                                  )}
                                />
                              )}
                            </div>
                          </DisclosureDrawer>

                          {/* Progressive Disclosure 2B: Module Trigger, Trade, Alchemy, Lore & Cutscene */}
                          <DisclosureDrawer
                            title="Module Trigger & Cutscene"
                            summary="None"
                            activeBadgeText={
                              activeOption.trigger || (activeOption.cutsceneId ? 'CUTSCENE' : undefined)
                            }
                            defaultOpen={Boolean(activeOption.trigger || activeOption.cutsceneId)}
                          >
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[11px] text-[#8d7e69] mb-1">
                                    Launch RPG Module
                                  </label>
                                  <select
                                    data-testid={`quest-step-${selectedStepIdx}-opt-${clampedOptIdx}-trigger`}
                                    value={activeOption.trigger || ''}
                                    onChange={(e) =>
                                      handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                        trigger: (e.target.value || undefined) as any,
                                      })
                                    }
                                    className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#6c9be8]"
                                  >
                                    <option value="">None (Standard Chapter Flow)</option>
                                    {SYSTEM_TRIGGER_CATALOG.map((item) => (
                                      <option key={item.value} value={item.value}>
                                        {item.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8d7e69] mb-1">
                                    Fire Trigger On
                                  </label>
                                  <select
                                    value={activeOption.triggerOn || 'SUCCESS'}
                                    onChange={(e) =>
                                      handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                        triggerOn: e.target.value as 'ALWAYS' | 'SUCCESS' | 'FAILURE',
                                      })
                                    }
                                    className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8]"
                                  >
                                    <option value="SUCCESS">On Success (Default)</option>
                                    <option value="ALWAYS">Always (Pass or Fail)</option>
                                    <option value="FAILURE">Only on Check Failure</option>
                                  </select>
                                </div>
                              </div>

                              <div>
                                <label className="block text-[11px] text-[#8d7e69] mb-1">
                                  Cutscene Scene (Optional)
                                </label>
                                <select
                                  value={activeOption.cutsceneId || ''}
                                  onChange={(e) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      cutsceneId: e.target.value || undefined,
                                    })
                                  }
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#d6b3ff]"
                                >
                                  <option value="">None</option>
                                  {narrativesList.map((scene) => (
                                    <option key={scene.id} value={scene.id}>
                                      {scene.title}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {activeOption.trigger === 'TRADE' && (
                                <div>
                                  <label className="block text-[11px] text-[#8d7e69] mb-1">
                                    Merchant / Trade Partner
                                  </label>
                                  <select
                                    value={activeOption.tradePartnerId || ''}
                                    onChange={(e) =>
                                      handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                        tradePartnerId: e.target.value || undefined,
                                      })
                                    }
                                    className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#dfb563]"
                                  >
                                    <option value="">Use Step Target NPC / Default Merchant</option>
                                    {npcList.map((npc) => (
                                      <option key={npc.id} value={npc.id}>
                                        {npc.name} ({npc.role || npc.id})
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}

                              {activeOption.trigger === 'LORE' && (
                                <div className="space-y-2 p-2.5 rounded-lg bg-[#18130e] border border-[#dfb563]/25">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                      <label className="block text-[11px] text-[#8d7e69] mb-1">
                                        Lore Item (Optional)
                                      </label>
                                      <select
                                        value={activeOption.loreItemId || ''}
                                        onChange={(e) =>
                                          handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                            loreItemId: e.target.value || undefined,
                                          })
                                        }
                                        className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs text-[#f3ead8]"
                                      >
                                        <option value="">Custom Inline Scroll</option>
                                        {(Object.values(itemsMap) as ItemDefinition[]).map((it) => (
                                          <option key={it.id} value={it.id}>
                                            {it.name}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] text-[#8d7e69] mb-1">
                                        Scroll / Tome Title
                                      </label>
                                      <input
                                        type="text"
                                        value={activeOption.loreTitle || ''}
                                        onChange={(e) =>
                                          handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                            loreTitle: e.target.value || undefined,
                                          })
                                        }
                                        placeholder="e.g. Sealed Dispatch"
                                        className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2 py-1.5 text-xs text-[#f3ead8]"
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-[#8d7e69] mb-1">
                                      Inline Lore Passage
                                    </label>
                                    <textarea
                                      rows={2}
                                      value={activeOption.loreText || ''}
                                      onChange={(e) =>
                                        handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                          loreText: e.target.value || undefined,
                                        })
                                      }
                                      placeholder="Inscription or letter shown in the Lore Reader..."
                                      className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8]"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </DisclosureDrawer>

                          {/* Progressive Disclosure 3: Universal World & Narrative Effects */}
                          <DisclosureDrawer
                            title="World & Narrative Effects"
                            summary="0 active"
                            activeBadgeText={
                              activeOption.effects?.length
                                ? `${activeOption.effects.length} active`
                                : undefined
                            }
                            defaultOpen={Boolean(activeOption.effects?.length)}
                          >
                            <EffectListEditor
                              effects={activeOption.effects || []}
                              onChange={(nextEffects: ActionEffect[]) =>
                                handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                  effects: nextEffects.length > 0 ? nextEffects : undefined,
                                })
                              }
                              agents={allAgentsMap}
                              worldNodes={worldNodesMap}
                              factions={factionsList}
                              items={itemsMap}
                              actionsMap={actionsMap}
                              narratives={narrativesList}
                              quests={quests}
                              customAudioAssets={customAudioAssets}
                              testIdPrefix={`quest-step-${selectedStepIdx}-opt-${clampedOptIdx}-effects`}
                            />
                          </DisclosureDrawer>

                          {/* Progressive Disclosure 4: Branch Tags & Quest Flags */}
                          <DisclosureDrawer
                            title="Branch Labels & Quest Flags"
                            summary="Optional"
                            activeBadgeText={
                              activeOption.branchTag ||
                              activeOption.endingTitle ||
                              activeOption.setsQuestFlags?.length ||
                              activeOption.reqQuestFlags?.length
                                ? 'Configured'
                                : undefined
                            }
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className="block text-[11px] text-[#8d7e69] mb-1">
                                  Branch Label
                                </label>
                                <input
                                  type="text"
                                  value={activeOption.branchTag || ''}
                                  onChange={(e) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      branchTag: e.target.value || undefined,
                                    })
                                  }
                                  placeholder="e.g. Stealth Route"
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#8d7e69] mb-1">
                                  Ending Headline (if Complete)
                                </label>
                                <input
                                  type="text"
                                  value={activeOption.endingTitle || ''}
                                  onChange={(e) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      endingTitle: e.target.value || undefined,
                                    })
                                  }
                                  placeholder="e.g. Broker Exposed"
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs text-[#f3ead8]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#8d7e69] mb-1">
                                  Requires Quest Flags
                                </label>
                                <DelimitedTextInput
                                  values={activeOption.reqQuestFlags}
                                  onChange={(reqQuestFlags) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      reqQuestFlags:
                                        reqQuestFlags.length > 0 ? reqQuestFlags : undefined,
                                    })
                                  }
                                  delimiter=","
                                  placeholder="found_ledger"
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#d9cbb4]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#8d7e69] mb-1">
                                  Sets Quest Flags
                                </label>
                                <DelimitedTextInput
                                  values={activeOption.setsQuestFlags}
                                  onChange={(setsQuestFlags) =>
                                    handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                      setsQuestFlags:
                                        setsQuestFlags.length > 0 ? setsQuestFlags : undefined,
                                    })
                                  }
                                  delimiter=","
                                  placeholder="knows_culprit"
                                  className="w-full bg-[#191512] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#d9cbb4]"
                                />
                              </div>
                            </div>
                          </DisclosureDrawer>

                          {/* Progressive Disclosure 5: Choice-Specific World Mutations & Cataclysms */}
                          <DisclosureDrawer
                            title="Choice World Mutations & Tragedies"
                            summary="Optional"
                            activeBadgeText={
                              activeOption.worldChanges?.length
                                ? `${activeOption.worldChanges.length} active`
                                : undefined
                            }
                            defaultOpen={Boolean(activeOption.worldChanges?.length)}
                          >
                            {renderWorldChangesEditor(
                              activeOption.worldChanges || [],
                              (nextChanges) =>
                                handleUpdateStepOption(selectedStepIdx, clampedOptIdx, {
                                  worldChanges: nextChanges.length > 0 ? nextChanges : undefined,
                                }),
                              `quest-step-${selectedStepIdx}-opt-${clampedOptIdx}-world-changes`
                            )}
                          </DisclosureDrawer>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 4: WORLD IMPACT & CHRONICLE */}
            {inspectorTab === 'impact' && (
              <div className="space-y-5">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1">
                      Realm Chronicle Headline
                    </label>
                    <input
                      type="text"
                      value={formData.worldImpact?.chronicleTitle || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          worldImpact: {
                            ...(prev.worldImpact || {}),
                            chronicleTitle: e.target.value,
                          },
                        }))
                      }
                      placeholder={`Quest Resolved: ${formData.title}`}
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1">
                      Chronicle Summary
                    </label>
                    <textarea
                      rows={2}
                      value={formData.worldImpact?.chronicleSummary || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          worldImpact: {
                            ...(prev.worldImpact || {}),
                            chronicleSummary: e.target.value,
                          },
                        }))
                      }
                      placeholder="Lasting historical consequence recorded in the Realm Chronicle..."
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-2 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#a6967f] mb-1">
                      Story Flags Granted (comma-separated)
                    </label>
                    <DelimitedTextInput
                      values={formData.worldImpact?.storyFlagsGranted}
                      onChange={(storyFlagsGranted) =>
                        setFormData((prev) => ({
                          ...prev,
                          worldImpact: {
                            ...(prev.worldImpact || {}),
                            storyFlagsGranted,
                          },
                        }))
                      }
                      delimiter=","
                      placeholder="homesteads_secured, broker_exposed"
                      testId="quest-story-flags-input"
                      className="w-full bg-[#120f0c] border border-[#e8ce9e]/14 rounded-lg px-3 py-1.5 text-xs font-mono text-[#59a976] outline-none focus:border-[#dfb563]"
                    />
                  </div>
                </div>

                {/* Faction Standing Shifts */}
                <div className="border-t border-[#e8ce9e]/10 pt-4 space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#f3ead8]">
                    Faction Standing Shifts on Completion
                  </h3>
                  <div className="divide-y divide-[#e8ce9e]/8 rounded-xl border border-[#e8ce9e]/10 bg-[#120f0c] overflow-hidden">
                    {factionsList.map((faction) => {
                      const val = formData.worldImpact?.factionDeltas?.[faction.id] ?? 0;
                      const updateFactionVal = (nextVal: number) => {
                        setFormData((prev) => {
                          const nextDeltas = { ...(prev.worldImpact?.factionDeltas || {}) };
                          if (nextVal === 0) delete nextDeltas[faction.id];
                          else nextDeltas[faction.id] = nextVal;
                          return {
                            ...prev,
                            worldImpact: {
                              ...(prev.worldImpact || {}),
                              factionDeltas: nextDeltas,
                            },
                          };
                        });
                      };
                      return (
                        <div
                          key={faction.id}
                          className="px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs text-[#d9cbb4] truncate">{faction.name}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateFactionVal(val - 5)}
                              className="px-1.5 py-0.5 rounded bg-[#1b1612] hover:bg-[#261f19] text-[11px] font-mono text-[#a6967f] cursor-pointer"
                            >
                              -5
                            </button>
                            <input
                              type="number"
                              value={val}
                              onChange={(e) => updateFactionVal(Number(e.target.value) || 0)}
                              className={`w-14 bg-[#191512] border border-[#e8ce9e]/14 rounded px-1.5 py-0.5 text-xs font-mono text-right tabular-nums ${
                                val > 0
                                  ? 'text-[#59a976]'
                                  : val < 0
                                    ? 'text-[#cf564e]'
                                    : 'text-[#8d7e69]'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => updateFactionVal(val + 5)}
                              className="px-1.5 py-0.5 rounded bg-[#1b1612] hover:bg-[#261f19] text-[11px] font-mono text-[#a6967f] cursor-pointer"
                            >
                              +5
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* World Mutations & Permanent Consequences */}
                <div className="border-t border-[#e8ce9e]/10 pt-4 space-y-2.5">
                  <div>
                    <h3 className="text-xs font-semibold text-[#f3ead8]">
                      World Consequences (Stability, Ruins, Permadeath, Shatter Faction)
                    </h3>
                    <p className="text-[11px] text-[#8d7e69] mt-0.5">
                      Trigger lasting world changes—including razing locations to scorched ruins, permanently killing NPCs, or shattering factions.
                    </p>
                  </div>

                  {renderWorldChangesEditor(
                    formData.worldImpact?.worldChanges || [],
                    (nextChanges) =>
                      setFormData((prev) => ({
                        ...prev,
                        worldImpact: {
                          ...(prev.worldImpact || {}),
                          worldChanges: nextChanges,
                        },
                      })),
                    'quest-world-impact-changes'
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
