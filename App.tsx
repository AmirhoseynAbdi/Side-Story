import React, { Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CharacterHubTab,
  JournalHubTab,
  isCharacterHubOpen,
  isJournalHubOpen,
  resolveCharacterHubTab,
  resolveJournalHubTab,
} from './services/hubNavigationService';
import { lazyWithRetry } from './services/lazyWithRetry';
import { MainMenu } from './components/MainMenu';
import { StoryPackLibrary } from './components/StoryPackLibrary';
import { AuthScreen } from './components/AuthScreen';
import { SceneTransitionOverlay } from './components/SceneTransitionOverlay';
import { useGame } from './context/GameContext';
import { useAuth } from './context/AuthContext';
import { SAVE_PROFILE_LABELS, SaveProfileId } from './services/storageService';
import { applyFontPresetToDocument } from './services/fontService';
import { applyColorThemeToDocument } from './services/themeService';
import { ambientAudioManager } from './services/AmbientAudioManager';
import { audioService } from './services/audioService';
import { musicEngine } from './services/musicEngine';
import { retroMenuMusicEngine } from './services/retroMenuMusicEngine';
import { ActiveQuestProgress } from './types';
import { X } from 'lucide-react';

const MapModal = lazyWithRetry(() => import('./components/MapModal').then((m) => ({ default: m.MapModal })));
const CharacterHubModal = lazyWithRetry(() => import('./components/CharacterHubModal').then((m) => ({ default: m.CharacterHubModal })));
const TradeModal = lazyWithRetry(() => import('./components/TradeModal').then((m) => ({ default: m.TradeModal })));
const LevelUpModal = lazyWithRetry(() => import('./components/LevelUpModal').then((m) => ({ default: m.LevelUpModal })));
const EventModal = lazyWithRetry(() => import('./components/EventModal').then((m) => ({ default: m.EventModal })));
const SettingsModal = lazyWithRetry(() => import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })));
const CombatModal = lazyWithRetry(() => import('./components/CombatModal').then((m) => ({ default: m.CombatModal })));
const AlchemyModal = lazyWithRetry(() => import('./components/AlchemyModal').then((m) => ({ default: m.AlchemyModal })));
const GameOverModal = lazyWithRetry(() => import('./components/GameOverModal').then((m) => ({ default: m.GameOverModal })));
const QuestJournalModal = lazyWithRetry(() => import('./components/QuestJournalModal').then((m) => ({ default: m.QuestJournalModal })));
const NarrativeModal = lazyWithRetry(() => import('./components/NarrativeModal').then((m) => ({ default: m.NarrativeModal })));
const LoreModal = lazyWithRetry(() => import('./components/LoreModal').then((m) => ({ default: m.LoreModal })));
const StoryPackModal = lazyWithRetry(() => import('./components/StoryPackModal').then((m) => ({ default: m.StoryPackModal })));
const TutorialsModal = lazyWithRetry(() => import('./components/TutorialsModal').then((m) => ({ default: m.TutorialsModal })));
const VFXLayer = lazyWithRetry(() => import('./components/VFXLayer').then((m) => ({ default: m.VFXLayer })));
const GameLogViewer = lazyWithRetry(() => import('./components/GameLogViewer').then((m) => ({ default: m.GameLogViewer })));
const D20Roller = lazyWithRetry(() => import('./components/D20Roller').then((m) => ({ default: m.D20Roller })));
const CharacterCreator = lazyWithRetry(() => import('./components/CharacterCreator').then((m) => ({ default: m.CharacterCreator })));
const LocationExplorer = lazyWithRetry(() => import('./components/LocationExplorer').then((m) => ({ default: m.LocationExplorer })));
const EditorDashboard = lazyWithRetry(() => import('./components/editor/EditorDashboard').then((m) => ({ default: m.EditorDashboard })));
const StudioShell = lazyWithRetry(() => import('./components/editor/StudioShell').then((m) => ({ default: m.StudioShell })));
const EntityManager = lazyWithRetry(() => import('./components/editor/EntityManager').then((m) => ({ default: m.EntityManager })));
const FactionEditor = lazyWithRetry(() => import('./components/editor/FactionEditor').then((m) => ({ default: m.FactionEditor })));
const AgentEditor = lazyWithRetry(() => import('./components/editor/AgentEditor').then((m) => ({ default: m.AgentEditor })));
const ActionsWorkspace = lazyWithRetry(() => import('./components/editor/workspaces/ActionsWorkspace').then((m) => ({ default: m.ActionsWorkspace })));
const EnemiesWorkspace = lazyWithRetry(() => import('./components/editor/workspaces/EnemiesWorkspace').then((m) => ({ default: m.EnemiesWorkspace })));
const ItemsWorkspace = lazyWithRetry(() => import('./components/editor/workspaces/ItemsWorkspace').then((m) => ({ default: m.ItemsWorkspace })));
const AbilitiesWorkspace = lazyWithRetry(() => import('./components/editor/workspaces/AbilitiesWorkspace').then((m) => ({ default: m.AbilitiesWorkspace })));
const WorldEditor = lazyWithRetry(() => import('./components/editor/WorldEditor').then((m) => ({ default: m.WorldEditor })));
const QuestEditor = lazyWithRetry(() => import('./components/editor/QuestEditor').then((m) => ({ default: m.QuestEditor })));
const NarrativeEditor = lazyWithRetry(() => import('./components/editor/NarrativeEditor').then((m) => ({ default: m.NarrativeEditor })));
const HeroCreatorEditor = lazyWithRetry(() => import('./components/editor/HeroCreatorEditor').then((m) => ({ default: m.HeroCreatorEditor })));
const EditorPlaytestModal = lazyWithRetry(() => import('./components/editor/EditorPlaytestModal').then((m) => ({ default: m.EditorPlaytestModal })));

type ViewState = 'LIBRARY' | 'MENU' | 'CHARACTER_CREATOR' | 'GAME' | 'EDITOR';
type EditorState =
  | 'DASHBOARD'
  | 'ENTITY_MANAGER'
  | 'FACTION_EDITOR'
  | 'ENEMIES_WORKSPACE'
  | 'AGENT_EDITOR'
  | 'ITEMS_WORKSPACE'
  | 'ABILITIES_WORKSPACE'
  | 'WORLD_EDITOR'
  | 'ACTIONS_WORKSPACE'
  | 'QUEST_EDITOR'
  | 'NARRATIVE_EDITOR'
  | 'CLASS_EDITOR';

const App: React.FC = () => {
  const { state, actions } = useGame();
  const { account, isGuest, isAuthReady } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [view, setView] = useState<ViewState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'GAME';
    }
    return 'LIBRARY';
  });
  const [pendingNewProfileId, setPendingNewProfileId] = useState<SaveProfileId>('slot_1');
  const [showAuthOverlay, setShowAuthOverlay] = useState(false);
  const [editorState, setEditorState] = useState<EditorState>('DASHBOARD');
  const [editorSubTab, setEditorSubTab] = useState<string | null>(null);
  const [editorTargetId, setEditorTargetId] = useState<string | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [characterHubTab, setCharacterHubTab] = useState<CharacterHubTab>('stats');
  const [journalHubTab, setJournalHubTab] = useState<JournalHubTab>('objectives');
  const [isStoryPackOpen, setIsStoryPackOpen] = useState(false);
  const [storyPackInitialTab, setStoryPackInitialTab] = useState<'export' | 'import'>('export');
  const [storyPackVersionTick, setStoryPackVersionTick] = useState(0);
  const [playtestConfig, setPlaytestConfig] = useState<{
    open: boolean;
    mode: 'CARD' | 'QUEST';
    agentId?: string | null;
    questId?: string | null;
  }>({ open: false, mode: 'CARD' });

  const openEditorPlaytest = (opts?: {
    mode?: 'CARD' | 'QUEST';
    agentId?: string | null;
    questId?: string | null;
  }) => {
    setPlaytestConfig({
      open: true,
      mode: opts?.mode || (opts?.questId ? 'QUEST' : 'CARD'),
      agentId: opts?.agentId ?? null,
      questId: opts?.questId ?? null,
    });
  };

  const openStoryPacks = (initialTab: 'export' | 'import' = 'export') => {
    setStoryPackInitialTab(initialTab);
    setIsStoryPackOpen(true);
  };

  const activeStoryPack = state.activeStoryPack;

  const {
    agents,
    worldNodes,
    quests,
    questState,
    storyFlags,
    factions,
    factionStandings,
    realmChronicle,
    narratives,
    seenNarrativeIds,
    activeNarrative,
    focusedMapLocationId,
    logs,
    isLoading,
    playerAgent,
    currentLocation,
    activeEvent,
    activeTransition,
    activeTradePartnerId,
    combatState,
    currentVfx,
    gameSettings,
    diceRollRequest,
    uiState,
  } = state;

  const {
    isMapOpen,
    isInventoryOpen,
    isHeroOpen,
    isSettingsOpen,
    isSpellBookOpen,
    isTradeOpen,
    isCombatOpen,
    isAlchemyOpen,
    isQuestJournalOpen,
    isChronicleOpen,
    isLevelUpOpen,
    isTutorialsOpen,
    isIntroOpen,
  } = uiState;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (view === 'LIBRARY') {
      document.body.dataset.state = 'library';
      document.title = 'Side Story';
    } else if (view === 'MENU') {
      document.body.dataset.state = 'title';
      document.title = `${activeStoryPack?.name || 'Chronicles of Tymeria'} — Side Story`;
    } else if (view === 'EDITOR') {
      document.body.dataset.state = 'editor';
      document.title = `Side Story Studio — ${activeStoryPack?.name || 'Chronicles of Tymeria'}`;
    } else if (playerAgent && playerAgent.stats.hp <= 0) {
      document.body.dataset.state = 'gameover';
      document.title = `${activeStoryPack?.name || 'Chronicles of Tymeria'} — Side Story`;
    } else if (view === 'GAME') {
      document.body.dataset.state = 'playing';
      document.title = `${activeStoryPack?.name || 'Chronicles of Tymeria'} — Side Story`;
    } else {
      document.body.dataset.state = view.toLowerCase();
    }
  }, [view, playerAgent, activeStoryPack?.name]);

  useEffect(() => {
    const root = document.documentElement;
    let baseSize = 14;
    if (gameSettings.fontSize === 'large') baseSize = 15;
    else if (gameSettings.fontSize === 'huge') baseSize = 16;
    root.style.fontSize = `${baseSize}px`;
  }, [gameSettings.fontSize]);

  useEffect(() => {
    applyFontPresetToDocument(gameSettings.fontFamily);
  }, [gameSettings.fontFamily]);

  useEffect(() => {
    applyColorThemeToDocument(gameSettings.colorTheme);
  }, [gameSettings.colorTheme]);

  const isMenuAudioActive = view !== 'GAME' || showAuthOverlay || (!account && !isGuest);

  useEffect(() => {
    retroMenuMusicEngine.syncSettings({
      isMuted: gameSettings.isMuted,
      isMusicMuted: gameSettings.isMusicMuted,
      isAmbientMuted: gameSettings.isAmbientMuted,
      ambientEnvironmentsEnabled: gameSettings.ambientEnvironmentsEnabled ?? true,
      masterVolume: gameSettings.masterVolume ?? 85,
      musicVolume: gameSettings.musicVolume ?? 72,
      ambientVolume: gameSettings.ambientVolume ?? 70,
    });
    musicEngine.syncSettings({
      isMuted: gameSettings.isMuted,
      isMusicMuted: gameSettings.isMusicMuted,
      masterVolume: gameSettings.masterVolume ?? 85,
      musicVolume: gameSettings.musicVolume ?? 72,
    });
  }, [
    gameSettings.isMuted,
    gameSettings.isMusicMuted,
    gameSettings.isAmbientMuted,
    gameSettings.ambientEnvironmentsEnabled,
    gameSettings.masterVolume,
    gameSettings.musicVolume,
    gameSettings.ambientVolume,
  ]);

  useEffect(() => {
    if (isMenuAudioActive) {
      musicEngine.setSuppressed(true);
      ambientAudioManager.setSuppressed(true);
      audioService.setAmbientSuppressed(true);
      retroMenuMusicEngine.enterMenu();
    } else {
      retroMenuMusicEngine.leaveMenu();
      musicEngine.setSuppressed(false);
      ambientAudioManager.setSuppressed(false);
      audioService.setAmbientSuppressed(false);
      void audioService.unlockAudio();
    }
  }, [isMenuAudioActive]);

  useEffect(() => {
    void audioService.preloadManifest();
    return () => {
      retroMenuMusicEngine.stop();
      musicEngine.stop();
      ambientAudioManager.setSuppressed(false);
      audioService.setAmbientSuppressed(false);
    };
  }, []);

  // Defensive self-healing: never allow an invisible orphaned modal flag to lock keyboard/card input
  useEffect(() => {
    if (isTradeOpen && (!activeTradePartnerId || !agents[activeTradePartnerId])) {
      actions.setUiState((prev) => ({ ...prev, isTradeOpen: false }));
      actions.setActiveTradePartnerId(null);
    }
  }, [isTradeOpen, activeTradePartnerId, agents, actions]);

  useEffect(() => {
    const hasValidCombat =
      combatState.isActive &&
      combatState.opponentIds.length > 0 &&
      Boolean(agents[combatState.opponentIds[0]]);
    if (isCombatOpen && !hasValidCombat) {
      actions.setUiState((prev) => ({ ...prev, isCombatOpen: false }));
    }
  }, [isCombatOpen, combatState.isActive, combatState.opponentIds, agents, actions]);

  const openCategoryEditor = (cat: string, targetId: string | null = null) => {
    setEditorTargetId(targetId);
    if (cat === 'dashboard') { setEditorSubTab(null); setEditorState('DASHBOARD'); }
    else if (cat === 'manager') { setEditorSubTab(null); setEditorState('ENTITY_MANAGER'); }
    else if (cat === 'factions') { setEditorSubTab(null); setEditorState('FACTION_EDITOR'); }
    else if (cat === 'bestiary' || cat === 'enemies') { setEditorSubTab('bestiary'); setEditorState('ENEMIES_WORKSPACE'); }
    else if (cat === 'mobs' || cat === 'spawns') { setEditorSubTab('spawns'); setEditorState('ENEMIES_WORKSPACE'); }
    else if (cat === 'quests') { setEditorSubTab(null); setEditorState('QUEST_EDITOR'); }
    else if (cat === 'agents' || cat === 'characters' || cat === 'npcs') {
      const targetEntity = targetId ? state.agents[targetId] : null;
      if (targetEntity && targetEntity.type === 'CITY') {
        setEditorSubTab('cities');
        setEditorState('WORLD_EDITOR');
      } else {
        setEditorSubTab(null);
        setEditorState('AGENT_EDITOR');
      }
    }
    else if (cat === 'cities') { setEditorSubTab('cities'); setEditorState('WORLD_EDITOR'); }
    else if (cat === 'items' || cat === 'gear') { setEditorSubTab('gear'); setEditorState('ITEMS_WORKSPACE'); }
    else if (cat === 'recipes' || cat === 'alchemy') { setEditorSubTab('alchemy'); setEditorState('ITEMS_WORKSPACE'); }
    else if (cat === 'spells' || cat === 'abilities') { setEditorSubTab('spells'); setEditorState('ABILITIES_WORKSPACE'); }
    else if (cat === 'skills') { setEditorSubTab('skills'); setEditorState('ABILITIES_WORKSPACE'); }
    else if (cat === 'skillTree' || cat === 'tree') { setEditorSubTab('tree'); setEditorState('ABILITIES_WORKSPACE'); }
    else if (cat === 'world') { setEditorSubTab('map'); setEditorState('WORLD_EDITOR'); }
    else if (cat === 'events' || cat === 'swipes') { setEditorSubTab('swipes'); setEditorState('ACTIONS_WORKSPACE'); }
    else if (cat === 'actions' || cat === 'logic') { setEditorSubTab('logic'); setEditorState('ACTIONS_WORKSPACE'); }
    else if (cat === 'narratives') { setEditorSubTab(null); setEditorState('NARRATIVE_EDITOR'); }
    else if (cat === 'classes') { setEditorSubTab(null); setEditorState('CLASS_EDITOR'); }
  };

  const renderContent = () => {
    if (isLoading || !isAuthReady) {
      return (
        <div className="h-full bg-[var(--bg-canvas)] flex items-center justify-center flex-col gap-3">
          <div className="w-7 h-7 border-2 border-[var(--accent-gold)] border-t-transparent rounded-full animate-spin" />
          <p className="text-[var(--text-secondary)] text-xs font-medium tracking-wide">
            Loading world...
          </p>
        </div>
      );
    }

    if (showAuthOverlay || (!account && !isGuest)) {
      return (
        <AuthScreen
          onComplete={() => setShowAuthOverlay(false)}
          onCancel={showAuthOverlay ? () => setShowAuthOverlay(false) : undefined}
        />
      );
    }

    const isMenuMusicMuted =
      Boolean(gameSettings.isMuted) || Boolean(gameSettings.isMusicMuted);

    const handleToggleMenuMusic = () => {
      if (isMenuMusicMuted) {
        actions.setGameSettings((prev) => ({
          ...prev,
          isMuted: false,
          isMusicMuted: false,
        }));
        retroMenuMusicEngine.syncSettings({
          isMuted: false,
          isMusicMuted: false,
          masterVolume: gameSettings.masterVolume ?? 85,
          musicVolume: gameSettings.musicVolume ?? 72,
        });
        retroMenuMusicEngine.unlockFromUserGesture();
      } else {
        actions.setGameSettings((prev) => ({
          ...prev,
          isMusicMuted: true,
        }));
        retroMenuMusicEngine.syncSettings({
          isMusicMuted: true,
        });
      }
    };

    if (view === 'LIBRARY') {
      return (
        <StoryPackLibrary
          activePackId={activeStoryPack.id}
          packVersion={state.packVersion + storyPackVersionTick}
          isMusicMuted={isMenuMusicMuted}
          onToggleMenuMusic={handleToggleMenuMusic}
          activeColorTheme={gameSettings.colorTheme}
          onChangeColorTheme={(colorTheme) =>
            actions.setGameSettings((prev) => ({
              ...prev,
              colorTheme,
              screenBackdrop:
                prev.screenBackdrop === 'custom' ? 'custom' : 'theme_match',
            }))
          }
          onOpenAuth={() => setShowAuthOverlay(true)}
          onOpenPackMenu={async (packId) => {
            await actions.switchStoryPack(packId);
            setStoryPackVersionTick((t) => t + 1);
            setView('MENU');
          }}
          onEditPackStudio={async (packId) => {
            await actions.switchStoryPack(packId);
            setStoryPackVersionTick((t) => t + 1);
            setEditorState('DASHBOARD');
            setView('EDITOR');
          }}
          onLibraryMutated={() => {
            actions.syncActiveStoryPackState();
            setStoryPackVersionTick((t) => t + 1);
          }}
        />
      );
    }

    if (view === 'CHARACTER_CREATOR') {
      return (
        <CharacterCreator
          profileId={pendingNewProfileId}
          onBack={() => setView('MENU')}
          onConfirm={(draft) => {
            actions.selectProfileAndStartNew(pendingNewProfileId, draft);
            setView('GAME');
          }}
        />
      );
    }

    if (view === 'EDITOR') {
      const renderActiveEditorView = () => {
        if (editorState === 'ENTITY_MANAGER') {
          return (
            <EntityManager
              onBack={() => setEditorState('DASHBOARD')}
              onOpenEditor={(cat, targetId) => openCategoryEditor(cat, targetId || null)}
            />
          );
        }
        if (editorState === 'FACTION_EDITOR') {
          return (
            <FactionEditor
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
            />
          );
        }
        if (editorState === 'ENEMIES_WORKSPACE') {
          return (
            <EnemiesWorkspace
              key={`enemies-${editorSubTab || 'bestiary'}-${editorTargetId || ''}`}
              initialTab={editorSubTab === 'spawns' ? 'spawns' : 'bestiary'}
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
            />
          );
        }
        if (editorState === 'QUEST_EDITOR') {
          return (
            <QuestEditor
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
              onPlaytestQuest={(questId) => openEditorPlaytest({ mode: 'QUEST', questId })}
            />
          );
        }
        if (editorState === 'AGENT_EDITOR') {
          return (
            <AgentEditor
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
            />
          );
        }
        if (editorState === 'ITEMS_WORKSPACE') {
          return (
            <ItemsWorkspace
              key={`items-${editorSubTab || 'gear'}-${editorTargetId || ''}`}
              initialTab={editorSubTab === 'alchemy' ? 'alchemy' : 'gear'}
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
            />
          );
        }
        if (editorState === 'ABILITIES_WORKSPACE') {
          return (
            <AbilitiesWorkspace
              key={`abilities-${editorSubTab || 'spells'}-${editorTargetId || ''}`}
              initialTab={
                editorSubTab === 'skills'
                  ? 'skills'
                  : editorSubTab === 'tree'
                    ? 'tree'
                    : 'spells'
              }
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
              onSaved={() => {
                actions.reloadMods();
                setStoryPackVersionTick((t) => t + 1);
              }}
            />
          );
        }
        if (editorState === 'WORLD_EDITOR') {
          return (
            <WorldEditor
              initialTab={editorSubTab === 'cities' ? 'cities' : 'map'}
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
            />
          );
        }
        if (editorState === 'ACTIONS_WORKSPACE') {
          return (
            <ActionsWorkspace
              key={`actions-${editorSubTab || 'logic'}-${editorTargetId || ''}`}
              initialTab={editorSubTab === 'swipes' ? 'swipes' : 'logic'}
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
            />
          );
        }
        if (editorState === 'NARRATIVE_EDITOR') {
          return (
            <NarrativeEditor
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
            />
          );
        }
        if (editorState === 'CLASS_EDITOR') {
          return (
            <HeroCreatorEditor
              initialSelectedId={editorTargetId}
              onBack={() => setEditorState('DASHBOARD')}
            />
          );
        }

        return (
          <EditorDashboard
            packRefreshKey={storyPackVersionTick + state.packVersion}
            onSelectCategory={(cat, targetId) => openCategoryEditor(cat, targetId || null)}
            onOpenStoryPacks={(tab) => openStoryPacks(tab || 'export')}
            onOpenPlaytest={() => openEditorPlaytest({ mode: 'CARD' })}
            onBackToLibrary={() => {
              actions.reloadMods();
              setStoryPackVersionTick((t) => t + 1);
              setView('LIBRARY');
            }}
            onExit={() => {
              actions.reloadMods();
              setStoryPackVersionTick((t) => t + 1);
              setView('MENU');
            }}
          />
        );
      };

      return (
        <>
          <StudioShell
            activeEditorState={editorState}
            packName={activeStoryPack?.name || 'Chronicles of Tymeria'}
            packRefreshKey={storyPackVersionTick + state.packVersion}
            activeColorTheme={gameSettings.colorTheme}
            onChangeColorTheme={(colorTheme) =>
              actions.setGameSettings((prev) => ({
                ...prev,
                colorTheme,
                screenBackdrop:
                  prev.screenBackdrop === 'custom' ? 'custom' : 'theme_match',
              }))
            }
            onSelectCategory={(cat, targetId) => openCategoryEditor(cat, targetId || null)}
            onOpenStoryPacks={(tab) => openStoryPacks(tab || 'export')}
            onOpenPlaytest={() =>
              openEditorPlaytest({
                mode: editorState === 'QUEST_EDITOR' ? 'QUEST' : 'CARD',
                questId: editorState === 'QUEST_EDITOR' ? editorTargetId : null,
                agentId: editorState === 'AGENT_EDITOR' ? editorTargetId : null,
              })
            }
            onBackToLibrary={() => {
              actions.reloadMods();
              setStoryPackVersionTick((t) => t + 1);
              setView('LIBRARY');
            }}
            onExitToPackMenu={() => {
              actions.reloadMods();
              setStoryPackVersionTick((t) => t + 1);
              setView('MENU');
            }}
          >
            <Suspense
              fallback={
                <div className="flex-1 h-full flex items-center justify-center bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]">
                  Loading workspace...
                </div>
              }
            >
              {renderActiveEditorView()}
            </Suspense>
          </StudioShell>
          {playtestConfig.open && (
            <EditorPlaytestModal
              isOpen={playtestConfig.open}
              onClose={() => setPlaytestConfig((prev) => ({ ...prev, open: false }))}
              initialMode={playtestConfig.mode}
              initialAgentId={playtestConfig.agentId}
              initialQuestId={playtestConfig.questId}
            />
          )}
        </>
      );
    }

    if (view === 'MENU') {
      return (
        <MainMenu
          activeProfileId={state.activeProfileId}
          activeStoryPack={activeStoryPack}
          packVersion={state.packVersion + storyPackVersionTick}
          isModalOpen={isSettingsOpen || isTutorialsOpen || isStoryPackOpen}
          isMusicMuted={isMenuMusicMuted}
          onToggleMenuMusic={handleToggleMenuMusic}
          onBackToLibrary={() => setView('LIBRARY')}
          onStartNewProfile={(profileId) => {
            setPendingNewProfileId(profileId);
            setView('CHARACTER_CREATOR');
          }}
          onContinueProfile={(profileId) => {
            actions.selectProfileAndLoad(profileId);
            setView('GAME');
          }}
          onDeleteProfile={(profileId) => {
            actions.deleteProfileSave(profileId);
          }}
          onOpenAuth={() => setShowAuthOverlay(true)}
          onMods={() => {
            setEditorState('DASHBOARD');
            setView('EDITOR');
          }}
          onTools={() => {
            setEditorState('DASHBOARD');
            setView('EDITOR');
          }}
          onStoryPacks={() => openStoryPacks('export')}
          onTutorials={() => {
            actions.setUiState((prev) => ({ ...prev, isTutorialsOpen: true }));
          }}
          onSettings={() => {
            actions.setUiState((prev) => ({ ...prev, isSettingsOpen: true }));
          }}
        />
      );
    }

    const visibleAgentIds = [...currentLocation.presentAgentIds];
    if (currentLocation.associatedAgentId)
      visibleAgentIds.unshift(currentLocation.associatedAgentId);

    const uniqueIds = Array.from(new Set(visibleAgentIds));
    const deadSet = new Set(state.deadAgentIds || []);
    const visibleAgents = uniqueIds
      .map((id) => agents[id])
      .filter((a): a is NonNullable<typeof a> => Boolean(a && !a.isDead && !deadSet.has(a.id)));

    const activeQuestCount = (
      Object.values(questState.activeQuests || {}) as ActiveQuestProgress[]
    ).filter((p) => !p.isCompleted).length;

    const characterHubIsOpen = isCharacterHubOpen(uiState);
    const resolvedCharacterTab = resolveCharacterHubTab(uiState, characterHubTab);
    const journalHubIsOpen = isJournalHubOpen(uiState);
    const resolvedJournalTab = resolveJournalHubTab(uiState, journalHubTab);

    const openCharacterHub = (tab: CharacterHubTab) => {
      setCharacterHubTab(tab);
      actions.setUiState((prev) => ({
        ...prev,
        isHeroOpen: tab === 'stats',
        isSkillTreeOpen: tab === 'skills',
        isInventoryOpen: tab === 'inventory',
        isSpellBookOpen: tab === 'magic',
      }));
    };

    const closeCharacterHub = () => {
      actions.setUiState((prev) => ({
        ...prev,
        isHeroOpen: false,
        isSkillTreeOpen: false,
        isInventoryOpen: false,
        isSpellBookOpen: false,
      }));
    };

    const openJournalHub = (tab: JournalHubTab) => {
      setJournalHubTab(tab);
      actions.setUiState((prev) => ({
        ...prev,
        isQuestJournalOpen: tab !== 'chronicle',
        isChronicleOpen: tab === 'chronicle',
      }));
    };

    const closeJournalHub = () => {
      actions.setUiState((prev) => ({
        ...prev,
        isQuestJournalOpen: false,
        isChronicleOpen: false,
      }));
    };

    return (
      <div
        className="h-full flex flex-col relative overflow-hidden bg-[#120f0c]"
        data-ambient-theme={state.activeAmbientTheme}
        data-ambient-cue={state.activeAmbientCue}
        data-ambient-label={state.activeAmbientLabel}
      >
        <VFXLayer
          effect={currentVfx}
          hpPercentage={playerAgent ? (playerAgent.stats.hp / playerAgent.stats.maxHp) * 100 : 100}
          onEffectComplete={actions.clearCombatVfx}
        />

        <main className="flex-1 flex flex-col relative overflow-hidden">
          <div className="flex-1 relative overflow-hidden">
            <LocationExplorer
              location={currentLocation}
              worldNodes={worldNodes}
              agents={visibleAgents}
              agentsMap={agents}
              playerAgent={playerAgent}
              quests={quests}
              questState={questState}
              storyFlags={storyFlags}
              deadAgentIds={state.deadAgentIds}
              factionStandings={state.factionStandings}
              worldVariables={state.worldVariables}
              activeQuestCount={activeQuestCount}
              chronicleCount={realmChronicle.length}
              activeEncounterOutcome={state.activeEncounterOutcome}
              onDismissEncounterOutcome={actions.clearEncounterOutcome}
              isDiceRolling={Boolean(diceRollRequest)}
              isOverlayBlocked={
                isMapOpen ||
                characterHubIsOpen ||
                journalHubIsOpen ||
                isSettingsOpen ||
                isTradeOpen ||
                isCombatOpen ||
                isAlchemyOpen ||
                isLevelUpOpen ||
                isTutorialsOpen ||
                isIntroOpen ||
                Boolean(diceRollRequest) ||
                Boolean(activeEvent) ||
                Boolean(activeNarrative) ||
                Boolean(state.activeLoreItem) ||
                Boolean(activeTransition)
              }
              onAcceptQuest={actions.acceptQuest}
              onRefuseQuest={actions.refuseQuest}
              onSelectQuestStepOption={actions.handleQuestStepOption}
              onAgentClick={actions.handleAgentClick}
              onEventAction={actions.handleEventAction}
              onPassTurn={() => actions.handlePassTurn(false)}
              onCampRest={actions.handleCampRest}
              onOpenMap={() => actions.setUiState((prev) => ({ ...prev, isMapOpen: true }))}
              onOpenHero={() => openCharacterHub('stats')}
              onOpenLevelUp={() => actions.setUiState((prev) => ({ ...prev, isLevelUpOpen: true }))}
              onOpenInventory={() => openCharacterHub('inventory')}
              onOpenQuests={() => openJournalHub('objectives')}
              onOpenChronicle={() => openJournalHub('chronicle')}
              onOpenSpells={() => openCharacterHub('magic')}
              onOpenTutorials={() =>
                actions.setUiState((prev) => ({ ...prev, isTutorialsOpen: true }))
              }
              onReplayIntro={actions.openIntroReplay}
              onOpenSettings={() =>
                actions.setUiState((prev) => ({ ...prev, isSettingsOpen: true }))
              }
              onToggleLog={() => setShowLog((prev) => !prev)}
              onReset={() => setView('MENU')}
              controlMode={gameSettings.controlMode}
              screenBackdrop={gameSettings.screenBackdrop}
              customScreenBackdropUrl={gameSettings.customScreenBackdropUrl}
              colorTheme={gameSettings.colorTheme}
              currentTurn={state.turnCount}
              resourceNpcLastGatheredTurn={state.resourceNpcLastGatheredTurn}
            />
          </div>

          {/* Desktop Bottom-Right Minimalist Chronicle Log Dock */}
          <button
            type="button"
            data-spotlight-id="chronicle-log"
            onClick={() => setShowLog(!showLog)}
            title="Toggle Activity Log"
            aria-label="Toggle Activity Log"
            className="hidden sm:flex text-left fixed bottom-4 right-4 z-40 w-56 h-24 rounded-2xl border border-[#e8ce9e]/16 bg-[#16120e]/85 hover:bg-[#1e1813]/95 p-3 shadow-lg cursor-pointer overflow-hidden flex-col transition-colors backdrop-blur-md"
          >
            <div className="flex items-center justify-between text-[10px] font-medium text-[#b6a68d] pb-1 mb-1">
              <span>Activity Log</span>
              <span className="font-mono text-[9px] text-[#9d8e77] tabular-nums">
                {logs.length}
              </span>
            </div>
            <div className="flex-1 overflow-hidden space-y-1">
              {logs.slice(0, 3).map((entry, idx) => (
                <p
                  key={entry.id || idx}
                  className="text-[11px] leading-tight text-[#ddd0b8] truncate"
                >
                  <span className="font-mono text-[#9d8e77] mr-1">{entry.turn}·</span>
                  {entry.message}
                </p>
              ))}
            </div>
          </button>

          {showLog && (
            <div className="fixed top-[72px] sm:top-auto sm:bottom-32 left-3 right-3 sm:left-auto sm:right-4 sm:w-96 h-60 bg-[#16120e]/98 border border-[#e8ce9e]/18 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden backdrop-blur-md">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#1f1913]">
                <span className="text-xs font-semibold text-[#f4ead5]">
                  Activity Log
                </span>
                <button
                  type="button"
                  onClick={() => setShowLog(false)}
                  aria-label="Close Activity Log"
                  className="text-[#b6a68d] hover:text-[#f4ead5] p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex-1 overflow-hidden relative">
                <GameLogViewer logs={logs} />
              </div>
            </div>
          )}
        </main>

        {journalHubIsOpen && (
          <QuestJournalModal
            isOpen={journalHubIsOpen}
            activeTab={resolvedJournalTab}
            onTabChange={(tab) => openJournalHub(tab)}
            onClose={closeJournalHub}
            quests={quests}
            questState={questState}
            storyFlags={storyFlags}
            worldNodes={worldNodes}
            playerAgent={playerAgent}
            currentLocation={currentLocation}
            agentsMap={agents}
            factions={factions}
            factionStandings={factionStandings}
            deadAgentIds={state.deadAgentIds}
            destroyedFactionIds={state.destroyedFactionIds}
            realmChronicle={realmChronicle}
            narratives={narratives}
            seenNarrativeIds={seenNarrativeIds}
            turnCount={state.turnCount}
            onFocusQuest={actions.focusQuestInDeck}
            onAcceptQuest={(questId) => {
              closeJournalHub();
              actions.acceptQuest(questId);
            }}
            onOpenLocationOnMap={actions.openMapAtLocation}
            onOpenNarrative={(scene) => {
              closeJournalHub();
              actions.openNarrative(scene);
            }}
          />
        )}

        {activeNarrative && (
          <NarrativeModal
            scene={activeNarrative}
            allNarratives={narratives}
            onClose={actions.closeNarrative}
          />
        )}

        {state.activeLoreItem && (
          <LoreModal item={state.activeLoreItem} onClose={actions.closeLoreItem} />
        )}

        {isMapOpen && (
          <MapModal
            isOpen={isMapOpen}
            onClose={() => {
              actions.clearFocusedMapLocation();
              actions.setUiState((prev) => ({ ...prev, isMapOpen: false }));
            }}
            nodes={worldNodes}
            playerAgent={playerAgent}
            quests={quests}
            questState={questState}
            agentsMap={agents}
            deadAgentIds={state.deadAgentIds}
            initialFocusedLocationId={focusedMapLocationId}
            prologueSummary={state.prologueSummary}
            onSkipPrologue={() => {
              actions.skipPrologueAndUnlockRealm();
              actions.clearFocusedMapLocation();
              actions.setUiState((prev) => ({ ...prev, isMapOpen: false }));
            }}
            onTravel={(nodeId) => {
              actions.handleTravel(nodeId);
              actions.clearFocusedMapLocation();
              actions.setUiState((prev) => ({ ...prev, isMapOpen: false }));
            }}
            onFocusQuest={actions.focusQuestInDeck}
          />
        )}

        {playerAgent && characterHubIsOpen && (
          <CharacterHubModal
            isOpen={characterHubIsOpen}
            activeTab={resolvedCharacterTab}
            onTabChange={(tab) => openCharacterHub(tab)}
            onClose={closeCharacterHub}
            agent={playerAgent}
            onEquip={actions.handleEquipItem}
            onUnequip={actions.handleUnequipItem}
            onUse={actions.handleUseItem}
            onUpgradeStat={actions.handleUpgradeStat}
            onQuickEquipBest={actions.handleQuickEquipBest}
            onCastSpell={actions.handleCastSpell}
            skillTree={state.skillTree}
            onUpgradeSkillNode={actions.handleUpgradeSkillNode}
          />
        )}

        {playerAgent && isLevelUpOpen && (
          <LevelUpModal
            isOpen={isLevelUpOpen}
            agent={playerAgent}
            onUpgradeStat={actions.handleUpgradeStat}
            onOpenSkillTree={() => {
              actions.setUiState((prev) => ({ ...prev, isLevelUpOpen: false }));
              openCharacterHub('skills');
            }}
            onClose={() => actions.setUiState((prev) => ({ ...prev, isLevelUpOpen: false }))}
          />
        )}

        {activeEvent && (
          <EventModal
            event={activeEvent}
            agents={agents}
            nodes={worldNodes}
            playerAgent={playerAgent}
            onAction={actions.handleEventAction}
            onInvalidClose={actions.dismissActiveEvent}
            isOverlayBlocked={
              Boolean(diceRollRequest) ||
              isSettingsOpen ||
              isCombatOpen ||
              isTradeOpen ||
              Boolean(activeTransition)
            }
            mode={gameSettings.controlMode}
          />
        )}

        {diceRollRequest && (
          <D20Roller
            key={
              diceRollRequest.id ||
              `${diceRollRequest.title}_${diceRollRequest.dc ?? 'nodc'}_${diceRollRequest.predeterminedRoll ?? 'rand'}`
            }
            title={diceRollRequest.title}
            subtitle={diceRollRequest.subtitle}
            attribute={diceRollRequest.attribute}
            minRoll={diceRollRequest.minRoll}
            maxRoll={diceRollRequest.maxRoll}
            rangeLabel={diceRollRequest.rangeLabel}
            modifier={diceRollRequest.modifier}
            modifierLabel={diceRollRequest.modifierLabel}
            dc={diceRollRequest.dc}
            targetLabel={diceRollRequest.targetLabel}
            predeterminedRoll={diceRollRequest.predeterminedRoll}
            subResultText={diceRollRequest.subResultText}
            scaledResult={diceRollRequest.scaledResult}
            rollSpeed={gameSettings.diceSpeed || 'normal'}
            onComplete={diceRollRequest.onComplete}
          />
        )}

        {playerAgent && isAlchemyOpen && (
          <AlchemyModal
            isOpen={isAlchemyOpen}
            onClose={() => actions.setUiState((prev) => ({ ...prev, isAlchemyOpen: false }))}
            player={playerAgent}
            onBrew={actions.handleAlchemyBrew}
            diceSpeed={gameSettings.diceSpeed || 'normal'}
          />
        )}

        {playerAgent && isTradeOpen && activeTradePartnerId && agents[activeTradePartnerId] && (
          <TradeModal
            isOpen={isTradeOpen}
            onClose={() => {
              actions.setUiState((prev) => ({ ...prev, isTradeOpen: false }));
              actions.setActiveTradePartnerId(null);
            }}
            player={playerAgent}
            merchant={agents[activeTradePartnerId]}
            location={currentLocation}
            agents={agents}
            nodes={worldNodes}
            onTradeComplete={actions.updateAgentsAfterTrade}
            diceSpeed={gameSettings.diceSpeed || 'normal'}
          />
        )}

        {playerAgent &&
          isCombatOpen &&
          combatState.isActive &&
          combatState.opponentIds.length > 0 &&
          agents[combatState.opponentIds[0]] && (
            <CombatModal
              isOpen={isCombatOpen}
              player={playerAgent}
              enemy={agents[combatState.opponentIds[0]]}
              combatState={combatState}
              onCombatAction={actions.handleCombatAction}
              onFlee={actions.handleCombatFlee}
              onClose={actions.handleCombatClose}
            />
          )}

        {playerAgent && playerAgent.stats.hp <= 0 && (
          <GameOverModal
            player={playerAgent}
            onRevive={actions.handleRevive}
            onNewGame={() => {
              actions.handleReset();
              setView('MENU');
            }}
          />
        )}

        <SceneTransitionOverlay
          transition={activeTransition}
          onContinue={actions.dismissTransition}
        />
      </div>
    );
  };

  const handleReplayIntroFromTutorials = () => {
    actions.setUiState((prev) => ({ ...prev, isTutorialsOpen: false }));
    if (view === 'MENU') {
      actions.selectProfileAndLoad(state.activeProfileId);
      setView('GAME');
    }
    actions.openIntroReplay();
  };

  const lazyFallback = (
    <div className="h-full w-full bg-[#120f0c] flex items-center justify-center flex-col gap-3">
      <div className="w-7 h-7 border-2 border-[#dfb563] border-t-transparent rounded-full animate-spin" />
      <p className="text-[#b6a68d] text-xs font-medium tracking-wide">Loading...</p>
    </div>
  );

  return (
    <div className="w-screen h-screen bg-[#0c0a08] flex items-center justify-center overflow-hidden select-none">
      <div className="w-full h-full max-w-[1920px] bg-[#120f0c] shadow-2xl overflow-hidden flex flex-col relative">
        <Suspense fallback={lazyFallback}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full flex flex-col min-h-0 flex-1"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </Suspense>
        <Suspense fallback={null}>
          {isSettingsOpen && (
            <SettingsModal
              isOpen={isSettingsOpen}
              onClose={() => actions.setUiState((prev) => ({ ...prev, isSettingsOpen: false }))}
              settings={gameSettings}
              activeProfileLabel={SAVE_PROFILE_LABELS[state.activeProfileId]}
              activeAmbientLabel={state.activeAmbientLabel}
              activeAmbientTheme={state.activeAmbientTheme}
              activeAmbientState={state.activeAmbientState}
              activeAmbientLoopLabel={state.activeAmbientLoopLabel}
              activeMusicTheme={state.activeMusicTheme}
              activeMusicLabel={state.activeMusicLabel}
              isMenuMusicActive={isMenuAudioActive}
              onUpdateSettings={(newSettings) =>
                actions.setGameSettings((prev) => ({ ...prev, ...newSettings }))
              }
              onExitToMenu={() => {
                setView('MENU');
              }}
            />
          )}
          {isTutorialsOpen && (
            <TutorialsModal
              isOpen={isTutorialsOpen}
              onClose={() => actions.setUiState((prev) => ({ ...prev, isTutorialsOpen: false }))}
              onReplayIntro={handleReplayIntroFromTutorials}
            />
          )}
          {isStoryPackOpen && (
            <StoryPackModal
              isOpen={isStoryPackOpen}
              initialTab={storyPackInitialTab}
              onClose={() => setIsStoryPackOpen(false)}
              onPackChanged={() => {
                actions.syncActiveStoryPackState();
                setStoryPackVersionTick((t) => t + 1);
              }}
            />
          )}
        </Suspense>
      </div>
    </div>
  );
};

export default App;
