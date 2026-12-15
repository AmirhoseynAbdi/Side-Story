import React, { useEffect, useMemo, useState } from 'react';
import {
  Dices,
  FlaskConical,
  Play,
  RotateCcw,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  User,
  X,
} from 'lucide-react';
import {
  ActiveQuestProgress,
  Agent,
  EventOption,
  GameEvent,
  QuestDefinition,
  QuestStepOption,
  VariableValue,
  WorldNode,
} from '../../types';
import { modService } from '../../services/modService';
import { eventService } from '../../services/eventService';
import { actionService } from '../../services/actionService';
import {
  buildQuestStepCardAgentAndEvent,
  resolveCurrentQuestStep,
  resolveNextQuestStep,
} from '../../services/questService';
import { applyUniversalEffects, normalizeAgentVariables } from '../../services/variableEngine';
import { resolveModuleTrigger } from '../../services/moduleTriggerService';
import { statService } from '../../services/statService';
import { INITIAL_PLAYER } from '../../static/agentData';
import { CardTransition } from '../CardTransition';

export interface EditorPlaytestModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'CARD' | 'QUEST';
  initialAgentId?: string | null;
  initialQuestId?: string | null;
}

type SandboxHeroPreset = 'ADVENTURER' | 'MERCHANT' | 'BATTLEMAGE';
type DiceOverrideMode = 'RANDOM' | 'NAT20' | 'NAT1';

interface PlaytestLogEntry {
  id: string;
  label: string;
  rollSummary?: string;
  outcomeText: string;
  moduleTriggered?: string;
  diffs: string[];
  success: boolean;
}

const buildSandboxHero = (preset: SandboxHeroPreset, locationId: string): Agent => {
  const base: Agent = JSON.parse(JSON.stringify(INITIAL_PLAYER));
  base.locationId = locationId;
  base.skillPoints = 2;
  base.skillTreeRanks = {};

  if (preset === 'MERCHANT') {
    base.name = 'Sandbox Merchant';
    base.gold = 500;
    base.level = 3;
    base.stats.level = 3;
    base.stats.class = 'Guild Envoy';
    base.stats.cha = 16;
    base.stats.wis = 14;
    base.inventory = [
      { itemId: 'potion_heal_minor', quantity: 3 },
      { itemId: 'red_herb', quantity: 3 },
      { itemId: 'spring_water', quantity: 3 },
    ];
  } else if (preset === 'BATTLEMAGE') {
    base.name = 'Sandbox Battlemage';
    base.gold = 250;
    base.level = 6;
    base.stats.level = 6;
    base.stats.class = 'Arcane Knight';
    base.stats.str = 16;
    base.stats.int = 18;
    base.stats.wis = 15;
    base.stats.con = 15;
    base.skillPoints = 5;
    base.stats.unspentStatPoints = 3;
    base.inventory = [{ itemId: 'potion_heal', quantity: 2 }];
  } else {
    base.name = 'Sandbox Hero';
    base.gold = 100;
    base.level = 1;
    base.stats.level = 1;
  }

  return statService.recalculateDerivedStats(
    base,
    modService.getMergedItems(),
    modService.getMergedSkillTree()
  );
};

const computeHeroDiffs = (before: Agent, after: Agent, extraNotes: string[] = []): string[] => {
  const diffs: string[] = [];
  if (after.gold !== before.gold) {
    const d = after.gold - before.gold;
    diffs.push(`Gold: ${before.gold} → ${after.gold} (${d >= 0 ? `+${d}` : d})`);
  }
  if (after.stats.hp !== before.stats.hp || after.stats.maxHp !== before.stats.maxHp) {
    diffs.push(`HP: ${before.stats.hp}/${before.stats.maxHp} → ${after.stats.hp}/${after.stats.maxHp}`);
  }
  if (after.stats.mana !== before.stats.mana || after.stats.maxMana !== before.stats.maxMana) {
    diffs.push(`Mana: ${before.stats.mana}/${before.stats.maxMana} → ${after.stats.mana}/${after.stats.maxMana}`);
  }
  if (after.stats.xp !== before.stats.xp) {
    diffs.push(`XP: ${before.stats.xp} → ${after.stats.xp}`);
  }
  if (after.level !== before.level) {
    diffs.push(`Level: ${before.level} → ${after.level}`);
  }
  if (after.stats.class !== before.stats.class) {
    diffs.push(`Class: ${before.stats.class} → ${after.stats.class}`);
  }
  if ((after.skillPoints || 0) !== (before.skillPoints || 0)) {
    diffs.push(`Skill Points: ${before.skillPoints || 0} → ${after.skillPoints || 0}`);
  }
  if ((after.stats.unspentStatPoints || 0) !== (before.stats.unspentStatPoints || 0)) {
    diffs.push(
      `Stat Points: ${before.stats.unspentStatPoints || 0} → ${after.stats.unspentStatPoints || 0}`
    );
  }
  if (JSON.stringify(after.equipment) !== JSON.stringify(before.equipment)) {
    diffs.push(`Equipment updated`);
  }
  if (JSON.stringify(after.skillTreeRanks || {}) !== JSON.stringify(before.skillTreeRanks || {})) {
    diffs.push(`Skill Tree Ranks updated`);
  }
  if (after.knownSpells.length !== before.knownSpells.length) {
    diffs.push(`Known Spells: ${before.knownSpells.length} → ${after.knownSpells.length}`);
  }
  if (after.knownAbilities.length !== before.knownAbilities.length) {
    diffs.push(`Known Skills: ${before.knownAbilities.length} → ${after.knownAbilities.length}`);
  }
  if (JSON.stringify(after.inventory) !== JSON.stringify(before.inventory)) {
    diffs.push(`Inventory items changed`);
  }
  extraNotes.forEach((n) => {
    if (n && !diffs.includes(n)) diffs.push(n);
  });
  return diffs;
};

export const EditorPlaytestModal: React.FC<EditorPlaytestModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'CARD',
  initialAgentId = null,
  initialQuestId = null,
}) => {
  const [mode, setMode] = useState<'CARD' | 'QUEST'>(initialMode);
  const [heroPreset, setHeroPreset] = useState<SandboxHeroPreset>('ADVENTURER');
  const [diceMode, setDiceMode] = useState<DiceOverrideMode>('RANDOM');

  const [worldNodes, setWorldNodes] = useState<Record<string, WorldNode>>({});
  const [agentsMap, setAgentsMap] = useState<Record<string, Agent>>({});
  const [questsList, setQuestsList] = useState<QuestDefinition[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const [selectedQuestId, setSelectedQuestId] = useState<string>('');

  const [sandboxPlayer, setSandboxPlayer] = useState<Agent | null>(null);
  const [sandboxStoryFlags, setSandboxStoryFlags] = useState<string[]>([]);
  const [sandboxWorldVars, setSandboxWorldVars] = useState<Record<string, VariableValue>>({});
  const [sandboxFactionStandings, setSandboxFactionStandings] = useState<Record<string, number>>({});
  const [questProgress, setQuestProgress] = useState<ActiveQuestProgress | null>(null);
  const [logs, setLogs] = useState<PlaytestLogEntry[]>([]);

  const initSandbox = (
    nextMode: 'CARD' | 'QUEST' = mode,
    nextPreset: SandboxHeroPreset = heroPreset,
    preferredAgentId?: string | null,
    preferredQuestId?: string | null
  ) => {
    const mods = modService.loadMods();
    const nodes = modService.getMergedWorldNodes(mods);
    const mergedAgents = modService.getAllAgentsAndMobs(mods);
    const hydratedAgents: Record<string, Agent> = {};
    Object.entries(mergedAgents).forEach(([id, a]) => {
      hydratedAgents[id] = {
        ...JSON.parse(JSON.stringify(a)),
        variables: normalizeAgentVariables(a),
      };
    });
    const mergedQuests = modService.getMergedQuests(mods);
    const firstLocId = Object.keys(nodes)[0] || 'crossroads';
    const hero = buildSandboxHero(nextPreset, firstLocId);
    hydratedAgents[hero.id] = hero;

    const nonPlayerAgents = Object.values(hydratedAgents).filter((a) => a.id !== 'player');
    const chosenAgentId =
      (preferredAgentId && hydratedAgents[preferredAgentId] ? preferredAgentId : '') ||
      (selectedAgentId && hydratedAgents[selectedAgentId] ? selectedAgentId : '') ||
      nonPlayerAgents[0]?.id ||
      '';
    const chosenQuestId =
      (preferredQuestId && mergedQuests.some((q) => q.id === preferredQuestId) ? preferredQuestId : '') ||
      (selectedQuestId && mergedQuests.some((q) => q.id === selectedQuestId) ? selectedQuestId : '') ||
      mergedQuests[0]?.id ||
      '';

    const chosenQuest = mergedQuests.find((q) => q.id === chosenQuestId);
    const initProgress: ActiveQuestProgress | null = chosenQuest
      ? {
          questId: chosenQuest.id,
          currentStepIndex: 0,
          currentStepId: chosenQuest.steps[0]?.id,
          visitedStepIds: chosenQuest.steps[0]?.id ? [chosenQuest.steps[0].id] : [],
          completedObjectives: [],
          questFlags: [],
          branchHistory: [],
          startedAt: Date.now(),
          isCompleted: false,
        }
      : null;

    setMode(nextMode);
    setWorldNodes(nodes);
    setAgentsMap(hydratedAgents);
    setQuestsList(mergedQuests);
    setSelectedAgentId(chosenAgentId);
    setSelectedQuestId(chosenQuestId);
    setSandboxPlayer(hero);
    setSandboxStoryFlags([]);
    setSandboxWorldVars({});
    setSandboxFactionStandings({ KINGDOM: 0, MERCHANTS: 0, MAGES: 0 });
    setQuestProgress(initProgress);
    setLogs([]);
  };

  useEffect(() => {
    if (isOpen) {
      const resolvedMode: 'CARD' | 'QUEST' = initialMode === 'QUEST' ? 'QUEST' : 'CARD';
      initSandbox(resolvedMode, heroPreset, initialAgentId, initialQuestId);
    }
  }, [isOpen, initialMode, initialAgentId, initialQuestId]);

  const selectableAgents = useMemo(
    () =>
      (Object.values(agentsMap) as Agent[])
        .filter((a) => a.id !== 'player')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [agentsMap]
  );

  const activeQuest = useMemo(
    () => questsList.find((q) => q.id === selectedQuestId) || null,
    [questsList, selectedQuestId]
  );

  const activeLocation: WorldNode | undefined = useMemo(() => {
    if (!sandboxPlayer) return Object.values(worldNodes)[0];
    return worldNodes[sandboxPlayer.locationId] || Object.values(worldNodes)[0];
  }, [sandboxPlayer, worldNodes]);

  const activeCardBundle = useMemo<{ agent: Agent; event: GameEvent } | null>(() => {
    if (!sandboxPlayer || !activeLocation) return null;

    if (mode === 'QUEST') {
      if (!activeQuest || !questProgress) return null;
      if (questProgress.isCompleted) return null;
      const { step, stepIndex } = resolveCurrentQuestStep(activeQuest, questProgress);
      if (!step) return null;
      const built = buildQuestStepCardAgentAndEvent(
        activeQuest,
        step,
        stepIndex,
        questProgress,
        step.locationId || activeLocation.id
      );
      return { agent: built.agent, event: built.event };
    }

    const target = agentsMap[selectedAgentId];
    if (!target) return null;
    const evt = eventService.getEvent(target, sandboxPlayer, activeLocation, {
      currentTurn: 1,
      storyFlags: sandboxStoryFlags,
      factionStandings: sandboxFactionStandings,
      worldVariables: sandboxWorldVars,
      allAgents: agentsMap,
      quests: questsList,
    });
    return { agent: target, event: evt };
  }, [
    mode,
    sandboxPlayer,
    activeLocation,
    activeQuest,
    questProgress,
    agentsMap,
    selectedAgentId,
    sandboxStoryFlags,
    sandboxFactionStandings,
    sandboxWorldVars,
    questsList,
  ]);

  const rollSandboxD20 = (modifier: number): { roll: number; total: number } => {
    const roll =
      diceMode === 'NAT20' ? 20 : diceMode === 'NAT1' ? 1 : Math.floor(Math.random() * 20) + 1;
    return { roll, total: roll + modifier };
  };

  const handleCardOptionSelect = (option: EventOption) => {
    if (!sandboxPlayer || !activeCardBundle || !activeLocation) return;
    const itemsCatalog = modService.getMergedItems();
    const spellsCatalog = modService.getMergedSpells();
    const skillTree = modService.getMergedSkillTree();
    const narratives = modService.getMergedNarratives();

    // QUEST STEP SANDBOX RESOLUTION
    if (mode === 'QUEST' && activeQuest && questProgress) {
      const stepOption: QuestStepOption | undefined = activeCardBundle.event.questStepOptions?.[option.id];
      if (!stepOption) return;

      if (stepOption.reqGold && sandboxPlayer.gold < stepOption.reqGold) {
        setLogs((prev) => [
          {
            id: `log_${Date.now()}`,
            label: stepOption.label,
            outcomeText: `Locked: requires ${stepOption.reqGold} Gold (Hero has ${sandboxPlayer.gold}).`,
            diffs: [],
            success: false,
          },
          ...prev,
        ]);
        return;
      }

      if (
        stepOption.reqItemId &&
        !sandboxPlayer.inventory.some((i) => i.itemId === stepOption.reqItemId && i.quantity > 0)
      ) {
        setLogs((prev) => [
          {
            id: `log_${Date.now()}`,
            label: stepOption.label,
            outcomeText: `Locked: requires item "${itemsCatalog[stepOption.reqItemId!]?.name || stepOption.reqItemId}".`,
            diffs: [],
            success: false,
          },
          ...prev,
        ]);
        return;
      }

      const beforePlayer: Agent = JSON.parse(JSON.stringify(sandboxPlayer));
      let passed = true;
      let rollSummary: string | undefined;

      if (stepOption.isCheck && stepOption.checkAttribute && stepOption.difficultyClass) {
        const attrVal = sandboxPlayer.stats[stepOption.checkAttribute] || 10;
        const mod = Math.floor((attrVal - 10) / 2);
        const { roll, total } = rollSandboxD20(mod);
        passed = roll === 20 || (roll !== 1 && total >= stepOption.difficultyClass);
        rollSummary = `${stepOption.checkAttribute.toUpperCase()} d20(${roll})${mod >= 0 ? `+${mod}` : mod} = ${total} vs DC ${stepOption.difficultyClass} · ${passed ? 'PASS' : 'FAIL'}`;
      }

      const { stepIndex } = resolveCurrentQuestStep(activeQuest, questProgress);
      const resolution = resolveNextQuestStep(activeQuest, stepIndex, stepOption, passed);

      let nextPlayer: Agent = JSON.parse(JSON.stringify(sandboxPlayer));
      const goldDelta = (passed ? stepOption.goldDelta || 0 : 0) - (stepOption.reqGold || 0);
      const xpDelta = passed ? stepOption.xpDelta || 0 : Math.floor((stepOption.xpDelta || 0) * 0.5);
      const hpDelta = passed ? stepOption.hpDelta || 0 : -(stepOption.failureHpLoss || 0);
      nextPlayer.gold = Math.max(0, nextPlayer.gold + goldDelta);
      nextPlayer.stats.xp += xpDelta;
      nextPlayer.stats.hp = Math.max(1, Math.min(nextPlayer.stats.maxHp, nextPlayer.stats.hp + hpDelta));

      if (passed && stepOption.rewardItemId) {
        nextPlayer.inventory = [...nextPlayer.inventory, { itemId: stepOption.rewardItemId, quantity: 1 }];
      }

      const branchEffects = passed ? stepOption.effects : stepOption.failureEffects;
      const extraNotes: string[] = [];
      if (branchEffects && branchEffects.length > 0) {
        const mut = applyUniversalEffects(branchEffects, {
          player: nextPlayer,
          target: activeCardBundle.agent,
          location: activeLocation,
          agents: agentsMap,
          worldNodes,
          factionStandings: sandboxFactionStandings,
          worldVariables: sandboxWorldVars,
          storyFlags: sandboxStoryFlags,
          turnCount: 1,
          itemsCatalog,
          spellsCatalog,
          skillTree,
        });
        nextPlayer = mut.player;
        if (mut.storyFlagsAdded.length) {
          setSandboxStoryFlags((prev) => Array.from(new Set([...prev, ...mut.storyFlagsAdded])));
          extraNotes.push(`Story Flags +[${mut.storyFlagsAdded.join(', ')}]`);
        }
        if (mut.worldVariablesChanged) {
          setSandboxWorldVars(mut.worldVariables);
        }
        extraNotes.push(...mut.effectNotes);
      }

      const resolvedTrigger = stepOption.trigger || (stepOption.combatEnemyId ? 'COMBAT' : undefined);
      const shouldFireTrigger =
        Boolean(resolvedTrigger || stepOption.cutsceneId) &&
        (stepOption.triggerOn === 'FAILURE'
          ? !passed
          : stepOption.triggerOn === 'ALWAYS'
            ? true
            : passed);

      let moduleTriggered: string | undefined;
      if (shouldFireTrigger) {
        const dispatched = resolveModuleTrigger({
          trigger: resolvedTrigger || (stepOption.cutsceneId ? 'CUTSCENE' : undefined),
          targetAgent: activeCardBundle.agent,
          agentsMap,
          itemsCatalog,
          narratives,
          tradePartnerId: stepOption.tradePartnerId,
          cutsceneId: stepOption.cutsceneId,
          loreItemId: stepOption.loreItemId,
          loreTitle: stepOption.loreTitle,
          loreText: stepOption.loreText,
        });
        moduleTriggered = dispatched.summaryLabel;
      }

      const nextProgress: ActiveQuestProgress = {
        ...questProgress,
        currentStepIndex: resolution.isCompleted ? stepIndex : resolution.nextStepIndex,
        currentStepId: resolution.isCompleted ? questProgress.currentStepId : resolution.nextStepId || undefined,
        activePathId: (passed ? stepOption.pathId : undefined) || questProgress.activePathId,
        activePathLabel: (passed ? stepOption.pathLabel : undefined) || questProgress.activePathLabel,
        questFlags: Array.from(
          new Set([
            ...(questProgress.questFlags || []),
            ...(passed && stepOption.setsQuestFlags ? stepOption.setsQuestFlags : []),
          ])
        ),
        endingTitle: passed ? stepOption.endingTitle : undefined,
        endingSummary: passed ? stepOption.endingSummary : undefined,
        isCompleted: resolution.isCompleted,
      };

      setSandboxPlayer(nextPlayer);
      setQuestProgress(nextProgress);

      const outcomeText = resolution.isCompleted
        ? `QUEST COMPLETE (${nextProgress.endingTitle || 'Default Ending'}): ${stepOption.endingSummary || stepOption.resultLog || 'Quest finished.'}`
        : passed
          ? stepOption.resultLog || `Advanced to chapter ${resolution.nextStepIndex + 1}.`
          : stepOption.failureLog || 'Check failed.';

      setLogs((prev) => [
        {
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label: stepOption.label,
          rollSummary,
          outcomeText,
          moduleTriggered,
          diffs: computeHeroDiffs(beforePlayer, nextPlayer, extraNotes),
          success: passed,
        },
        ...prev,
      ]);
      return;
    }

    // STANDALONE 1-CARD ENCOUNTER SANDBOX RESOLUTION
    const beforePlayer: Agent = JSON.parse(JSON.stringify(sandboxPlayer));
    let dieResult: { roll: number; total: number } | undefined;
    let rollSummary: string | undefined;
    if (option.action.isCheck && option.action.checkAttribute) {
      const attrVal = sandboxPlayer.stats[option.action.checkAttribute] || 10;
      const mod = Math.floor((attrVal - 10) / 2);
      dieResult = rollSandboxD20(mod);
      rollSummary = `${option.action.checkAttribute.toUpperCase()} d20(${dieResult.roll})${mod >= 0 ? `+${mod}` : mod} = ${dieResult.total} vs DC ${option.action.difficultyClass ?? 10}`;
    }

    const res = actionService.executeAction(
      option.action,
      sandboxPlayer,
      activeCardBundle.agent,
      activeLocation,
      dieResult,
      {
        agents: agentsMap,
        worldNodes,
        factionStandings: sandboxFactionStandings,
        worldVariables: sandboxWorldVars,
        storyFlags: sandboxStoryFlags,
        turnCount: 1,
        itemsCatalog,
        spellsCatalog,
        skillTree,
      }
    );

    const nextPlayer = res.updatedPlayer || sandboxPlayer;
    const nextAgents = { ...agentsMap, [nextPlayer.id]: nextPlayer };
    if (res.updatedTarget) {
      nextAgents[res.updatedTarget.id] = res.updatedTarget;
    }
    if (res.updatedOtherAgents) {
      Object.assign(nextAgents, res.updatedOtherAgents);
    }
    setSandboxPlayer(nextPlayer);
    setAgentsMap(nextAgents);

    if (res.setStoryFlags?.length) {
      setSandboxStoryFlags((prev) => Array.from(new Set([...prev, ...res.setStoryFlags!])));
    }
    if (res.worldVariablesChanged && res.worldVariables) {
      setSandboxWorldVars(res.worldVariables);
    }

    let moduleTriggered: string | undefined;
    if (res.triggerUi) {
      const dispatched = resolveModuleTrigger({
        trigger: res.triggerUi,
        targetAgent: res.updatedTarget || activeCardBundle.agent,
        agentsMap: nextAgents,
        itemsCatalog,
        narratives,
        tradePartnerId: res.tradePartnerId,
        cutsceneId: res.cinematicDirectives?.[0]?.sceneId,
        loreItemId: res.loreItemId,
        loreTitle: res.loreTitle,
        loreText: res.loreText,
      });
      if (dispatched.kind !== 'NONE' && dispatched.kind !== 'CLOSE') {
        moduleTriggered = dispatched.summaryLabel;
      }
    }

    setLogs((prev) => [
      {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: option.label,
        rollSummary,
        outcomeText: res.customOutcomeText || res.logs.join(' ') || 'Action resolved.',
        moduleTriggered,
        diffs: computeHeroDiffs(beforePlayer, nextPlayer, res.effectNotes || []),
        success: res.success,
      },
      ...prev,
    ]);
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="editor-playtest-modal"
      className="studio-atelier fixed inset-0 z-[240] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
    >
      <div className="w-full max-w-6xl h-[92dvh] bg-[#120f0c] border border-[#dfb563]/40 rounded-xl shadow-2xl flex flex-col overflow-hidden text-[#f4ead5]">
        {/* Top Sandbox Bar */}
        <div className="px-4 py-2.5 bg-[#191410] border-b border-[#e8ce9e]/15 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <Play size={16} className="text-[#dfb563]" />
            <h2 className="font-serif font-bold text-sm sm:text-base text-[#f4ead5] tracking-wide whitespace-nowrap">
              Instant Sandbox Playtester
            </h2>
            <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/70 border border-emerald-700/60 px-2 py-0.5 rounded">
              Isolated · Saves Untouched
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switch */}
            <div className="inline-flex rounded-lg bg-[#100d0b] border border-[#e8ce9e]/15 p-0.5">
              <button
                type="button"
                data-testid="playtest-mode-card"
                onClick={() => initSandbox('CARD', heroPreset, selectedAgentId, selectedQuestId)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === 'CARD' ? 'bg-[#dfb563] text-[#100d0b]' : 'text-[#b6a68d] hover:text-white'
                }`}
              >
                1-Card Encounter
              </button>
              <button
                type="button"
                data-testid="playtest-mode-quest"
                onClick={() => initSandbox('QUEST', heroPreset, selectedAgentId, selectedQuestId)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === 'QUEST' ? 'bg-[#dfb563] text-[#100d0b]' : 'text-[#b6a68d] hover:text-white'
                }`}
              >
                Quest Decision Tree
              </button>
            </div>

            {/* Hero Preset */}
            <select
              aria-label="Sandbox hero preset"
              value={heroPreset}
              onChange={(e) => {
                const next = e.target.value as SandboxHeroPreset;
                setHeroPreset(next);
                initSandbox(mode, next, selectedAgentId, selectedQuestId);
              }}
              className="bg-[#100d0b] border border-[#e8ce9e]/18 rounded-lg px-2.5 py-1 text-xs text-[#f4ead5]"
            >
              <option value="ADVENTURER">Lv.1 Adventurer (100g)</option>
              <option value="MERCHANT">Lv.3 Guild Envoy (500g)</option>
              <option value="BATTLEMAGE">Lv.6 Battlemage (High Stats)</option>
            </select>

            {/* Dice Override */}
            <select
              aria-label="D20 dice mode"
              data-testid="playtest-dice-mode"
              value={diceMode}
              onChange={(e) => setDiceMode(e.target.value as DiceOverrideMode)}
              className="bg-[#100d0b] border border-[#e8ce9e]/18 rounded-lg px-2.5 py-1 text-xs text-sky-300"
            >
              <option value="RANDOM">D20: Random</option>
              <option value="NAT20">D20: Force Nat 20</option>
              <option value="NAT1">D20: Force Nat 1</option>
            </select>

            <button
              type="button"
              data-testid="playtest-reset-btn"
              onClick={() => initSandbox(mode, heroPreset, selectedAgentId, selectedQuestId)}
              className="px-2.5 py-1.5 rounded-lg bg-[#221c17] hover:bg-[#2c241d] border border-[#e8ce9e]/15 text-xs font-semibold text-[#f4ead5] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={13} /> Reset
            </button>

            <button
              type="button"
              data-testid="playtest-close-btn"
              onClick={onClose}
              aria-label="Close Playtester"
              className="p-1.5 rounded-lg bg-[#221c17] hover:bg-[#332922] text-[#b6a68d] hover:text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Target Selector Strip */}
        <div className="px-4 py-2 bg-[#15110e] border-b border-[#e8ce9e]/10 flex flex-wrap items-center gap-3 shrink-0">
          {mode === 'CARD' ? (
            <label className="flex items-center gap-2 text-xs text-[#b6a68d] flex-1 min-w-[240px]">
              <User size={14} className="text-[#dfb563] shrink-0" />
              <span className="shrink-0 font-semibold">Encounter Card:</span>
              <select
                data-testid="playtest-agent-select"
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                className="flex-1 bg-[#100d0b] border border-[#e8ce9e]/18 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                {selectableAgents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.type} · {a.role}) — {a.id}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="flex items-center gap-2 text-xs text-[#b6a68d] flex-1 min-w-[240px]">
              <ScrollText size={14} className="text-[#dfb563] shrink-0" />
              <span className="shrink-0 font-semibold">Quest Storyline:</span>
              <select
                data-testid="playtest-quest-select"
                value={selectedQuestId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedQuestId(nextId);
                  initSandbox('QUEST', heroPreset, selectedAgentId, nextId);
                }}
                className="flex-1 bg-[#100d0b] border border-[#e8ce9e]/18 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                {questsList.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title} ({q.steps.length} chapters) — {q.id}
                  </option>
                ))}
              </select>
            </label>
          )}

          {sandboxPlayer && (
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#d8cab3]">
              <span>
                <strong className="text-[#dfb563]">{sandboxPlayer.gold}g</strong>
              </span>
              <span>
                HP <strong className="text-rose-400">{sandboxPlayer.stats.hp}/{sandboxPlayer.stats.maxHp}</strong>
              </span>
              <span>
                Lv.<strong className="text-emerald-400">{sandboxPlayer.level}</strong> {sandboxPlayer.stats.class}
              </span>
              <span>
                SP <strong className="text-amber-300">{sandboxPlayer.skillPoints || 0}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Main Split: Left Interactive Swipe Card Stage · Right Live Diff Inspector */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Card Stage */}
          <div className="lg:col-span-7 relative flex flex-col items-center justify-start p-4 sm:py-6 bg-gradient-to-b from-[#17120e] to-[#0f0c0a] overflow-y-auto border-b lg:border-b-0 lg:border-r border-[#e8ce9e]/12">
            {mode === 'QUEST' && questProgress?.isCompleted ? (
              <div
                data-testid="playtest-quest-complete"
                className="max-w-md w-full my-auto p-6 rounded-xl bg-[#1b1612] border border-[#dfb563]/50 text-center space-y-3"
              >
                <Sparkles size={28} className="text-[#dfb563] mx-auto" />
                <div className="text-xs font-mono uppercase tracking-widest text-emerald-400">
                  Quest Branch Completed
                </div>
                <h3 className="text-xl font-serif font-bold text-[#f4ead5]">
                  {questProgress.endingTitle || activeQuest?.title}
                </h3>
                <p className="text-sm text-[#c8b9a3]">
                  {questProgress.endingSummary || 'This storyline path reached its conclusion.'}
                </p>
                <button
                  type="button"
                  onClick={() => initSandbox('QUEST', heroPreset, selectedAgentId, selectedQuestId)}
                  className="px-4 py-2 rounded-lg bg-[#dfb563] hover:bg-[#ecc981] text-[#100d0b] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Replay Quest From Chapter 1
                </button>
              </div>
            ) : activeCardBundle ? (
              <div className="w-full max-w-[440px] my-auto flex flex-col items-center gap-4">
                <div className="w-full relative flex items-center justify-center py-2">
                  <CardTransition
                    key={`${activeCardBundle.agent.id}_${activeCardBundle.event.id}_${logs.length}`}
                    agent={activeCardBundle.agent}
                    event={activeCardBundle.event}
                    location={activeLocation}
                    playerAgent={sandboxPlayer || undefined}
                    onAction={handleCardOptionSelect}
                    mode="swipe"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {(activeCardBundle.event.options || []).slice(0, 4).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`playtest-quick-opt-${opt.id}`}
                      onClick={() => handleCardOptionSelect(opt)}
                      className="px-3 py-1.5 rounded-lg bg-[#211b16] hover:bg-[#2d241c] border border-[#dfb563]/35 text-xs font-semibold text-[#f4ead5] cursor-pointer transition-colors"
                    >
                      {opt.slot ? `[${opt.slot}] ` : ''}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-sm text-[#8d7e69]">
                Select an encounter card or quest to begin playtesting.
              </div>
            )}
          </div>

          {/* Right: Live Outcome & State Diff Inspector */}
          <div className="lg:col-span-5 flex flex-col min-h-0 bg-[#14100d] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#e8ce9e]/10 flex items-center justify-between shrink-0">
              <span className="text-xs font-bold uppercase tracking-wider text-[#dfb563] flex items-center gap-1.5">
                <Dices size={14} /> Live Outcome &amp; State Diffs ({logs.length})
              </span>
              {sandboxStoryFlags.length > 0 && (
                <span className="text-[10px] font-mono text-amber-300">
                  Flags: {sandboxStoryFlags.join(', ')}
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {logs.length === 0 ? (
                <div className="text-xs text-[#8d7e69] p-4 border border-dashed border-[#e8ce9e]/15 rounded-lg text-center">
                  Drag the card toward any side—or click a quick-trigger button underneath—to
                  inspect D20 rolls, state mutations, quest branching, and launched RPG modules.
                </div>
              ) : (
                logs.map((entry) => (
                  <div
                    key={entry.id}
                    data-testid="playtest-log-entry"
                    className={`p-3 rounded-lg border space-y-1.5 ${
                      entry.success
                        ? 'bg-[#1a1511] border-emerald-700/40'
                        : 'bg-[#1d1312] border-rose-700/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#f4ead5]">{entry.label}</span>
                      <span
                        className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                          entry.success
                            ? 'bg-emerald-950 text-emerald-300'
                            : 'bg-rose-950 text-rose-300'
                        }`}
                      >
                        {entry.success ? 'Success' : 'Failed'}
                      </span>
                    </div>

                    {entry.rollSummary && (
                      <div className="text-[11px] font-mono text-sky-300">{entry.rollSummary}</div>
                    )}

                    <p className="text-xs text-[#d6c8b2]">{entry.outcomeText}</p>

                    {entry.moduleTriggered && (
                      <div
                        data-testid="playtest-module-trigger"
                        className="text-[11px] font-semibold text-[#dfb563] bg-[#dfb563]/10 border border-[#dfb563]/35 px-2 py-1 rounded flex items-center gap-1.5"
                      >
                        <Swords size={12} />
                        <span>Module Launched: {entry.moduleTriggered}</span>
                      </div>
                    )}

                    {entry.diffs.length > 0 && (
                      <ul className="space-y-0.5 pt-1 border-t border-white/5">
                        {entry.diffs.map((d, idx) => (
                          <li key={idx} className="text-[11px] font-mono text-emerald-300/90">
                            • {d}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
