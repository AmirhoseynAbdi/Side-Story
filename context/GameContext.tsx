
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  ActionOutcome,
  Agent,
  Attribute,
  WorldNode,
  GameLogEntry,
  GameSettings,
  CombatState,
  GameEvent,
  EventOption,
  ItemDefinition,
  Spell,
  AgentAction,
  QuestDefinition,
  PlayerQuestState,
  QuestStepOption,
  StoryWorldChange,
  FactionDefinition,
  RealmChronicleEntry,
  EnvironmentTheme,
  EnvironmentThemeId,
  CustomBackgroundAsset,
  AmbientSoundCueId,
  VariableValue,
  NarrativeScene,
  NarrativeTriggerType,
  SkillTreeConfig,
  SkillUpgradePaymentMethod,
  StoryPackManifest,
} from '../types';
import { normalizeAgentVariables } from '../services/variableEngine';
import { hasConfiguredOutcome } from '../services/actionService';
import { resolveModuleTrigger } from '../services/moduleTriggerService';
import { INITIAL_PLAYER } from '../static/agentData';
import { INITIAL_WORLD_NODES } from '../static/worldData';
import { ENVIRONMENT_THEMES } from '../static/backgroundData';
import {
  storageService,
  SaveData,
  SaveProfileId,
  SAVE_SCHEMA_VERSION,
} from '../services/storageService';
import { statService } from '../services/statService';
import { audioService } from '../services/audioService';
import { AmbientGameState } from '../services/AmbientAudioManager';
import { modService } from '../services/modService';
import { assetService } from '../services/assetService';
import { applyPackWorldNodeOverlay } from '../services/packContentService';
import { storyPackLibraryService } from '../services/storyPackLibraryService';
import { ITEM_DEFINITIONS } from '../static/itemData';
import { SPELLS } from '../static/spellData';
import { ABILITIES } from '../static/abilityData';
import {
  SkillUpgradeResult,
  applySkillNodeUpgrade,
} from '../services/skillTreeService';
import {
  IntroConsumableGrant,
  IntroGearGrant,
  IntroMode,
  IntroSequenceConfig,
  applyIntroGearGrantsToAgent,
  collectAllIntroGearGrants,
} from '../services/introSequenceService';
type IntroCompletionPayload = {
  mode?: IntroMode;
  claimedGearIds?: string[];
  consumablesClaimed?: boolean;
  chronicleEntry?: string;
};
import { populateAgentInventoryWithChance } from '../services/spawnService';
import {
  resolveCurrentQuestStep,
  resolveNextQuestStep,
  resolveQuestStepLocationId,
} from '../services/questService';
import {
  appendChronicleEntry,
  applyFactionChangesFromWorldChanges,
  applyFactionStandingDelta,
  applyQuestWorldImpact,
  applyStoryWorldChanges,
  createInitialFactionStandings,
  createInitialRealmChronicle,
  normalizeFactionStandings,
} from '../services/realmService';
import { findTriggeredNarrative } from '../services/narrativeService';
import {
  EncounterOutcomeReport,
  buildEncounterOutcomeReport,
} from '../services/encounterOutcomeService';
import {
  SceneTransitionPayload,
  buildCampRestTransition,
  buildCampaignEntryTransition,
  buildCombatAftermathTransition,
  buildCombatStartTransition,
  buildQuestChapterTransition,
  buildQuestCompleteTransition,
  buildQuestStartTransition,
  buildRealmUnlockTransition,
  buildTravelTransition,
  buildTurnPassTransition,
} from '../services/transitionService';
import {
  CharacterDraft,
  applyOriginWorldImpacts,
  buildCustomPlayerAgent,
  getClassPreset,
  getOriginPreset,
} from '../services/characterCreatorService';

// Logic Hooks
import { useTurnLogic } from './hooks/useTurnLogic';
import { useCombatLogic } from './hooks/useCombatLogic';
import { useInventoryLogic } from './hooks/useInventoryLogic';
import { useInteractionLogic } from './hooks/useInteractionLogic';
import { useEnvironmentAmbientAudio } from './hooks/useEnvironmentAmbientAudio';
import { MusicThemeId } from '../services/musicEngine';
import {
  PROLOGUE_QUEST_ID,
  PROLOGUE_START_LOCATION_ID,
  PrologueProgressSummary,
  applyPrologueWorldSetup,
  getPrologueProgressSummary,
  unlockEntireRealm,
} from '../services/prologueService';

interface GameState {
  agents: Record<string, Agent>;
  worldNodes: Record<string, WorldNode>;
  environmentThemes: Record<EnvironmentThemeId, EnvironmentTheme>;
  customBackgrounds: CustomBackgroundAsset[];
  quests: QuestDefinition[];
  questState: PlayerQuestState;
  storyFlags: string[];
  factions: FactionDefinition[];
  factionStandings: Record<string, number>;
  deadAgentIds: string[];
  destroyedFactionIds: string[];
  worldVariables: Record<string, VariableValue>;
  realmChronicle: RealmChronicleEntry[];
  narratives: NarrativeScene[];
  seenNarrativeIds: string[];
  activeNarrative: NarrativeScene | null;
  activeLoreItem: ItemDefinition | null;
  focusedMapLocationId: string | null;
  logs: GameLogEntry[];
  isLoading: boolean;
  playerAgentId: string;
  activeEvent: GameEvent | null;
  activeEncounterOutcome: EncounterOutcomeReport | null;
  activeTransition: SceneTransitionPayload | null;
  activeTradePartnerId: string | null;
  combatState: CombatState;
  currentVfx: any | null;
  gameSettings: GameSettings;
  diceRollRequest: any | null;
  uiState: {
    isMapOpen: boolean;
    isInventoryOpen: boolean;
    isHeroOpen: boolean;
    isSkillTreeOpen: boolean;
    isSettingsOpen: boolean;
    isSpellBookOpen: boolean;
    isTradeOpen: boolean;
    isCombatOpen: boolean;
    isAlchemyOpen: boolean;
    isQuestJournalOpen: boolean;
    isChronicleOpen: boolean;
    isLevelUpOpen: boolean;
    isTutorialsOpen: boolean;
    isIntroOpen: boolean;
  };
  turnCount: number;
  resourceNpcLastGatheredTurn: Record<string, number>;
  playerAgent: Agent | undefined;
  currentLocation: WorldNode;
  activeAmbientTheme: EnvironmentThemeId;
  activeAmbientCue: Exclude<AmbientSoundCueId, 'auto'>;
  activeAmbientLabel: string;
  activeAmbientState: AmbientGameState;
  activeAmbientLoopLabel: string;
  activeMusicTheme: MusicThemeId;
  activeMusicLabel: string;
  activeProfileId: SaveProfileId;
  activeStoryPack: StoryPackManifest;
  packVersion: number;
  introConfig: IntroSequenceConfig;
  introMode: IntroMode;
  prologueSummary: PrologueProgressSummary;
  skillTree: SkillTreeConfig;
}

interface GameContextType {
  state: GameState;
  actions: {
    handleReset: (profileId?: SaveProfileId) => void;
    handleLoadGame: (profileId?: SaveProfileId) => boolean;
    selectProfileAndStartNew: (profileId: SaveProfileId, characterDraft?: CharacterDraft) => void;
    selectProfileAndLoad: (profileId: SaveProfileId) => boolean;
    deleteProfileSave: (profileId: SaveProfileId) => void;
    reloadMods: () => void;
    switchStoryPack: (packId: string) => Promise<void>;
    syncActiveStoryPackState: () => void;
    setCurrentVfx: (vfx: any) => void;
    handleAgentClick: (agentId: string) => void;
    handlePassTurn: (skipEvent?: boolean) => void;
    handleCampRest: () => void;
    setUiState: React.Dispatch<React.SetStateAction<GameState['uiState']>>;
    handleEquipItem: (itemId: string, slot?: any) => void;
    handleUnequipItem: (slot: any) => void;
    handleCombatEquip: (itemId: string) => void;
    handleUseItem: (itemId: string) => void;
    handleQuickEquipBest: () => { upgradedCount: number; names: string[] };
    handleCastSpell: (spell: Spell) => void;
    setGameSettings: React.Dispatch<React.SetStateAction<GameSettings>>;
    handleEventAction: (option: EventOption, event: GameEvent) => void;
    dismissActiveEvent: () => void;
    clearEncounterOutcome: () => void;
    handleAlchemyBrew: (ingredients: string[]) => void;
    setActiveTradePartnerId: (id: string | null) => void;
    updateAgentsAfterTrade: (p: Agent, m: Agent) => void;
    handleCombatAction: (action: AgentAction) => void;
    handleCombatFlee: () => void;
    handleCombatClose: () => void;
    handleTravel: (toNodeId: string) => void;
    clearCombatVfx: () => void;
    handleRevive: () => void;
    acceptQuest: (questId: string) => void;
    refuseQuest: (questId: string) => void;
    focusQuestInDeck: (questId: string) => void;
    handleQuestStepOption: (questId: string, option: QuestStepOption) => void;
    openMapAtLocation: (locationId: string) => void;
    clearFocusedMapLocation: () => void;
    handleUpgradeStat: (attribute: Attribute) => void;
    handleUpgradeSkillNode: (nodeId: string, paymentMethod: SkillUpgradePaymentMethod) => SkillUpgradeResult;
    claimIntroGear: (gear: IntroGearGrant, bonusConsumables?: IntroConsumableGrant[]) => void;
    openIntroReplay: () => void;
    completeIntro: (payload?: IntroCompletionPayload) => void;
    skipPrologueAndUnlockRealm: () => void;
    openNarrative: (sceneOrId: NarrativeScene | string) => void;
    closeNarrative: () => void;
    openLoreItem: (item: ItemDefinition) => void;
    closeLoreItem: () => void;
    dismissTransition: () => void;
  };
}

const DEFAULT_QUEST_STATE: PlayerQuestState = {
  activeQuests: {},
  completedQuestIds: [],
  focusedQuestId: null,
  refusedQuestIdsThisTurn: [],
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};

const buildHydratedInitialAgents = (): Record<string, Agent> => {
  storyPackLibraryService.bootstrapSync();
  modService.syncRuntimeRegistries();
  const merged = modService.getAllAgentsAndMobs();
  const itemsCatalog = modService.getMergedItems();
  const hydrated: Record<string, Agent> = {};
  Object.keys(merged).forEach(key => {
    const withChanceLoot = populateAgentInventoryWithChance(merged[key], itemsCatalog, 2);
    const recalculated = statService.recalculateDerivedStats(withChanceLoot);
    hydrated[key] = {
      ...recalculated,
      variables: normalizeAgentVariables(recalculated),
    };
  });
  return hydrated;
};

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // --- STATE ---
  const [agents, setAgents] = useState<Record<string, Agent>>(() => buildHydratedInitialAgents());
  const [worldNodes, setWorldNodes] = useState<Record<string, WorldNode>>(() => modService.getMergedWorldNodes());
  const [environmentThemes] = useState<Record<EnvironmentThemeId, EnvironmentTheme>>(() => ({ ...ENVIRONMENT_THEMES }));
  const [customBackgrounds, setCustomBackgrounds] = useState<CustomBackgroundAsset[]>(() => modService.getCustomBackgrounds());
  const [quests, setQuests] = useState<QuestDefinition[]>(() => modService.getMergedQuests());
  const [questState, setQuestState] = useState<PlayerQuestState>(() => ({ ...DEFAULT_QUEST_STATE }));
  const [storyFlags, setStoryFlags] = useState<string[]>([]);
  const [factions, setFactions] = useState<FactionDefinition[]>(() => modService.getMergedFactions());
  const [factionStandings, setFactionStandings] = useState<Record<string, number>>(() =>
    createInitialFactionStandings(modService.getMergedFactions())
  );
  const [deadAgentIds, setDeadAgentIds] = useState<string[]>([]);
  const [destroyedFactionIds, setDestroyedFactionIds] = useState<string[]>([]);
  const [worldVariables, setWorldVariables] = useState<Record<string, VariableValue>>({});
  const [skillTree, setSkillTree] = useState<SkillTreeConfig>(() => modService.getMergedSkillTree());
  const [realmChronicle, setRealmChronicle] = useState<RealmChronicleEntry[]>(() =>
    createInitialRealmChronicle()
  );
  const [narratives, setNarratives] = useState<NarrativeScene[]>(() => modService.getMergedNarratives());
  const [seenNarrativeIds, setSeenNarrativeIds] = useState<string[]>([]);
  const [activeNarrative, setActiveNarrative] = useState<NarrativeScene | null>(null);
  const [activeLoreItem, setActiveLoreItem] = useState<ItemDefinition | null>(null);
  const [focusedMapLocationId, setFocusedMapLocationId] = useState<string | null>(null);
  const [logs, setLogs] = useState<GameLogEntry[]>(() => [
    { id: 'init_welcome', timestamp: Date.now(), message: 'Welcome to Side Story. Swipe or click cards to explore.', type: 'system' }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [playerAgentId, setPlayerAgentId] = useState<string>(INITIAL_PLAYER.id);
  const [activeEvent, setActiveEvent] = useState<GameEvent | null>(null);
  const [activeEncounterOutcome, setActiveEncounterOutcome] = useState<EncounterOutcomeReport | null>(null);
  const [activeTransition, setActiveTransition] = useState<SceneTransitionPayload | null>(null);
  const [activeTradePartnerId, setActiveTradePartnerId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('trade');
      if (p) return p === '1' ? 'npc_merchant_eldric' : p;
    }
    return null;
  });
  const [combatState, setCombatState] = useState<CombatState>({
    isActive: false, opponentIds: [], allyIds: [], thinkingAgentId: undefined, turnCount: 0,
    combatLog: [], vfxQueue: [], vfxTimestamp: 0, floatingTexts: {}, screenShake: false, turnQueue: [], currentTurnIndex: 0
  });
  const [currentVfx, setCurrentVfx] = useState<any | null>(null);
  const [diceRollRequest, setDiceRollRequest] = useState<any | null>(null);
  const [gameSettings, setGameSettings] = useState<GameSettings>(() => ({
    controlMode: 'swipe',
    eventMode: 'manual',
    diceSpeed: 'normal',
    isMuted: false,
    masterVolume: 85,
    sfxVolume: 80,
    musicVolume: 72,
    ambientVolume: 70,
    isSfxMuted: false,
    isMusicMuted: false,
    isAmbientMuted: false,
    ambientEnvironmentsEnabled: true,
    ambientCadence: 'auto',
    combatDucking: true,
    isVibrationEnabled: true,
    fontSize: 'normal',
    fontFamily: 'classic',
    colorTheme: 'classic',
    ...(storageService.loadGlobalSettings() || {}),
  }));
  const [uiState, setUiState] = useState(() => {
    const hasTradeParam = typeof window !== 'undefined' && Boolean(new URLSearchParams(window.location.search).get('trade'));
    return {
      isMapOpen: false,
      isInventoryOpen: false,
      isHeroOpen: false,
      isSkillTreeOpen: false,
      isSettingsOpen: false,
      isSpellBookOpen: false,
      isTradeOpen: hasTradeParam,
      isCombatOpen: false,
      isAlchemyOpen: false,
      isQuestJournalOpen: false,
      isChronicleOpen: false,
      isLevelUpOpen: false,
      isTutorialsOpen: false,
      isIntroOpen: false,
    };
  });
  const [turnCount, setTurnCount] = useState(0);
  const [resourceNpcLastGatheredTurn, setResourceNpcLastGatheredTurn] = useState<Record<string, number>>({});
  const [activeProfileId, setActiveProfileId] = useState<SaveProfileId>(() => {
    storyPackLibraryService.bootstrapSync();
    return storageService.getActiveProfileId();
  });
  const [activeStoryPack, setActiveStoryPack] = useState<StoryPackManifest>(() =>
    storyPackLibraryService.bootstrapSync().manifest
  );
  const [packVersion, setPackVersion] = useState(0);
  const [introConfig, setIntroConfig] = useState<IntroSequenceConfig>(() =>
    modService.getIntroSequenceConfig()
  );
  const [introMode, setIntroMode] = useState<IntroMode>('NEW_GAME');

  // Derived
  const playerAgent = agents[playerAgentId];
  const currentLocation =
    (playerAgent && worldNodes[playerAgent.locationId]) ||
    worldNodes['crossroads'] ||
    (Object.values(worldNodes) as WorldNode[])[0] ||
    INITIAL_WORLD_NODES['crossroads'];

  // Refs for Hooks
  const agentsRef = useRef(agents);
  const worldNodesRef = useRef(worldNodes);
  const gameSettingsRef = useRef(gameSettings);
  const activeProfileIdRef = useRef(activeProfileId);
  const turnCountRef = useRef(turnCount);
  const resourceNpcLastGatheredTurnRef = useRef(resourceNpcLastGatheredTurn);
  const questStateRef = useRef(questState);
  const storyFlagsRef = useRef(storyFlags);
  const factionsRef = useRef(factions);
  const factionStandingsRef = useRef(factionStandings);
  const deadAgentIdsRef = useRef(deadAgentIds);
  const destroyedFactionIdsRef = useRef(destroyedFactionIds);
  const worldVariablesRef = useRef(worldVariables);
  const realmChronicleRef = useRef(realmChronicle);
  const narrativesRef = useRef(narratives);
  const seenNarrativeIdsRef = useRef(seenNarrativeIds);
  const logsRef = useRef(logs);
  const hasSeenIntroRef = useRef<boolean>(true);
  useEffect(() => { agentsRef.current = agents; }, [agents]);
  useEffect(() => { worldNodesRef.current = worldNodes; }, [worldNodes]);
  useEffect(() => {
    gameSettingsRef.current = gameSettings;
    storageService.saveGlobalSettings(gameSettings);
  }, [gameSettings]);
  useEffect(() => { activeProfileIdRef.current = activeProfileId; }, [activeProfileId]);
  useEffect(() => { turnCountRef.current = turnCount; }, [turnCount]);
  useEffect(() => { resourceNpcLastGatheredTurnRef.current = resourceNpcLastGatheredTurn; }, [resourceNpcLastGatheredTurn]);
  useEffect(() => { questStateRef.current = questState; }, [questState]);
  useEffect(() => { storyFlagsRef.current = storyFlags; }, [storyFlags]);
  useEffect(() => { factionsRef.current = factions; }, [factions]);
  useEffect(() => { factionStandingsRef.current = factionStandings; }, [factionStandings]);
  useEffect(() => { deadAgentIdsRef.current = deadAgentIds; }, [deadAgentIds]);
  useEffect(() => { destroyedFactionIdsRef.current = destroyedFactionIds; }, [destroyedFactionIds]);
  useEffect(() => { worldVariablesRef.current = worldVariables; }, [worldVariables]);
  useEffect(() => { realmChronicleRef.current = realmChronicle; }, [realmChronicle]);
  useEffect(() => { narrativesRef.current = narratives; }, [narratives]);
  useEffect(() => { seenNarrativeIdsRef.current = seenNarrativeIds; }, [seenNarrativeIds]);
  useEffect(() => { logsRef.current = logs; }, [logs]);

  // Helpers
  const addLog = useCallback((message: string, type: GameLogEntry['type'] = 'info') => {
    setLogs(prev => {
      const nextLogs = [
        { id: Date.now().toString() + Math.random(), timestamp: Date.now(), message, type },
        ...prev
      ].slice(0, 50);
      logsRef.current = nextLogs;
      return nextLogs;
    });
  }, []);

  const advanceTurn = useCallback(() => {
    const nextTurn = turnCountRef.current + 1;
    turnCountRef.current = nextTurn;
    setTurnCount(nextTurn);
    return nextTurn;
  }, []);

  const autoSave = useCallback((
    currentAgents: Record<string, Agent>,
    currentNodes?: Record<string, WorldNode>,
    nextQuestState?: PlayerQuestState,
    nextTurnCount?: number,
    nextLastGatheredMap?: Record<string, number>,
    nextStoryFlags?: string[],
    nextFactionStandings?: Record<string, number>,
    nextChronicle?: RealmChronicleEntry[],
    nextWorldVariables?: Record<string, VariableValue>,
    nextSeenNarratives?: string[]
  ) => {
    const resolvedPlayer = currentAgents[playerAgentId] || playerAgent;
    if (!resolvedPlayer) return;
    const targetProfileId = activeProfileIdRef.current;
    const resolvedTurnCount = typeof nextTurnCount === 'number' ? nextTurnCount : turnCountRef.current;
    const resolvedLastGathered = nextLastGatheredMap || resourceNpcLastGatheredTurnRef.current;
    if (nextLastGatheredMap) {
      resourceNpcLastGatheredTurnRef.current = nextLastGatheredMap;
    }
    const resolvedQuestState = nextQuestState || questStateRef.current;
    if (nextQuestState) {
      questStateRef.current = nextQuestState;
    }
    const resolvedStoryFlags = nextStoryFlags || storyFlagsRef.current;
    if (nextStoryFlags) {
      storyFlagsRef.current = nextStoryFlags;
    }
    const resolvedStandings = nextFactionStandings || factionStandingsRef.current;
    if (nextFactionStandings) {
      factionStandingsRef.current = nextFactionStandings;
    }
    const resolvedChronicle = nextChronicle || realmChronicleRef.current;
    if (nextChronicle) {
      realmChronicleRef.current = nextChronicle;
    }
    const resolvedWorldVariables = nextWorldVariables || worldVariablesRef.current;
    if (nextWorldVariables) {
      worldVariablesRef.current = nextWorldVariables;
    }
    const resolvedSeenNarratives = nextSeenNarratives || seenNarrativeIdsRef.current;
    if (nextSeenNarratives) {
      seenNarrativeIdsRef.current = nextSeenNarratives;
    }
    const saveData: SaveData = {
      version: SAVE_SCHEMA_VERSION,
      profileId: targetProfileId,
      agents: currentAgents,
      worldNodes: currentNodes || worldNodesRef.current,
      logs: logsRef.current.slice(0, 20),
      playerAgentId,
      combatState,
      gameSettings: gameSettingsRef.current,
      turnCount: resolvedTurnCount,
      timestamp: Date.now(),
      questState: resolvedQuestState,
      storyFlags: resolvedStoryFlags,
      factionStandings: resolvedStandings,
      worldVariables: resolvedWorldVariables,
      seenNarrativeIds: resolvedSeenNarratives,
      realmChronicle: resolvedChronicle,
      resourceNpcLastGatheredTurn: resolvedLastGathered,
      deadAgentIds: deadAgentIdsRef.current,
      destroyedFactionIds: destroyedFactionIdsRef.current,
      hasSeenIntro: hasSeenIntroRef.current,
    };
    storageService.saveGame(saveData, targetProfileId);
  }, [playerAgentId, combatState, playerAgent]);

  const markNarrativeSeenAndOpen = useCallback((scene: NarrativeScene) => {
    setActiveNarrative(scene);
    const alreadySeen = seenNarrativeIdsRef.current.includes(scene.id);
    if (!alreadySeen) {
      const nextSeen = [...seenNarrativeIdsRef.current, scene.id];
      seenNarrativeIdsRef.current = nextSeen;
      setSeenNarrativeIds(nextSeen);
      autoSave(
        agentsRef.current,
        worldNodesRef.current,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextSeen
      );
    }
  }, [autoSave]);

  const openNarrative = useCallback((sceneOrId: NarrativeScene | string) => {
    const scene =
      typeof sceneOrId === 'string'
        ? narrativesRef.current.find((n) => n.id === sceneOrId) || null
        : sceneOrId;
    if (!scene) return;
    markNarrativeSeenAndOpen(scene);
  }, [markNarrativeSeenAndOpen]);

  const closeNarrative = useCallback(() => {
    setActiveNarrative(null);
  }, []);

  const triggerNarrativeIfMatching = useCallback(
    (triggerType: NarrativeTriggerType, targetId?: string) => {
      const match = findTriggeredNarrative(
        narrativesRef.current,
        triggerType,
        targetId,
        seenNarrativeIdsRef.current
      );
      if (match) {
        markNarrativeSeenAndOpen(match);
        addLog(
          `${
            match.kind === 'DIRECTOR'
              ? 'Director sequence'
              : match.kind === 'CINEMATIC'
                ? 'Cinematic'
                : 'Writing'
          } unlocked: "${match.title}".`,
          'system'
        );
      }
      return match;
    },
    [markNarrativeSeenAndOpen, addLog]
  );

  const handleWorldChronicleEntries = useCallback((entries: RealmChronicleEntry[]) => {
    if (!entries.length) return;
    setRealmChronicle((prev) => {
      let next = prev;
      entries.forEach((entry) => {
        next = appendChronicleEntry(next, entry);
      });
      realmChronicleRef.current = next;
      return next;
    });
  }, []);

  const handleCombatVictory = useCallback((defeatedEnemies: Agent[], locationId?: string) => {
    if (!defeatedEnemies.length) return;
    const loc = locationId ? worldNodesRef.current[locationId] : undefined;
    const controllingFaction = loc?.controllingFaction?.toUpperCase();
    const isMajorFoe = defeatedEnemies.some(
      (e) =>
        e.role === 'BOSS' ||
        (e.factions || []).some((f) => f.toUpperCase() === 'HORDE')
    );

    const impactNotes: string[] = defeatedEnemies.map((e) => `Defeated ${e.name}`);
    let nextStandings = factionStandingsRef.current;

    if (controllingFaction && controllingFaction !== 'HORDE') {
      const bonus = isMajorFoe ? 10 : 5;
      const deltaRes = applyFactionStandingDelta(
        nextStandings,
        controllingFaction,
        bonus,
        factionsRef.current,
        false
      );
      nextStandings = deltaRes.standings;
      factionStandingsRef.current = nextStandings;
      setFactionStandings(nextStandings);
      impactNotes.push(...deltaRes.impactNotes);
      deltaRes.logs.forEach((l) => addLog(l, 'system'));
    }

    const foeNames = defeatedEnemies.map((e) => e.name).join(', ');
    const nextChronicle = appendChronicleEntry(realmChronicleRef.current, {
      turn: turnCountRef.current,
      category: 'COMBAT',
      title: isMajorFoe ? `Major Victory at ${loc?.name || 'the Realm'}` : `Skirmish Won at ${loc?.name || 'the Realm'}`,
      summary: `Prevailed in tactical combat against ${foeNames}.`,
      locationId: loc?.id,
      factionId: controllingFaction !== 'HORDE' ? controllingFaction : undefined,
      impactNotes,
    });
    realmChronicleRef.current = nextChronicle;
    setRealmChronicle(nextChronicle);
  }, [addLog]);

  const handleStoryWorldShift = useCallback((payload: {
    worldChanges: StoryWorldChange[];
    outcomeNote?: string;
    locationId?: string;
  }): string[] => {
    const factionRes = applyFactionChangesFromWorldChanges(
      payload.worldChanges,
      factionStandingsRef.current,
      factionsRef.current
    );

    if (factionRes.impactNotes.length > 0) {
      factionStandingsRef.current = factionRes.standings;
      setFactionStandings(factionRes.standings);
    }

    const impactNotes = Array.from(
      new Set([
        ...payload.worldChanges.map((c) => c.summary),
        ...factionRes.impactNotes,
      ])
    );

    if (impactNotes.length > 0) {
      const nextChronicle = appendChronicleEntry(realmChronicleRef.current, {
        turn: turnCountRef.current,
        category: 'FACTION',
        title: 'Realm Alignment Shift',
        summary:
          payload.outcomeNote ||
          'Decisions across the realm altered local stability and faction loyalties.',
        locationId: payload.locationId,
        impactNotes,
      });
      realmChronicleRef.current = nextChronicle;
      setRealmChronicle(nextChronicle);
    }

    return factionRes.logs;
  }, []);

  // --- MODULAR HOOKS ---

  const turnLogic = useTurnLogic({
      agents, worldNodes, playerAgentId, gameSettings, 
      setAgents, setWorldNodes, advanceTurn, setActiveEvent, addLog,
      onWorldChronicleEntries: handleWorldChronicleEntries,
      autoSave
  });

  const inventoryLogic = useInventoryLogic({
      agents, playerAgentId, combatState,
      setAgents, setCombatState, setCurrentVfx, addLog
  });

  const executeCombatOutcomeRef = useRef<
    | ((
        kind: 'VICTORY' | 'DEFEAT' | 'FLEE',
        outcome: ActionOutcome,
        targetId: string,
        locationId: string
      ) => { revivedPlayer?: boolean; pendingCinematic?: NarrativeScene | null } | void)
    | null
  >(null);

  const handleCombatEndedTransition = useCallback(
    (summary: {
      outcome: 'VICTORY' | 'FLEE';
      enemyIds: string[];
      xpGained: number;
      goldGained: number;
      itemIds: string[];
      hasPendingLevelUp: boolean;
      hasPendingCinematic: boolean;
    }) => {
      if (summary.hasPendingLevelUp || summary.hasPendingCinematic) return;
      const player = agentsRef.current[playerAgentId];
      if (!player || player.stats.hp <= 0) return;
      const loc = worldNodesRef.current[player.locationId] || currentLocation;
      if (!loc) return;
      const enemies = summary.enemyIds
        .map((id) => agentsRef.current[id])
        .filter((a): a is Agent => Boolean(a));
      const itemsCatalog = modService.getMergedItems();
      const lootNames = summary.itemIds
        .map((id) => itemsCatalog[id]?.name || id)
        .filter(Boolean);
      setActiveTransition(
        buildCombatAftermathTransition({
          outcome: summary.outcome,
          enemies,
          location: loc,
          player,
          xpGained: summary.xpGained,
          goldGained: summary.goldGained,
          lootNames,
          speed: gameSettingsRef.current.diceSpeed || 'normal',
        })
      );
    },
    [playerAgentId, currentLocation]
  );

  const combatLogic = useCombatLogic({
      agents, playerAgentId, combatState, gameSettings,
      setAgents, setCombatState, setUiState, setCurrentVfx, setDiceRollRequest, addLog,
      agentsRef, gameSettingsRef, setWorldNodes, currentLocationId: currentLocation?.id,
      onCombatVictory: handleCombatVictory,
      onResolveCombatOutcome: (kind, outcome, targetId, locationId) =>
        executeCombatOutcomeRef.current?.(kind, outcome, targetId, locationId),
      onPlayNarrativeScene: markNarrativeSeenAndOpen,
      onCombatEnded: handleCombatEndedTransition,
      onSaveProgress: (nextAgents, nextNodes) => autoSave(nextAgents, nextNodes)
  });

  const startCombatWithTransition = useCallback(
    (...args: Parameters<typeof combatLogic.startCombat>) => {
      const [enemyIds] = args;
      const enemies = (enemyIds || [])
        .map((id) => agentsRef.current[id])
        .filter((a): a is Agent => Boolean(a));
      const player = agentsRef.current[playerAgentId];
      const loc =
        (player && worldNodesRef.current[player.locationId]) || currentLocation;
      combatLogic.startCombat(...args);
      if (enemies.length > 0 && loc) {
        setActiveTransition(
          buildCombatStartTransition({
            enemies,
            location: loc,
            player,
            speed: gameSettingsRef.current.diceSpeed || 'normal',
          })
        );
      }
    },
    [combatLogic, playerAgentId, currentLocation]
  );

  const handleCampRestRef = useRef<(() => void) | null>(null);
  const openLoreItem = useCallback((item: ItemDefinition) => {
    setActiveLoreItem(item);
  }, []);
  const closeLoreItem = useCallback(() => {
    setActiveLoreItem(null);
  }, []);

  const interactionLogic = useInteractionLogic({
      agents, worldNodes, playerAgentId, currentLocation,
      currentTurn: turnCount,
      resourceNpcLastGatheredTurn,
      setResourceNpcLastGatheredTurn,
      storyFlags,
      setStoryFlags,
      quests,
      questState,
      setQuestState,
      factionStandings,
      setFactionStandings,
      worldVariables,
      setWorldVariables,
      setTurnCount,
      narratives,
      onPlayNarrativeScene: markNarrativeSeenAndOpen,
      onOpenLoreItem: openLoreItem,
      onCampRest: () => handleCampRestRef.current?.(),
      setAgents,
      agentsRef,
      worldNodesRef,
      questStateRef,
      storyFlagsRef,
      factionStandingsRef,
      worldVariablesRef,
      turnCountRef,
      setWorldNodes, setActiveEvent, setActiveTradePartnerId, setUiState,
      setDiceRollRequest,
      setActiveEncounterOutcome,
      addLog,
      startCombat: startCombatWithTransition,
      onStoryWorldShift: handleStoryWorldShift,
      onSaveProgress: (
        nextAgents,
        nextNodes,
        nextLastGathered,
        nextStoryFlags,
        nextStandings,
        nextWorldVars,
        nextTurn,
        nextQuestState
      ) =>
        autoSave(
          nextAgents,
          nextNodes,
          nextQuestState,
          nextTurn,
          nextLastGathered,
          nextStoryFlags,
          nextStandings,
          undefined,
          nextWorldVars
        )
  });

  executeCombatOutcomeRef.current = interactionLogic.executeCombatOutcome;

  const {
    activeAmbientTheme,
    activeAmbientCue,
    activeAmbientProfile,
    activeAmbientState,
    activeAmbientLoop,
    activeMusicTheme,
    activeMusicLabel,
  } = useEnvironmentAmbientAudio({
    currentLocation,
    environmentThemes,
    isMuted: gameSettings.isMuted,
    masterVolume: gameSettings.masterVolume,
    sfxVolume: gameSettings.sfxVolume,
    musicVolume: gameSettings.musicVolume,
    ambientVolume: gameSettings.ambientVolume,
    isSfxMuted: gameSettings.isSfxMuted,
    isMusicMuted: gameSettings.isMusicMuted,
    isAmbientMuted: gameSettings.isAmbientMuted,
    ambientEnvironmentsEnabled: gameSettings.ambientEnvironmentsEnabled ?? true,
    ambientCadence: gameSettings.ambientCadence,
    combatDucking: gameSettings.combatDucking,
    isCombatOpen: uiState.isCombatOpen,
  });

  // --- QUEST ACTIONS ---

  const resolveQuestNpcTargetId = useCallback(
    (explicitId?: string, nameHint?: string): string => {
      if (explicitId && agentsRef.current[explicitId]) return explicitId;
      const trimmed = (nameHint || '').trim().toLowerCase();
      if (trimmed) {
        const matched = (Object.values(agentsRef.current) as Agent[]).find(
          (a) => a.id !== playerAgentId && a.name.trim().toLowerCase() === trimmed
        );
        if (matched) return matched.id;
      }
      return playerAgentId;
    },
    [playerAgentId]
  );

  const openMapAtLocation = useCallback((locationId: string) => {
    setFocusedMapLocationId(locationId);
    setUiState((prev) => ({
      ...prev,
      isQuestJournalOpen: false,
      isChronicleOpen: false,
      isMapOpen: true,
    }));
  }, []);

  const acceptQuest = useCallback((questId: string) => {
    const quest = quests.find(q => q.id === questId);
    if (!quest) return;
    const firstStep = quest.steps[0];
    const beforePlayer = agentsRef.current[playerAgentId];

    const prevQuestState = questStateRef.current;
    const existing = prevQuestState.activeQuests[questId];
    const nextState: PlayerQuestState = {
      ...prevQuestState,
      activeQuests: {
        ...prevQuestState.activeQuests,
        [questId]: existing || {
          questId,
          currentStepIndex: 0,
          currentStepId: firstStep?.id,
          activePathId: firstStep?.pathId,
          activePathLabel: firstStep?.pathLabel,
          visitedStepIds: firstStep?.id ? [firstStep.id] : [],
          completedObjectives: [],
          questFlags: [],
          branchHistory: [],
          startedAt: Date.now(),
          lastOutcomeLog: `Quest started: "${quest.title}"`,
          isCompleted: false,
        },
      },
      focusedQuestId: questId,
      refusedQuestIdsThisTurn: (prevQuestState.refusedQuestIdsThisTurn || []).filter(id => id !== questId),
    };
    questStateRef.current = nextState;
    setQuestState(nextState);
    autoSave(agentsRef.current, worldNodesRef.current, nextState);

    addLog(`Quest Accepted: "${quest.title}" — ${firstStep?.objective || ''}`, 'system');
    audioService.playUiSound('quest_accept');
    if (quest.starterCard.acceptEffects && quest.starterCard.acceptEffects.length > 0) {
      const targetId = resolveQuestNpcTargetId(
        quest.starterCard.targetAgentId,
        quest.starterCard.npcName
      );
      interactionLogic.executeUniversalOutcome(
        { effects: quest.starterCard.acceptEffects },
        targetId,
        quest.starterCard.locationId || currentLocation.id,
        true
      );
    }
    const unlockedNarrative = triggerNarrativeIfMatching('ON_QUEST_ACCEPT', quest.id);

    const firstStepLocId = firstStep
      ? resolveQuestStepLocationId(quest, firstStep, worldNodesRef.current)
      : undefined;
    setActiveEncounterOutcome(null);
    if (!unlockedNarrative) {
      const afterPlayer = agentsRef.current[playerAgentId] || beforePlayer;
      const firstStepLocation =
        firstStepLocId && firstStepLocId !== 'ANY'
          ? worldNodesRef.current[firstStepLocId]
          : undefined;
      setActiveTransition(
        buildQuestStartTransition({
          quest,
          currentLocation,
          firstStepLocation,
          player: afterPlayer,
          speed: gameSettingsRef.current.diceSpeed || 'normal',
        })
      );
    }
  }, [quests, playerAgentId, addLog, autoSave, currentLocation, resolveQuestNpcTargetId, interactionLogic, triggerNarrativeIfMatching]);

  const refuseQuest = useCallback((questId: string) => {
    const quest = quests.find(q => q.id === questId);
    const prevQuestState = questStateRef.current;
    const nextState: PlayerQuestState = {
      ...prevQuestState,
      refusedQuestIdsThisTurn: Array.from(new Set([...(prevQuestState.refusedQuestIdsThisTurn || []), questId])),
    };
    questStateRef.current = nextState;
    setQuestState(nextState);
    setActiveEncounterOutcome(null);
    if (quest) {
      addLog(`You declined "${quest.title}" for now.`, 'info');
      if (quest.starterCard.refuseEffects && quest.starterCard.refuseEffects.length > 0) {
        const targetId = resolveQuestNpcTargetId(
          quest.starterCard.targetAgentId,
          quest.starterCard.npcName
        );
        interactionLogic.executeUniversalOutcome(
          { effects: quest.starterCard.refuseEffects },
          targetId,
          quest.starterCard.locationId || currentLocation.id,
          false
        );
      }
    }
  }, [quests, addLog, currentLocation.id, resolveQuestNpcTargetId, interactionLogic]);

  const focusQuestInDeck = useCallback((questId: string) => {
    const quest = quests.find((q) => q.id === questId);
    const progress = questStateRef.current.activeQuests[questId];
    setQuestState((prev) => ({
      ...prev,
      focusedQuestId: questId,
    }));
    setActiveEncounterOutcome(null);
    setUiState((prev) => ({
      ...prev,
      isQuestJournalOpen: false,
      isChronicleOpen: false,
    }));

    if (quest && progress && !progress.isCompleted) {
      const { step } = resolveCurrentQuestStep(quest, progress);
      if (step) {
        const stepLocId = resolveQuestStepLocationId(quest, step, worldNodesRef.current);
        if (stepLocId && stepLocId !== 'ANY' && stepLocId !== currentLocation.id) {
          openMapAtLocation(stepLocId);
        }
      }
    }
  }, [quests, currentLocation.id, openMapAtLocation]);

  const executeQuestStepOutcome = useCallback((
    quest: QuestDefinition,
    currentStepIdx: number,
    option: QuestStepOption,
    checkPassed: boolean,
    rollSummary?: string
  ) => {
    const currentStep = quest.steps[currentStepIdx];
    const resolution = resolveNextQuestStep(quest, currentStepIdx, option, checkPassed);
    const isNowComplete = resolution.isCompleted;
    const nextStep = !isNowComplete ? quest.steps[resolution.nextStepIndex] : null;

    const logText = checkPassed
      ? (option.resultLog || `Resolved: ${currentStep?.title || quest.title}`)
      : (option.failureLog || option.resultLog || `Struggled through ${currentStep?.title || quest.title}.`);

    const fullLog = rollSummary ? `${rollSummary} — ${logText}` : logText;
    addLog(fullLog, checkPassed ? 'info' : 'error');

    const bonusGold = isNowComplete && checkPassed ? (option.rewardBonusGold || 0) : 0;
    const bonusXp = isNowComplete && checkPassed ? (option.rewardBonusXp || 0) : 0;

    const currentPlayer = agentsRef.current[playerAgentId];
    const beforePlayerSnapshot = currentPlayer
      ? (JSON.parse(JSON.stringify(currentPlayer)) as Agent)
      : null;

    const shouldTriggerCombat =
      Boolean(option.combatEnemyId) &&
      (option.combatTriggerOn === 'FAILURE'
        ? !checkPassed
        : option.combatTriggerOn === 'SUCCESS'
          ? checkPassed
          : true);

    // Apply player deltas (reqGold cost, gold, xp, hp, reward items, plus quest completion rewards)
    if (currentPlayer) {
      let goldDelta = (checkPassed ? (option.goldDelta || 0) : 0) - (option.reqGold || 0);
      let xpDelta = checkPassed ? (option.xpDelta || 0) : Math.floor((option.xpDelta || 0) * 0.5);
      let hpDelta = checkPassed ? (option.hpDelta || 0) : -(option.failureHpLoss || 0);

      const nextInventory = [...(currentPlayer.inventory || [])];
      const addItemToBag = (itemId: string) => {
        const existingIdx = nextInventory.findIndex(i => i.itemId === itemId);
        if (existingIdx >= 0) {
          nextInventory[existingIdx] = {
            ...nextInventory[existingIdx],
            quantity: nextInventory[existingIdx].quantity + 1,
          };
        } else {
          nextInventory.push({ itemId, quantity: 1 });
        }
      };

      if (checkPassed && option.rewardItemId) {
        addItemToBag(option.rewardItemId);
      }

      if (isNowComplete) {
        goldDelta += (quest.rewards?.gold || 0) + bonusGold;
        xpDelta += (quest.rewards?.xp || 0) + bonusXp;
        (quest.rewards?.itemIds || []).forEach(id => addItemToBag(id));
      }

      const nextHp = Math.max(1, Math.min(currentPlayer.stats.maxHp, currentPlayer.stats.hp + hpDelta));
      const updatedBeforeXp: Agent = {
        ...currentPlayer,
        gold: Math.max(0, currentPlayer.gold + goldDelta),
        inventory: nextInventory,
        stats: {
          ...currentPlayer.stats,
          hp: nextHp,
        },
      };

      const { updatedAgent: leveledPlayer, levelsGained, pointsGained, skillPointsGained } = statService.grantXp(
        updatedBeforeXp,
        xpDelta
      );

      const nextMap = {
        ...agentsRef.current,
        [playerAgentId]: leveledPlayer,
      };
      agentsRef.current = nextMap;
      setAgents(nextMap);

      if (levelsGained > 0) {
        const spNote = skillPointsGained > 0 ? `, +${skillPointsGained} Skill Point${skillPointsGained === 1 ? '' : 's'}` : '';
        addLog(
          `Level Up! Reached Level ${leveledPlayer.level} (+${pointsGained} Stat Points${spNote}).`,
          'loot'
        );
        audioService.playUiSound('level_up');
        if (!shouldTriggerCombat) {
          setUiState((prevUi) => ({ ...prevUi, isLevelUpOpen: true }));
        }
      }
    }

    let nextWorldNodesSnapshot = worldNodesRef.current;
    let nextStoryFlagsAfterQuest = storyFlagsRef.current;
    let nextStandingsAfterQuest = factionStandingsRef.current;
    let nextChronicleAfterQuest = realmChronicleRef.current;
    const outcomeEffectNotes: string[] = [];
    const outcomeLogs: string[] = [fullLog];
    let launchedNarrative: NarrativeScene | null = null;

    // Apply mid-quest devastating or systemic world changes immediately when this option succeeds
    let midQuestDevastation = false;
    if (checkPassed && option.worldChanges && option.worldChanges.length > 0) {
      const midWorld = applyStoryWorldChanges(
        option.worldChanges,
        agentsRef.current,
        worldNodesRef.current,
        playerAgentId,
        {
          deadAgentIds: deadAgentIdsRef.current,
          destroyedFactionIds: destroyedFactionIdsRef.current,
          factions: factionsRef.current,
        }
      );
      nextWorldNodesSnapshot = midWorld.worldNodes;
      agentsRef.current = midWorld.agents;
      worldNodesRef.current = midWorld.worldNodes;
      deadAgentIdsRef.current = midWorld.deadAgentIds;
      destroyedFactionIdsRef.current = midWorld.destroyedFactionIds;
      setAgents(midWorld.agents);
      setWorldNodes(midWorld.worldNodes);
      setDeadAgentIds(midWorld.deadAgentIds);
      setDestroyedFactionIds(midWorld.destroyedFactionIds);

      const midFactionRes = applyFactionChangesFromWorldChanges(
        option.worldChanges,
        nextStandingsAfterQuest,
        factionsRef.current
      );
      nextStandingsAfterQuest = midFactionRes.standings;
      midWorld.destroyedFactionIds.forEach((fid) => {
        const matched = factionsRef.current.find((f) => f.id.toUpperCase() === fid.toUpperCase());
        if (matched) nextStandingsAfterQuest[matched.id] = -100;
      });
      factionStandingsRef.current = nextStandingsAfterQuest;
      setFactionStandings(nextStandingsAfterQuest);

      midWorld.logs.forEach((l) => {
        addLog(l, 'system');
        outcomeLogs.push(l);
      });
      midFactionRes.logs.forEach((l) => {
        addLog(l, 'system');
        outcomeLogs.push(l);
      });
      outcomeEffectNotes.push(...midWorld.impactNotes, ...midFactionRes.impactNotes);

      const hasDevastation = option.worldChanges.some(
        (c) =>
          c.kind === 'DESTROY_LOCATION' ||
          c.kind === 'KILL_AGENT' ||
          c.kind === 'DESTROY_FACTION'
      );
      if (hasDevastation) {
        midQuestDevastation = true;
      }
      if (hasDevastation && !isNowComplete) {
        audioService.playUiSound('catastrophe');
        nextChronicleAfterQuest = appendChronicleEntry(nextChronicleAfterQuest, {
          turn: turnCountRef.current,
          category: 'WORLD',
          title: `${quest.title}: ${currentStep?.title || 'Irreversible Reckoning'}`,
          summary: logText,
          locationId: currentStep?.locationId || currentLocation.id,
          impactNotes: Array.from(new Set([...midWorld.impactNotes, ...midFactionRes.impactNotes])),
        });
        realmChronicleRef.current = nextChronicleAfterQuest;
        setRealmChronicle(nextChronicleAfterQuest);
      }
    }

    let causedDevastation = false;
    if (isNowComplete) {
      const totalGoldReward = (quest.rewards?.gold || 0) + bonusGold;
      const totalXpReward = (quest.rewards?.xp || 0) + bonusXp;
      const completionLog = `Quest Completed: "${quest.title}"! Rewards: +${totalGoldReward} Gold, +${totalXpReward} XP.`;
      addLog(completionLog, 'loot');
      outcomeLogs.push(completionLog);

      const questWithResolvedImpact: QuestDefinition =
        checkPassed && option.worldImpactOverride
          ? { ...quest, worldImpact: option.worldImpactOverride }
          : quest;

      // Bridge Quest completion directly into live World State, Factions, Casualties, Story Flags, & Realm Chronicle
      const impactRes = applyQuestWorldImpact(
        questWithResolvedImpact,
        worldNodesRef.current,
        agentsRef.current,
        playerAgentId,
        storyFlagsRef.current,
        factionStandingsRef.current,
        factionsRef.current,
        turnCountRef.current,
        deadAgentIdsRef.current,
        destroyedFactionIdsRef.current
      );
      nextWorldNodesSnapshot = impactRes.worldNodes;
      nextStoryFlagsAfterQuest = impactRes.storyFlags;
      nextStandingsAfterQuest = impactRes.factionStandings;
      nextChronicleAfterQuest = appendChronicleEntry(
        nextChronicleAfterQuest,
        impactRes.chronicleEntry
      );

      causedDevastation = Boolean(
        impactRes.deadAgentIds.length > deadAgentIdsRef.current.length ||
        impactRes.destroyedFactionIds.length > destroyedFactionIdsRef.current.length ||
        questWithResolvedImpact.worldImpact?.worldChanges?.some(
          (c) =>
            c.kind === 'DESTROY_LOCATION' ||
            c.kind === 'KILL_AGENT' ||
            c.kind === 'DESTROY_FACTION'
        ) ||
        (checkPassed && option.worldChanges?.some(
          (c) =>
            c.kind === 'DESTROY_LOCATION' ||
            c.kind === 'KILL_AGENT' ||
            c.kind === 'DESTROY_FACTION'
        ))
      );

      agentsRef.current = impactRes.agents;
      worldNodesRef.current = nextWorldNodesSnapshot;
      storyFlagsRef.current = nextStoryFlagsAfterQuest;
      factionStandingsRef.current = nextStandingsAfterQuest;
      deadAgentIdsRef.current = impactRes.deadAgentIds;
      destroyedFactionIdsRef.current = impactRes.destroyedFactionIds;
      realmChronicleRef.current = nextChronicleAfterQuest;

      setAgents(impactRes.agents);
      setWorldNodes(nextWorldNodesSnapshot);
      setStoryFlags(nextStoryFlagsAfterQuest);
      setFactionStandings(nextStandingsAfterQuest);
      setDeadAgentIds(impactRes.deadAgentIds);
      setDestroyedFactionIds(impactRes.destroyedFactionIds);
      setRealmChronicle(nextChronicleAfterQuest);
      impactRes.logs.forEach((l) => {
        addLog(l, 'system');
        outcomeLogs.push(l);
      });
      if (impactRes.chronicleEntry.impactNotes) {
        outcomeEffectNotes.push(...impactRes.chronicleEntry.impactNotes);
      }
      audioService.playUiSound(causedDevastation ? 'catastrophe' : 'quest_complete');
      launchedNarrative = triggerNarrativeIfMatching('ON_QUEST_COMPLETE', quest.id) || null;
    }

    const prevQuestSnapshot = questStateRef.current;
    const prevProgress = prevQuestSnapshot.activeQuests[quest.id];
    const nextActiveQuests = { ...prevQuestSnapshot.activeQuests };
    const completedObjectives = [...(prevProgress?.completedObjectives || [])];
    if (currentStep?.objective && !completedObjectives.includes(currentStep.objective)) {
      completedObjectives.push(currentStep.objective);
    }

    const visitedStepIds = [...(prevProgress?.visitedStepIds || [])];
    if (currentStep?.id && !visitedStepIds.includes(currentStep.id)) {
      visitedStepIds.push(currentStep.id);
    }
    if (nextStep?.id && !visitedStepIds.includes(nextStep.id)) {
      visitedStepIds.push(nextStep.id);
    }

    const nextFlags = Array.from(
      new Set([
        ...(prevProgress?.questFlags || []),
        ...(checkPassed && option.setsQuestFlags ? option.setsQuestFlags : []),
      ])
    );

    const resolvedPathId =
      (checkPassed ? option.pathId : undefined) ||
      nextStep?.pathId ||
      prevProgress?.activePathId;
    const resolvedPathLabel =
      (checkPassed ? option.pathLabel : undefined) ||
      nextStep?.pathLabel ||
      prevProgress?.activePathLabel;

    const branchHistory = [...(prevProgress?.branchHistory || [])];
    const didBranchShift =
      Boolean(checkPassed && (option.branchTag || option.pathLabel)) &&
      (option.pathLabel !== prevProgress?.activePathLabel || Boolean(option.branchTag));
    if (didBranchShift) {
      branchHistory.push({
        turn: turnCountRef.current,
        source: currentStep?.title || quest.title,
        summary: logText,
        pathLabel: resolvedPathLabel || option.branchTag,
      });
    }

    if (isNowComplete) {
      nextActiveQuests[quest.id] = {
        ...(prevProgress || { questId: quest.id, startedAt: Date.now() }),
        currentStepIndex: currentStepIdx,
        currentStepId: currentStep?.id,
        activePathId: resolvedPathId,
        activePathLabel: resolvedPathLabel,
        visitedStepIds,
        completedObjectives,
        questFlags: nextFlags,
        branchHistory,
        endingTitle: (checkPassed ? option.endingTitle : undefined) || prevProgress?.endingTitle,
        endingSummary:
          (checkPassed ? option.endingSummary : undefined) || logText,
        lastOutcomeLog: fullLog,
        isCompleted: true,
      };
    } else {
      nextActiveQuests[quest.id] = {
        ...(prevProgress || { questId: quest.id, startedAt: Date.now() }),
        currentStepIndex: resolution.nextStepIndex,
        currentStepId: resolution.nextStepId || undefined,
        activePathId: resolvedPathId,
        activePathLabel: resolvedPathLabel,
        visitedStepIds,
        completedObjectives,
        questFlags: nextFlags,
        branchHistory,
        lastOutcomeLog: fullLog,
        isCompleted: false,
      };
    }

    const nextCompletedIds = isNowComplete
      ? Array.from(new Set([...prevQuestSnapshot.completedQuestIds, quest.id]))
      : prevQuestSnapshot.completedQuestIds;

    const nextQuestState: PlayerQuestState = {
      ...prevQuestSnapshot,
      activeQuests: nextActiveQuests,
      completedQuestIds: nextCompletedIds,
      focusedQuestId:
        isNowComplete && prevQuestSnapshot.focusedQuestId === quest.id
          ? null
          : prevQuestSnapshot.focusedQuestId,
    };
    questStateRef.current = nextQuestState;
    setQuestState(nextQuestState);
    autoSave(
      agentsRef.current,
      nextWorldNodesSnapshot,
      nextQuestState,
      undefined,
      undefined,
      nextStoryFlagsAfterQuest,
      nextStandingsAfterQuest,
      nextChronicleAfterQuest
    );

    // Execute universal world/NPC/location/audio/cinematic/quest effects for this quest choice branch (success or failure)
    const stepTargetId = resolveQuestNpcTargetId(
      currentStep?.targetAgentId,
      currentStep?.interactionType === 'NPC' ? currentStep?.targetName : undefined
    );
    const stepLocId = currentStep?.locationId || currentLocation.id;
    const branchEffects = checkPassed ? option.effects : option.failureEffects;
    if (branchEffects && branchEffects.length > 0) {
      const applied = interactionLogic.executeUniversalOutcome(
        { effects: branchEffects },
        stepTargetId,
        stepLocId,
        checkPassed
      );
      if (applied?.combinedEffectNotes?.length) {
        outcomeEffectNotes.push(...applied.combinedEffectNotes);
      }
      if (applied?.resolvedCinematic) {
        launchedNarrative = applied.resolvedCinematic;
      }
    }

    // Trigger inline combat if specified on option (respecting combatTriggerOn)
    if (shouldTriggerCombat && option.combatEnemyId) {
      setActiveEncounterOutcome(null);
      const enemyTemplateId = option.combatEnemyId;
      const allKnown = modService.getAllAgentsAndMobs();
      const baseEnemy =
        agentsRef.current[enemyTemplateId] ||
        allKnown[enemyTemplateId] ||
        (Object.values(allKnown) as Agent[]).find(a => a.type === 'MONSTER');

      if (baseEnemy) {
        const combatInstanceId = `quest_foe_${enemyTemplateId}`;
        const hydratedEnemy = statService.recalculateDerivedStats({
          ...baseEnemy,
          id: combatInstanceId,
          locationId: currentLocation.id,
          stats: {
            ...baseEnemy.stats,
            hp: baseEnemy.stats.maxHp || 24,
          },
        });
        const nextAgents = {
          ...agentsRef.current,
          [combatInstanceId]: hydratedEnemy,
        };
        agentsRef.current = nextAgents;
        setAgents(nextAgents);

        const hasCombatOutcomes =
          hasConfiguredOutcome(option.combatVictoryOutcome) ||
          hasConfiguredOutcome(option.combatDefeatOutcome) ||
          hasConfiguredOutcome(option.combatFleeOutcome);
        const combatOutcomeTargetId =
          stepTargetId !== playerAgentId
            ? stepTargetId
            : agentsRef.current[enemyTemplateId]
              ? enemyTemplateId
              : combatInstanceId;

        startCombatWithTransition(
          [combatInstanceId],
          [],
          undefined,
          hasCombatOutcomes
            ? {
                targetId: combatOutcomeTargetId,
                locationId: stepLocId,
                outcomes: {
                  victoryOutcome: option.combatVictoryOutcome,
                  defeatOutcome: option.combatDefeatOutcome,
                  fleeOutcome: option.combatFleeOutcome,
                },
              }
            : undefined
        );
      }
      return;
    }

    // Unified non-combat module triggers & cutscenes on Quest step choices (Trade, Alchemy, Cutscene, Skill Tree, Level Up, Lore, Spellbook, Inventory, Journal, Map, Camp Rest)
    const shouldFireModuleTrigger =
      Boolean(option.trigger || option.cutsceneId) &&
      (option.triggerOn === 'FAILURE'
        ? !checkPassed
        : option.triggerOn === 'ALWAYS'
          ? true
          : checkPassed);

    if (shouldFireModuleTrigger) {
      const effectiveTrigger = option.trigger || (option.cutsceneId ? 'CUTSCENE' : undefined);
      const stepTargetAgent =
        (stepTargetId !== playerAgentId ? agentsRef.current[stepTargetId] : undefined) ||
        agentsRef.current[option.tradePartnerId || ''];
      const dispatched = resolveModuleTrigger({
        trigger: effectiveTrigger,
        targetAgent: stepTargetAgent,
        agentsMap: agentsRef.current,
        itemsCatalog: modService.getMergedItems(),
        narratives: narrativesRef.current,
        tradePartnerId: option.tradePartnerId,
        cutsceneId: option.cutsceneId,
        loreItemId: option.loreItemId,
        loreTitle: option.loreTitle,
        loreText: option.loreText,
      });

      if (dispatched.kind === 'TRADE') {
        setActiveEncounterOutcome(null);
        if (dispatched.tradePartnerId) {
          setActiveTradePartnerId(dispatched.tradePartnerId);
          setUiState((prev) => ({ ...prev, isTradeOpen: true }));
          return;
        }
      } else if (dispatched.kind === 'CUTSCENE') {
        if (!launchedNarrative && dispatched.narrativeScene) {
          launchedNarrative = dispatched.narrativeScene;
          markNarrativeSeenAndOpen(dispatched.narrativeScene);
          setActiveEncounterOutcome(null);
          return;
        }
      } else if (dispatched.kind === 'LORE') {
        if (dispatched.loreItem) {
          setActiveEncounterOutcome(null);
          openLoreItem(dispatched.loreItem);
          return;
        }
      } else if (dispatched.kind === 'CAMP_REST') {
        setActiveEncounterOutcome(null);
        handleCampRestRef.current?.();
        return;
      } else if (dispatched.uiPatch) {
        setActiveEncounterOutcome(null);
        setUiState((prev) => ({ ...prev, ...dispatched.uiPatch }));
        return;
      }
    }

    // Show full-screen reflective interlude on quest completion or major chapter shift, or native EncounterOutcomeCard for smaller beats
    if (!launchedNarrative && beforePlayerSnapshot) {
      const afterPlayerSnapshot = agentsRef.current[playerAgentId] || beforePlayerSnapshot;
      const resolvedLoc =
        worldNodesRef.current[afterPlayerSnapshot.locationId || ''] ||
        currentLocation;

      if (isNowComplete) {
        setActiveEncounterOutcome(null);
        if (quest.id === PROLOGUE_QUEST_ID) {
          const unlockedRegionCount = (Object.values(worldNodesRef.current) as WorldNode[]).filter(
            (n) => !n.isLocked
          ).length;
          setActiveTransition(
            buildRealmUnlockTransition({
              location: resolvedLoc,
              unlockedCount: unlockedRegionCount,
              player: afterPlayerSnapshot,
              speed: gameSettingsRef.current.diceSpeed || 'normal',
            })
          );
        } else {
          setActiveTransition(
            buildQuestCompleteTransition({
              quest,
              endingTitle: checkPassed ? option.endingTitle : undefined,
              summaryText: (checkPassed ? option.endingSummary : undefined) || logText,
              consequenceNotes: Array.from(new Set(outcomeEffectNotes)),
              location: resolvedLoc,
              player: afterPlayerSnapshot,
              isDevastating: causedDevastation,
              portraitIcon: currentStep?.icon || quest.starterCard.icon,
              portraitAlt: currentStep?.targetName || quest.title,
              speed: gameSettingsRef.current.diceSpeed || 'normal',
            })
          );
        }
        return;
      }

      if (nextStep) {
        const nextStepLocId = resolveQuestStepLocationId(
          quest,
          nextStep,
          worldNodesRef.current
        );
        const nextStepLoc =
          nextStepLocId && nextStepLocId !== 'ANY'
            ? worldNodesRef.current[nextStepLocId]
            : undefined;
        const isMovingRegion =
          Boolean(nextStepLoc) && nextStepLoc!.id !== resolvedLoc.id;

        if (isMovingRegion || didBranchShift || midQuestDevastation) {
          setActiveEncounterOutcome(null);
          setActiveTransition(
            buildQuestChapterTransition({
              quest,
              completedStepTitle: currentStep?.title,
              nextStep,
              currentLocation: resolvedLoc,
              nextStepLocation: nextStepLoc,
              summaryText: logText,
              consequenceNotes: Array.from(new Set(outcomeEffectNotes)),
              pathLabel: resolvedPathLabel,
              isDevastating: midQuestDevastation,
              player: afterPlayerSnapshot,
              portraitIcon: nextStep.icon || currentStep?.icon || quest.starterCard.icon,
              portraitAlt: nextStep.targetName || quest.title,
              speed: gameSettingsRef.current.diceSpeed || 'normal',
            })
          );
          return;
        }
      }

      const targetForReport: Agent =
        (stepTargetId !== playerAgentId && agentsRef.current[stepTargetId]) || {
          ...beforePlayerSnapshot,
          id: `quest_speaker_${quest.id}_${currentStep?.id || currentStepIdx}`,
          name: currentStep?.targetName || quest.title,
          icon: currentStep?.icon || quest.starterCard.icon || 'elder.png',
        };

      if (nextStep) {
        const nextStepLocId = resolveQuestStepLocationId(
          quest,
          nextStep,
          worldNodesRef.current
        );
        if (nextStepLocId && nextStepLocId !== 'ANY' && nextStepLocId !== currentLocation.id) {
          const destName = worldNodesRef.current[nextStepLocId]?.name || nextStepLocId;
          outcomeEffectNotes.unshift(`Next Chapter · Travel to ${destName}: ${nextStep.title}`);
        } else {
          outcomeEffectNotes.unshift(`Next Chapter in Deck · ${nextStep.title}`);
        }
      }

      setActiveEncounterOutcome(
        buildEncounterOutcomeReport({
          beforePlayer: beforePlayerSnapshot,
          afterPlayer: afterPlayerSnapshot,
          targetAgent: targetForReport,
          actionLabel: option.label,
          outcomeTitle: `${quest.title} · ${currentStep?.title || 'Chapter Resolved'}`,
          outcomeDisplayMode: option.outcomeDisplayMode,
          customOutcomeText:
            option.outcomeDisplayMode === 'CUSTOM' && option.customOutcomeText?.trim()
              ? option.customOutcomeText
              : logText,
          effectNotes: Array.from(new Set(outcomeEffectNotes)),
          logs: outcomeLogs,
          rollSummary,
          success: checkPassed,
          itemsCatalog: modService.getMergedItems(),
        })
      );
    }
  }, [playerAgentId, addLog, autoSave, currentLocation, startCombatWithTransition, interactionLogic, resolveQuestNpcTargetId, triggerNarrativeIfMatching, markNarrativeSeenAndOpen, openLoreItem]);

  const handleQuestStepOption = useCallback((questId: string, option: QuestStepOption) => {
    const quest = quests.find(q => q.id === questId);
    if (!quest) return;

    if (playerAgent) {
      if (option.reqGold && playerAgent.gold < option.reqGold) {
        addLog(`Requires ${option.reqGold} Gold to choose "${option.label}".`, 'error');
        audioService.playUiSound('error');
        return;
      }
      if (
        option.reqItemId &&
        !playerAgent.inventory.some((i) => i.itemId === option.reqItemId && i.quantity > 0)
      ) {
        const itemsCatalog = modService.getMergedItems();
        const reqName = itemsCatalog[option.reqItemId]?.name || option.reqItemId;
        addLog(`Requires ${reqName} to choose "${option.label}".`, 'error');
        audioService.playUiSound('error');
        return;
      }
    }

    const progress = questState.activeQuests[questId];
    const { stepIndex: currentStepIdx } = resolveCurrentQuestStep(quest, progress);

    if (option.isCheck && option.checkAttribute && option.difficultyClass && playerAgent) {
      const attrKey = option.checkAttribute;
      const attrVal = playerAgent.stats[attrKey] || 10;
      const mod = Math.floor((attrVal - 10) / 2);
      const dc = option.difficultyClass;
      const sign = mod >= 0 ? `+${mod}` : `${mod}`;

      setDiceRollRequest({
        id: `quest_${questId}_${option.id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: `${option.label} · ${attrKey.toUpperCase()} Check`,
        subtitle: quest.title,
        attribute: attrKey.toUpperCase(),
        minRoll: 1,
        maxRoll: 20,
        rangeLabel: '1-20',
        modifier: mod,
        dc,
        targetLabel: 'DC',
        onComplete: (d20: number, total: number) => {
          setDiceRollRequest(null);
          const passed = d20 === 20 || (d20 !== 1 && total >= dc);
          const summary = `[${attrKey.toUpperCase()} Check (1-20): Rolled ${d20}${sign} = ${total} vs DC ${dc} · ${
            passed ? 'SUCCESS' : 'FAILED'
          }]`;
          executeQuestStepOutcome(quest, currentStepIdx, option, passed, summary);
        },
      });
      return;
    }

    executeQuestStepOutcome(quest, currentStepIdx, option, true);
  }, [quests, questState.activeQuests, playerAgent, executeQuestStepOutcome, addLog]);

  const clearFocusedMapLocation = useCallback(() => {
    setFocusedMapLocationId(null);
  }, []);

  const handlePassTurnWithQuestRefresh = useCallback((_skipEvent?: boolean) => {
    const prevTurn = turnCountRef.current;
    setActiveEncounterOutcome(null);
    setQuestState(prev => ({
      ...prev,
      refusedQuestIdsThisTurn: [],
    }));
    const res = turnLogic.handlePassTurn();
    const updatedLoc =
      (res?.nextNodes && res.nextNodes[currentLocation.id]) || currentLocation;
    const updatedPlayer =
      (res?.nextAgents && res.nextAgents[playerAgentId]) || agentsRef.current[playerAgentId];
    setActiveTransition(
      buildTurnPassTransition({
        location: updatedLoc,
        fromTurn: prevTurn,
        toTurn: res?.nextTurnCount ?? prevTurn + 1,
        worldNotes: res?.turnLogs || [],
        player: updatedPlayer,
        speed: gameSettingsRef.current.diceSpeed || 'normal',
      })
    );
  }, [turnLogic, currentLocation, playerAgentId]);

  const handleCampRest = useCallback(() => {
    const restResult = turnLogic.handleCampRest();
    if (!restResult) return;
    setQuestState(prev => ({
      ...prev,
      refusedQuestIdsThisTurn: [],
    }));
    setActiveEncounterOutcome(null);
    setActiveTransition(
      buildCampRestTransition({
        location: restResult.location || currentLocation,
        beforePlayer: restResult.beforePlayer,
        afterPlayer: restResult.afterPlayer,
        turnCount: restResult.nextTurnCount,
        worldNotes: restResult.worldLogs,
        speed: gameSettingsRef.current.diceSpeed || 'normal',
      })
    );
  }, [turnLogic, currentLocation]);

  handleCampRestRef.current = handleCampRest;

  const clearEncounterOutcome = useCallback(() => {
    setActiveEncounterOutcome(null);
  }, []);

  const dismissTransition = useCallback(() => {
    setActiveTransition(null);
  }, []);

  const handleRevive = () => {
    const currentPlayer = agentsRef.current[playerAgentId];
    if (currentPlayer && currentPlayer.gold >= 10) {
      const nextAgents = {
        ...agentsRef.current,
        [playerAgentId]: {
          ...currentPlayer,
          gold: Math.max(0, currentPlayer.gold - 10),
          stats: { ...currentPlayer.stats, hp: currentPlayer.stats.maxHp }
        }
      };
      agentsRef.current = nextAgents;
      setAgents(nextAgents);
      addLog("The divinity accepts your tribute. You are revived.", 'system');
      autoSave(nextAgents, worldNodesRef.current);
    }
  };

  const handleUpgradeStat = useCallback((attribute: Attribute) => {
    const currentPlayer = agentsRef.current[playerAgentId];
    if (!currentPlayer) return;

    const { updatedAgent, applied } = statService.upgradeAttribute(currentPlayer, attribute);
    if (!applied) return;

    const nextAgents = {
      ...agentsRef.current,
      [playerAgentId]: updatedAgent,
    };
    agentsRef.current = nextAgents;
    setAgents(nextAgents);
    autoSave(nextAgents, worldNodes);
    audioService.playUiSound('success');
    addLog(`Upgraded ${attribute.toUpperCase()} to ${updatedAgent.stats[attribute]}.`, 'loot');
  }, [playerAgentId, worldNodes, autoSave, addLog]);

  const handleUpgradeSkillNode = useCallback(
    (nodeId: string, paymentMethod: SkillUpgradePaymentMethod): SkillUpgradeResult => {
      const currentPlayer = agentsRef.current[playerAgentId];
      if (!currentPlayer) {
        return {
          applied: false,
          updatedAgent: INITIAL_PLAYER,
          newRank: 0,
          consumedSummary: [],
          grantedSummary: [],
          error: 'Hero not loaded.',
        };
      }

      const activeTree = modService.getMergedSkillTree();
      const result = applySkillNodeUpgrade(currentPlayer, activeTree, nodeId, paymentMethod, {
        itemsCatalog: ITEM_DEFINITIONS,
        spellsCatalog: SPELLS,
        abilitiesCatalog: ABILITIES,
      });

      if (!result.applied) {
        return result;
      }

      const prevMaxHp = currentPlayer.stats.maxHp;
      const prevMaxMana = currentPlayer.stats.maxMana;
      const prevMaxSta = currentPlayer.stats.maxStamina;
      const recalculated = statService.recalculateDerivedStats(
        result.updatedAgent,
        ITEM_DEFINITIONS,
        activeTree
      );

      if (recalculated.stats.maxHp > prevMaxHp) {
        recalculated.stats.hp = Math.min(
          recalculated.stats.maxHp,
          recalculated.stats.hp + (recalculated.stats.maxHp - prevMaxHp)
        );
      }
      if (recalculated.stats.maxMana > prevMaxMana) {
        recalculated.stats.mana = Math.min(
          recalculated.stats.maxMana,
          recalculated.stats.mana + (recalculated.stats.maxMana - prevMaxMana)
        );
      }
      if (recalculated.stats.maxStamina > prevMaxSta) {
        recalculated.stats.stamina = Math.min(
          recalculated.stats.maxStamina,
          recalculated.stats.stamina + (recalculated.stats.maxStamina - prevMaxSta)
        );
      }

      const nextAgents = {
        ...agentsRef.current,
        [playerAgentId]: recalculated,
      };
      agentsRef.current = nextAgents;
      setAgents(nextAgents);

      if (result.storyFlagGranted && !storyFlagsRef.current.includes(result.storyFlagGranted)) {
        const nextFlags = [...storyFlagsRef.current, result.storyFlagGranted];
        storyFlagsRef.current = nextFlags;
        setStoryFlags(nextFlags);
      }

      const nodeTitle = activeTree.nodes.find((n) => n.id === nodeId)?.title || nodeId;
      const costText = result.consumedSummary.length > 0 ? ` (${result.consumedSummary.join(' + ')})` : '';
      const grantText = result.grantedSummary.length > 0 ? ` — ${result.grantedSummary.join(', ')}` : '';
      addLog(`Skill Unlocked: ${nodeTitle} Rank ${result.newRank}${costText}${grantText}.`, 'loot');
      audioService.playUiSound('success');
      autoSave(nextAgents, worldNodesRef.current);

      return { ...result, updatedAgent: recalculated };
    },
    [playerAgentId, addLog, autoSave]
  );

  const claimIntroGear = useCallback(
    (gear: IntroGearGrant, bonusConsumables?: IntroConsumableGrant[]) => {
      const currentPlayer = agentsRef.current[playerAgentId];
      if (!currentPlayer) return;

      const updatedHero = applyIntroGearGrantsToAgent(
        currentPlayer,
        { gear: [gear], consumables: bonusConsumables },
        ITEM_DEFINITIONS
      );

      const nextAgents = {
        ...agentsRef.current,
        [playerAgentId]: updatedHero,
      };
      agentsRef.current = nextAgents;
      setAgents(nextAgents);
      autoSave(nextAgents, worldNodesRef.current);
      addLog(`Claimed & equipped ${gear.displayName}.`, 'loot');
    },
    [playerAgentId, autoSave, addLog]
  );

  const openIntroReplay = useCallback(() => {
    const nodes = worldNodesRef.current;
    const currentAgents = agentsRef.current;
    const hero = currentAgents[playerAgentId];
    const startId = nodes[PROLOGUE_START_LOCATION_ID]
      ? PROLOGUE_START_LOCATION_ID
      : (Object.values(nodes) as WorldNode[]).find((n) => n?.isPrologueZone)?.id;

    if (startId && hero) {
      const nextNodes: Record<string, WorldNode> = {};
      (Object.entries(nodes) as [string, WorldNode][]).forEach(([id, node]) => {
        const cleaned = (node.presentAgentIds || []).filter((aid) => aid !== playerAgentId);
        nextNodes[id] = {
          ...node,
          presentAgentIds: id === startId ? [playerAgentId, ...cleaned] : cleaned,
        };
      });
      const nextAgents = {
        ...currentAgents,
        [playerAgentId]: {
          ...hero,
          locationId: startId,
        },
      };
      worldNodesRef.current = nextNodes;
      agentsRef.current = nextAgents;
      setWorldNodes(nextNodes);
      setAgents(nextAgents);

      const prologueQuest =
        quests.find((q) => q.id === PROLOGUE_QUEST_ID) ||
        quests.find((q) => Boolean(nextNodes[q.starterCard?.locationId || '']?.isPrologueZone));
      if (prologueQuest && prologueQuest.steps.length > 0) {
        const firstStep = prologueQuest.steps[0];
        const prevQs = questStateRef.current;
        const nextQs: PlayerQuestState = {
          ...prevQs,
          completedQuestIds: prevQs.completedQuestIds.filter((id) => id !== prologueQuest.id),
          activeQuests: {
            ...prevQs.activeQuests,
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
              lastOutcomeLog: `Replaying prologue: "${prologueQuest.title}"`,
              isCompleted: false,
            },
          },
          focusedQuestId: prologueQuest.id,
        };
        questStateRef.current = nextQs;
        setQuestState(nextQs);
        autoSave(nextAgents, nextNodes, nextQs);
      } else {
        autoSave(nextAgents, nextNodes);
      }

      setActiveEncounterOutcome(null);
      addLog(`Returned to ${nextNodes[startId].name} to play the Border Prologue.`, 'system');
      audioService.playUiSound('discovery');
    }

    setUiState((prev) => ({
      ...prev,
      isTutorialsOpen: false,
      isSettingsOpen: false,
      isMapOpen: false,
      isIntroOpen: false,
    }));
  }, [playerAgentId, quests, autoSave, addLog]);

  const skipPrologueAndUnlockRealm = useCallback(() => {
    const unlocked = unlockEntireRealm(
      worldNodesRef.current,
      agentsRef.current,
      playerAgentId,
      storyFlagsRef.current,
      { teleportToCrossroads: true }
    );

    const prevQs = questStateRef.current;
    const nextActive = { ...prevQs.activeQuests };
    const nextCompleted = [...prevQs.completedQuestIds];
    if (nextActive[PROLOGUE_QUEST_ID]) {
      delete nextActive[PROLOGUE_QUEST_ID];
      if (!nextCompleted.includes(PROLOGUE_QUEST_ID)) {
        nextCompleted.push(PROLOGUE_QUEST_ID);
      }
    }
    const nextQs: PlayerQuestState = {
      ...prevQs,
      activeQuests: nextActive,
      completedQuestIds: nextCompleted,
      focusedQuestId: prevQs.focusedQuestId === PROLOGUE_QUEST_ID ? null : prevQs.focusedQuestId,
    };

    const nextChronicle = appendChronicleEntry(realmChronicleRef.current, {
      id: `prologue_unlock_${Date.now()}`,
      turn: turnCountRef.current,
      title: 'Southgate Unbarred — Tymeria Opens',
      summary:
        'You bypassed the border blockade and rode straight into The Crossroads. All regions, cities, and factions of Tymeria are now open.',
      category: 'WORLD',
      locationId: 'crossroads',
      impactNotes: [`Unlocked ${unlocked.unlockedCount} regions across the Realm Map`],
    });

    worldNodesRef.current = unlocked.worldNodes;
    agentsRef.current = unlocked.agents;
    storyFlagsRef.current = unlocked.storyFlags;
    questStateRef.current = nextQs;
    realmChronicleRef.current = nextChronicle;

    setWorldNodes(unlocked.worldNodes);
    setAgents(unlocked.agents);
    setStoryFlags(unlocked.storyFlags);
    setQuestState(nextQs);
    setRealmChronicle(nextChronicle);
    setActiveEncounterOutcome(null);

    audioService.playUiSound('discovery');
    addLog(
      'Border blockade bypassed — The Crossroads and all regions of Tymeria are now unlocked!',
      'system'
    );
    autoSave(unlocked.agents, unlocked.worldNodes, nextQs);
    const unlockedNarrative = triggerNarrativeIfMatching('ON_NEW_GAME');
    if (!unlockedNarrative) {
      const destNode =
        unlocked.worldNodes[unlocked.agents[playerAgentId]?.locationId || 'crossroads'] ||
        unlocked.worldNodes['crossroads'] ||
        currentLocation;
      setActiveTransition(
        buildRealmUnlockTransition({
          location: destNode,
          unlockedCount: unlocked.unlockedCount,
          player: unlocked.agents[playerAgentId],
          speed: gameSettingsRef.current.diceSpeed || 'normal',
        })
      );
    }
  }, [playerAgentId, autoSave, addLog, triggerNarrativeIfMatching, currentLocation]);

  const completeIntro = useCallback(
    (payload?: IntroCompletionPayload) => {
      const resolvedMode = payload?.mode || introMode;
      hasSeenIntroRef.current = true;

      if (resolvedMode === 'NEW_GAME') {
        const currentCfg = modService.getIntroSequenceConfig();
        const currentPlayer = agentsRef.current[playerAgentId];
        let nextAgents = agentsRef.current;

        if (currentPlayer) {
          const allGrants = collectAllIntroGearGrants(currentCfg);
          const reconciledHero = applyIntroGearGrantsToAgent(
            currentPlayer,
            allGrants,
            ITEM_DEFINITIONS,
            payload?.claimedGearIds || [],
            Boolean(payload?.consumablesClaimed)
          );
          nextAgents = {
            ...agentsRef.current,
            [playerAgentId]: reconciledHero,
          };
          agentsRef.current = nextAgents;
          setAgents(nextAgents);
        }

        const entryText = (payload?.chronicleEntry || currentCfg.stages.signalClimax.chronicleEntry || '').trim();
        if (entryText) {
          const updatedChronicle = appendChronicleEntry(realmChronicleRef.current, {
            id: `intro_prologue_${Date.now()}`,
            turn: turnCountRef.current,
            title: currentCfg.stages.signalClimax.signalIgnitedTitle || 'Prologue Completed',
            summary: entryText,
            category: 'WORLD',
          });
          realmChronicleRef.current = updatedChronicle;
          setRealmChronicle(updatedChronicle);
          addLog(entryText, 'system');
        }

        setUiState((prev) => ({ ...prev, isIntroOpen: false }));
        autoSave(nextAgents, worldNodesRef.current);
        triggerNarrativeIfMatching('ON_NEW_GAME');
      } else {
        setUiState((prev) => ({ ...prev, isIntroOpen: false }));
      }
    },
    [introMode, playerAgentId, autoSave, addLog, triggerNarrativeIfMatching]
  );

  // --- INIT & CORE ---

  const initGame = useCallback((characterDraft?: CharacterDraft) => {
      let hydratedAgents = buildHydratedInitialAgents();
      const mergedNodes = modService.getMergedWorldNodes();
      const mergedQuests = modService.getMergedQuests();
      const mergedFactions = modService.getMergedFactions();
      const mergedNarratives = modService.getMergedNarratives();
      let initialStandings = createInitialFactionStandings(mergedFactions);

      if (characterDraft) {
        const customPlayer = buildCustomPlayerAgent(characterDraft);
        hydratedAgents = {
          ...hydratedAgents,
          [INITIAL_PLAYER.id]: customPlayer,
        };
        const impacted = applyOriginWorldImpacts(characterDraft, hydratedAgents, initialStandings);
        hydratedAgents = impacted.agents;
        initialStandings = impacted.factionStandings;
      }

      const mergedSkillTree = modService.getMergedSkillTree();
      if (hydratedAgents[INITIAL_PLAYER.id]) {
        const startHero = hydratedAgents[INITIAL_PLAYER.id];
        const startingSp = mergedSkillTree.allowSkillPointUpgrade
          ? mergedSkillTree.startingSkillPoints
          : 0;
        hydratedAgents[INITIAL_PLAYER.id] = {
          ...startHero,
          skillPoints: startHero.skillPoints !== undefined ? startHero.skillPoints : startingSp,
          skillTreeRanks: startHero.skillTreeRanks || {},
        };
      }

      const initialChronicle = createInitialRealmChronicle();
      const activeHero = hydratedAgents[INITIAL_PLAYER.id];
      const welcomeMessage = characterDraft
        ? `Welcome to Side Story, ${activeHero.name} the ${getClassPreset(characterDraft.classId).name} (${getOriginPreset(characterDraft.originId).name}). The story begins.`
        : "Welcome to Side Story. The world awaits.";
      const welcomeLogs: GameLogEntry[] = [
        { id: 'init_welcome', timestamp: Date.now(), message: welcomeMessage, type: 'system' },
      ];
      agentsRef.current = hydratedAgents;
      worldNodesRef.current = mergedNodes;
      factionsRef.current = mergedFactions;
      factionStandingsRef.current = initialStandings;
      deadAgentIdsRef.current = [];
      destroyedFactionIdsRef.current = [];
      worldVariablesRef.current = {};
      realmChronicleRef.current = initialChronicle;
      narrativesRef.current = mergedNarratives;
      seenNarrativeIdsRef.current = [];
      storyFlagsRef.current = [];
      setAgents(hydratedAgents);
      setWorldNodes(mergedNodes);
      setQuests(mergedQuests);
      setSkillTree(mergedSkillTree);
      setStoryFlags([]);
      setFactions(mergedFactions);
      setFactionStandings(initialStandings);
      setDeadAgentIds([]);
      setDestroyedFactionIds([]);
      setWorldVariables({});
      setRealmChronicle(initialChronicle);
      setNarratives(mergedNarratives);
      setSeenNarrativeIds([]);
      setActiveNarrative(null);
      setQuestState({ ...DEFAULT_QUEST_STATE });
      setFocusedMapLocationId(null);
      setPlayerAgentId(INITIAL_PLAYER.id);
      setLogs(welcomeLogs);
      setActiveEncounterOutcome(null);
      return { hydratedAgents, mergedNodes, mergedQuests, welcomeLogs, initialStandings, initialChronicle };
  }, []);

  const reloadMods = useCallback(() => {
      modService.syncRuntimeRegistries();
      const mergedAgents = modService.getAllAgentsAndMobs();
      const hydratedAgents: Record<string, Agent> = {};
      Object.keys(mergedAgents).forEach(key => {
        const recalculated = statService.recalculateDerivedStats(mergedAgents[key]);
        hydratedAgents[key] = {
          ...recalculated,
          variables: normalizeAgentVariables(recalculated),
        };
      });
      const mergedNodes = modService.getMergedWorldNodes();
      const mergedQuests = modService.getMergedQuests();
      const mergedFactions = modService.getMergedFactions();
      const mergedNarratives = modService.getMergedNarratives();
      const syncedStandings = normalizeFactionStandings(factionStandingsRef.current, mergedFactions);

      factionsRef.current = mergedFactions;
      factionStandingsRef.current = syncedStandings;
      narrativesRef.current = mergedNarratives;
      setAgents(hydratedAgents);
      setWorldNodes(mergedNodes);
      setCustomBackgrounds(modService.getCustomBackgrounds());
      setQuests(mergedQuests);
      setFactions(mergedFactions);
      setFactionStandings(syncedStandings);
      setNarratives(mergedNarratives);
      setIntroConfig(modService.getIntroSequenceConfig());
      setSkillTree(modService.getMergedSkillTree());
  }, []);

  const applyLoadedSave = useCallback((saved: SaveData, targetProfileId: SaveProfileId) => {
    const baselineAgents = modService.getAllAgentsAndMobs();
    const mergedFactions = modService.getMergedFactions();
    const normalizedAgents: Record<string, Agent> = {};
    Object.entries(saved.agents).forEach(([id, ag]) => {
      const base = baselineAgents[id];
      const mergedAgent: Agent = base
        ? {
            ...ag,
            type: base.type === 'RESOURCE_NPC' ? 'RESOURCE_NPC' : ag.type,
            resourceConfig: ag.resourceConfig || base.resourceConfig,
            dialogues: Array.isArray(ag.dialogues) && ag.dialogues.length > 0 ? ag.dialogues : base.dialogues,
          }
        : ag;
      if (id === saved.playerAgentId && Array.isArray(mergedAgent.inventory)) {
        const hasNotebook = mergedAgent.inventory.some((i) => i.itemId === 'weathered_notebook');
        if (!hasNotebook) {
          mergedAgent.inventory = [
            { itemId: 'weathered_notebook', quantity: 1 },
            ...mergedAgent.inventory,
          ];
        }
      }
      const recalc = statService.recalculateDerivedStats(mergedAgent);
      normalizedAgents[id] = {
        ...recalc,
        variables: normalizeAgentVariables({
          ...recalc,
          variables: {
            ...(base?.variables || {}),
            ...(recalc.variables || {}),
          },
        }),
      };
    });
    const nextQuestState: PlayerQuestState = {
      ...DEFAULT_QUEST_STATE,
      ...(saved.questState || {}),
    };
    const legacyStoryFlags = (saved as unknown as { storyTreeState?: { storyFlags?: string[] } })
      .storyTreeState?.storyFlags;
    const nextStoryFlags: string[] = Array.isArray(saved.storyFlags)
      ? [...saved.storyFlags]
      : Array.isArray(legacyStoryFlags)
        ? [...legacyStoryFlags]
        : [];
    const nextStandings = normalizeFactionStandings(saved.factionStandings, mergedFactions);
    const nextDeadAgentIds = Array.from(
      new Set([
        ...(Array.isArray(saved.deadAgentIds) ? saved.deadAgentIds : []),
        ...Object.values(normalizedAgents)
          .filter((a) => a.isDead)
          .map((a) => a.id),
      ])
    );
    const nextDestroyedFactionIds = Array.isArray(saved.destroyedFactionIds)
      ? [...saved.destroyedFactionIds]
      : [];
    const nextWorldVars = { ...(saved.worldVariables || {}) };
    const nextChronicle =
      Array.isArray(saved.realmChronicle) && saved.realmChronicle.length > 0
        ? saved.realmChronicle
        : createInitialRealmChronicle();
    const mergedNarratives = modService.getMergedNarratives();
    const nextSeenNarratives = Array.isArray(saved.seenNarrativeIds) ? [...saved.seenNarrativeIds] : [];
    const nextTurnCount = saved.turnCount || 0;
    const nextLastGathered = { ...(saved.resourceNpcLastGatheredTurn || {}) };
    const hydratedWorldNodes = applyPackWorldNodeOverlay(
      saved.worldNodes,
      assetService.getPackAssetTheme()
    );
    agentsRef.current = normalizedAgents;
    worldNodesRef.current = hydratedWorldNodes;
    questStateRef.current = nextQuestState;
    storyFlagsRef.current = nextStoryFlags;
    factionsRef.current = mergedFactions;
    factionStandingsRef.current = nextStandings;
    deadAgentIdsRef.current = nextDeadAgentIds;
    destroyedFactionIdsRef.current = nextDestroyedFactionIds;
    worldVariablesRef.current = nextWorldVars;
    realmChronicleRef.current = nextChronicle;
    narrativesRef.current = mergedNarratives;
    seenNarrativeIdsRef.current = nextSeenNarratives;
    logsRef.current = saved.logs;
    turnCountRef.current = nextTurnCount;
    resourceNpcLastGatheredTurnRef.current = nextLastGathered;
    setActiveProfileId(targetProfileId);
    activeProfileIdRef.current = targetProfileId;
    storageService.setActiveProfileId(targetProfileId);
    setAgents(normalizedAgents);
    setWorldNodes(hydratedWorldNodes);
    setLogs(saved.logs);
    setPlayerAgentId(saved.playerAgentId);
    setCombatState(saved.combatState);
    const persistedGlobal = storageService.loadGlobalSettings();
    setGameSettings((prev) => ({
      ...prev,
      diceSpeed: 'normal',
      masterVolume: 85,
      sfxVolume: 80,
      musicVolume: 72,
      ambientVolume: 70,
      isSfxMuted: false,
      isMusicMuted: false,
      isAmbientMuted: false,
      ambientEnvironmentsEnabled: true,
      ambientCadence: 'auto',
      combatDucking: true,
      fontFamily: 'pixel',
      ...(saved.gameSettings || {}),
      ...(persistedGlobal || {}),
    }));
    setTurnCount(nextTurnCount);
    setResourceNpcLastGatheredTurn(nextLastGathered);
    setActiveEvent(null);
    setActiveEncounterOutcome(null);
    setActiveNarrative(null);
    setActiveTransition(null);
    setActiveTradePartnerId(null);
    setQuests(modService.getMergedQuests());
    setSkillTree(modService.getMergedSkillTree());
    setFactions(mergedFactions);
    setFactionStandings(nextStandings);
    setDeadAgentIds(nextDeadAgentIds);
    setDestroyedFactionIds(nextDestroyedFactionIds);
    setWorldVariables(nextWorldVars);
    setRealmChronicle(nextChronicle);
    setNarratives(mergedNarratives);
    setSeenNarrativeIds(nextSeenNarratives);
    const hasSeenIntro = saved.hasSeenIntro !== false;
    hasSeenIntroRef.current = hasSeenIntro;
    setQuestState(nextQuestState);
    setStoryFlags(nextStoryFlags);
    setFocusedMapLocationId(null);
    setUiState({
      isMapOpen: false,
      isInventoryOpen: false,
      isHeroOpen: false,
      isSettingsOpen: false,
      isSpellBookOpen: false,
      isTradeOpen: false,
      isCombatOpen: Boolean(saved.combatState?.isActive),
      isAlchemyOpen: false,
      isQuestJournalOpen: false,
      isChronicleOpen: false,
      isLevelUpOpen: false,
      isTutorialsOpen: false,
      isIntroOpen: false,
    });
  }, []);

  useEffect(() => {
    const activeEntry = storyPackLibraryService.bootstrapSync();
    setActiveStoryPack(activeEntry.manifest);
    modService.syncRuntimeRegistries();
    const initialProfileId = storageService.getActiveProfileId();
    setActiveProfileId(initialProfileId);
    activeProfileIdRef.current = initialProfileId;
    const saved = storageService.loadGame(initialProfileId);
    if (saved && saved.agents && Object.keys(saved.agents).length > 0) {
      applyLoadedSave(saved, initialProfileId);
    } else {
      initGame();
    }
    if (typeof window !== 'undefined') {
      const tradeParam = new URLSearchParams(window.location.search).get('trade');
      if (tradeParam) {
        const partnerId = tradeParam === '1' ? 'npc_merchant_eldric' : tradeParam;
        setActiveTradePartnerId(partnerId);
        setUiState((prev) => ({ ...prev, isTradeOpen: true, isIntroOpen: false }));
      }
    }
    setIsLoading(false);
    return storyPackLibraryService.subscribe(() => {
      setActiveStoryPack(storyPackLibraryService.getActivePack().manifest);
      setPackVersion((v) => v + 1);
    });
  }, [initGame, applyLoadedSave]);

  const hydrateCurrentPackState = useCallback(() => {
    modService.syncRuntimeRegistries();
    const nextEntry = storyPackLibraryService.getActivePack();
    setActiveStoryPack(nextEntry.manifest);
    const nextProfileId = storageService.getActiveProfileId();
    setActiveProfileId(nextProfileId);
    activeProfileIdRef.current = nextProfileId;

    const saved = storageService.loadGame(nextProfileId);
    if (saved && saved.agents && Object.keys(saved.agents).length > 0) {
      applyLoadedSave(saved, nextProfileId);
    } else {
      initGame();
      const emptyCombat: CombatState = {
        isActive: false,
        opponentIds: [],
        allyIds: [],
        thinkingAgentId: undefined,
        turnCount: 0,
        combatLog: [],
        vfxQueue: [],
        vfxTimestamp: 0,
        floatingTexts: {},
        screenShake: false,
        turnQueue: [],
        currentTurnIndex: 0,
      };
      turnCountRef.current = 0;
      resourceNpcLastGatheredTurnRef.current = {};
      questStateRef.current = { ...DEFAULT_QUEST_STATE };
      setCombatState(emptyCombat);
      setTurnCount(0);
      setResourceNpcLastGatheredTurn({});
      setActiveEvent(null);
      setActiveEncounterOutcome(null);
      setActiveTransition(null);
      setActiveTradePartnerId(null);
      setActiveNarrative(null);
      setQuestState({ ...DEFAULT_QUEST_STATE });
      setUiState({
        isMapOpen: false,
        isInventoryOpen: false,
        isHeroOpen: false,
        isSettingsOpen: false,
        isSpellBookOpen: false,
        isTradeOpen: false,
        isCombatOpen: false,
        isAlchemyOpen: false,
        isQuestJournalOpen: false,
        isChronicleOpen: false,
        isLevelUpOpen: false,
        isTutorialsOpen: false,
        isIntroOpen: false,
      });
    }
    setPackVersion((v) => v + 1);
  }, [applyLoadedSave, initGame]);

  const switchStoryPack = useCallback(async (packId: string) => {
    await storyPackLibraryService.selectPack(packId);
    hydrateCurrentPackState();
  }, [hydrateCurrentPackState]);

  const syncActiveStoryPackState = useCallback(() => {
    reloadMods();
    hydrateCurrentPackState();
  }, [reloadMods, hydrateCurrentPackState]);

  const handleReset = useCallback((profileId?: SaveProfileId) => {
    const targetId = profileId || activeProfileIdRef.current;
    storageService.setActiveProfileId(targetId);
    setActiveProfileId(targetId);
    activeProfileIdRef.current = targetId;
    storageService.clearSave(targetId);
    initGame();
    const emptyCombat: CombatState = { isActive: false, opponentIds: [], allyIds: [], thinkingAgentId: undefined, turnCount: 0, combatLog: [], vfxQueue: [], vfxTimestamp: 0, floatingTexts: {}, screenShake: false, turnQueue: [], currentTurnIndex: 0 };
    turnCountRef.current = 0;
    resourceNpcLastGatheredTurnRef.current = {};
    questStateRef.current = { ...DEFAULT_QUEST_STATE };
    setCombatState(emptyCombat);
    setTurnCount(0);
    setResourceNpcLastGatheredTurn({});
    setActiveEvent(null);
    setActiveEncounterOutcome(null);
    setActiveTransition(null);
    setActiveTradePartnerId(null);
    hasSeenIntroRef.current = true;
    setQuestState({ ...DEFAULT_QUEST_STATE });
    setUiState({
      isMapOpen: false,
      isInventoryOpen: false,
      isHeroOpen: false,
      isSettingsOpen: false,
      isSpellBookOpen: false,
      isTradeOpen: false,
      isCombatOpen: false,
      isAlchemyOpen: false,
      isQuestJournalOpen: false,
      isChronicleOpen: false,
      isLevelUpOpen: false,
      isTutorialsOpen: false,
      isIntroOpen: false,
    });
  }, [initGame]);

  const selectProfileAndStartNew = useCallback((profileId: SaveProfileId, characterDraft?: CharacterDraft) => {
    storageService.setActiveProfileId(profileId);
    setActiveProfileId(profileId);
    activeProfileIdRef.current = profileId;
    storageService.clearSave(profileId, { skipCloudSync: true });
    const {
      hydratedAgents,
      mergedNodes,
      mergedQuests,
      welcomeLogs,
      initialStandings,
      initialChronicle,
    } = initGame(characterDraft);
    const prologueSetup = applyPrologueWorldSetup(
      mergedNodes,
      hydratedAgents,
      mergedQuests,
      INITIAL_PLAYER.id
    );
    const startAgents = prologueSetup.agents;
    const startNodes = prologueSetup.worldNodes;
    const startQuestState = prologueSetup.questState;
    const startLogs: GameLogEntry[] = prologueSetup.startedInPrologue
      ? [
          {
            id: 'init_prologue_welcome',
            timestamp: Date.now(),
            message:
              'You arrive at Ashwood Waystation. Swipe cards, open the World Map, and break the Southgate blockade to unlock the full realm.',
            type: 'system',
          },
          ...welcomeLogs,
        ]
      : welcomeLogs;

    const emptyCombat: CombatState = { isActive: false, opponentIds: [], allyIds: [], thinkingAgentId: undefined, turnCount: 0, combatLog: [], vfxQueue: [], vfxTimestamp: 0, floatingTexts: {}, screenShake: false, turnQueue: [], currentTurnIndex: 0 };
    turnCountRef.current = 0;
    resourceNpcLastGatheredTurnRef.current = {};
    agentsRef.current = startAgents;
    worldNodesRef.current = startNodes;
    questStateRef.current = startQuestState;
    logsRef.current = startLogs;
    hasSeenIntroRef.current = true;
    setAgents(startAgents);
    setWorldNodes(startNodes);
    setLogs(startLogs);
    setCombatState(emptyCombat);
    setTurnCount(0);
    setResourceNpcLastGatheredTurn({});
    setActiveEvent(null);
    setActiveEncounterOutcome(null);
    setActiveTransition(null);
    setActiveTradePartnerId(null);
    setQuestState(startQuestState);
    setUiState({
      isMapOpen: false,
      isInventoryOpen: false,
      isHeroOpen: false,
      isSettingsOpen: false,
      isSpellBookOpen: false,
      isTradeOpen: false,
      isCombatOpen: false,
      isAlchemyOpen: false,
      isQuestJournalOpen: false,
      isChronicleOpen: false,
      isLevelUpOpen: false,
      isTutorialsOpen: false,
      isIntroOpen: false,
    });
    storageService.saveGame({
      version: SAVE_SCHEMA_VERSION,
      profileId,
      agents: startAgents,
      worldNodes: startNodes,
      logs: startLogs,
      playerAgentId: INITIAL_PLAYER.id,
      combatState: emptyCombat,
      gameSettings: gameSettingsRef.current,
      turnCount: 0,
      timestamp: Date.now(),
      questState: startQuestState,
      storyFlags: [],
      factionStandings: initialStandings,
      realmChronicle: initialChronicle,
      seenNarrativeIds: [],
      resourceNpcLastGatheredTurn: {},
      deadAgentIds: [],
      destroyedFactionIds: [],
      hasSeenIntro: true,
    }, profileId);
    const launchedNewGameNarrative = !prologueSetup.startedInPrologue
      ? triggerNarrativeIfMatching('ON_NEW_GAME')
      : null;
    if (!launchedNewGameNarrative) {
      const startPlayer = startAgents[INITIAL_PLAYER.id];
      const startLoc =
        (startPlayer && startNodes[startPlayer.locationId]) ||
        startNodes['crossroads'] ||
        (Object.values(startNodes) as WorldNode[])[0];
      if (startLoc) {
        setActiveTransition(
          buildCampaignEntryTransition({
            mode: 'NEW',
            location: startLoc,
            player: startPlayer,
            packName: activeStoryPack.name,
            quests: mergedQuests,
            questState: startQuestState,
            nodes: startNodes,
            agentsMap: startAgents,
            deadAgentIds: [],
            turnCount: 0,
            isPrologue: prologueSetup.startedInPrologue,
            speed: gameSettingsRef.current.diceSpeed || 'normal',
          })
        );
      }
    }
  }, [initGame, triggerNarrativeIfMatching, activeStoryPack.name]);

  const handleLoadGame = useCallback((profileId?: SaveProfileId) => {
    const targetId = profileId || activeProfileIdRef.current;
    const saved = storageService.loadGame(targetId);
    if (saved && saved.agents) {
        applyLoadedSave(saved, targetId);
        return true;
    }
    return false;
  }, [applyLoadedSave]);

  const selectProfileAndLoad = useCallback((profileId: SaveProfileId) => {
    storageService.setActiveProfileId(profileId);
    setActiveProfileId(profileId);
    activeProfileIdRef.current = profileId;
    const saved = storageService.loadGame(profileId);
    if (saved && saved.agents && Object.keys(saved.agents).length > 0) {
      applyLoadedSave(saved, profileId);
      if (!saved.combatState?.isActive) {
        const loadedHero = agentsRef.current[saved.playerAgentId || INITIAL_PLAYER.id];
        const loadedLoc =
          (loadedHero && worldNodesRef.current[loadedHero.locationId]) ||
          worldNodesRef.current['crossroads'] ||
          (Object.values(worldNodesRef.current) as WorldNode[])[0];
        if (loadedLoc) {
          setActiveTransition(
            buildCampaignEntryTransition({
              mode: 'CONTINUE',
              location: loadedLoc,
              player: loadedHero,
              packName: activeStoryPack.name,
              quests: modService.getMergedQuests(),
              questState: questStateRef.current,
              nodes: worldNodesRef.current,
              agentsMap: agentsRef.current,
              deadAgentIds: deadAgentIdsRef.current,
              turnCount: saved.turnCount || 0,
              speed: gameSettingsRef.current.diceSpeed || 'normal',
            })
          );
        }
      }
      return true;
    }
    selectProfileAndStartNew(profileId);
    return false;
  }, [applyLoadedSave, selectProfileAndStartNew, activeStoryPack.name]);

  const deleteProfileSave = useCallback((profileId: SaveProfileId) => {
    storageService.clearSave(profileId);
    if (activeProfileIdRef.current === profileId) {
      initGame();
      turnCountRef.current = 0;
      resourceNpcLastGatheredTurnRef.current = {};
      questStateRef.current = { ...DEFAULT_QUEST_STATE };
      setTurnCount(0);
      setResourceNpcLastGatheredTurn({});
      setActiveEvent(null);
      setActiveEncounterOutcome(null);
      setActiveTransition(null);
      setActiveTradePartnerId(null);
      setCombatState({ isActive: false, opponentIds: [], allyIds: [], thinkingAgentId: undefined, turnCount: 0, combatLog: [], vfxQueue: [], vfxTimestamp: 0, floatingTexts: {}, screenShake: false, turnQueue: [], currentTurnIndex: 0 });
    }
  }, [initGame]);

  const handleTravelWithClear = useCallback((toNodeId: string) => {
    setActiveEncounterOutcome(null);
    audioService.playUiSound('discovery');
    const travelRes = turnLogic.handleTravel(toNodeId);
    const enteredNarrative = triggerNarrativeIfMatching('ON_LOCATION_ENTER', toNodeId);
    if (travelRes?.allowed && travelRes.toNode && !enteredNarrative) {
      const updatedAgents = travelRes.nextAgents || agentsRef.current;
      const updatedNodes = travelRes.nextNodes || worldNodesRef.current;
      setActiveTransition(
        buildTravelTransition({
          fromNode: travelRes.fromNode,
          toNode: travelRes.toNode,
          player: updatedAgents[playerAgentId],
          quests,
          questState: questStateRef.current,
          nodes: updatedNodes,
          agentsMap: updatedAgents,
          deadAgentIds: deadAgentIdsRef.current,
          turnCount: travelRes.nextTurnCount,
          worldNotes: travelRes.turnLogs,
          speed: gameSettingsRef.current.diceSpeed || 'normal',
        })
      );
    }
  }, [turnLogic, triggerNarrativeIfMatching, playerAgentId, quests]);

  const contextValue: GameContextType = {
    state: {
      agents,
      worldNodes,
      environmentThemes,
      customBackgrounds,
      quests,
      questState,
      storyFlags,
      factions,
      factionStandings,
      deadAgentIds,
      destroyedFactionIds,
      worldVariables,
      realmChronicle,
      narratives,
      seenNarrativeIds,
      activeNarrative,
      activeLoreItem,
      focusedMapLocationId,
      logs,
      isLoading,
      playerAgentId,
      activeEvent,
      activeEncounterOutcome,
      activeTransition,
      activeTradePartnerId,
      combatState,
      currentVfx,
      gameSettings,
      diceRollRequest,
      uiState,
      turnCount,
      resourceNpcLastGatheredTurn,
      playerAgent,
      currentLocation,
      activeAmbientTheme,
      activeAmbientCue,
      activeAmbientLabel: activeAmbientProfile.label,
      activeAmbientState,
      activeAmbientLoopLabel: activeAmbientLoop.label,
      activeMusicTheme,
      activeMusicLabel,
      activeProfileId,
      activeStoryPack,
      packVersion,
      introConfig,
      introMode,
      prologueSummary: getPrologueProgressSummary(worldNodes, quests, questState, storyFlags),
      skillTree,
    },
    actions: {
      handleReset,
      handleLoadGame,
      selectProfileAndStartNew,
      selectProfileAndLoad,
      deleteProfileSave,
      reloadMods,
      switchStoryPack,
      syncActiveStoryPackState,
      setCurrentVfx,
      setUiState,
      setGameSettings,
      setActiveTradePartnerId,
      // Hook Actions
      handlePassTurn: handlePassTurnWithQuestRefresh,
      handleCampRest,
      handleTravel: handleTravelWithClear,
      handleEquipItem: inventoryLogic.handleEquipItem,
      handleUnequipItem: inventoryLogic.handleUnequipItem,
      handleCombatEquip: inventoryLogic.handleCombatEquip,
      handleUseItem: inventoryLogic.handleUseItem,
      handleQuickEquipBest: inventoryLogic.handleQuickEquipBest,
      handleCastSpell: inventoryLogic.handleCastSpell,
      handleAlchemyBrew: inventoryLogic.handleAlchemyBrew,
      handleCombatAction: combatLogic.handleCombatAction,
      handleCombatFlee: combatLogic.handleCombatFlee,
      handleCombatClose: combatLogic.handleCombatClose,
      clearCombatVfx: combatLogic.clearCombatVfx,
      handleAgentClick: interactionLogic.handleAgentClick,
      handleEventAction: interactionLogic.handleEventAction,
      dismissActiveEvent: () => setActiveEvent(null),
      clearEncounterOutcome,
      updateAgentsAfterTrade: interactionLogic.updateAgentsAfterTrade,
      handleRevive,
      acceptQuest,
      refuseQuest,
      focusQuestInDeck,
      handleQuestStepOption,
      openMapAtLocation,
      clearFocusedMapLocation,
      handleUpgradeStat,
      handleUpgradeSkillNode,
      claimIntroGear,
      openIntroReplay,
      completeIntro,
      skipPrologueAndUnlockRealm,
      openNarrative,
      closeNarrative,
      openLoreItem,
      closeLoreItem,
      dismissTransition,
    }
  };

  return <GameContext.Provider value={contextValue}>{children}</GameContext.Provider>;
};

