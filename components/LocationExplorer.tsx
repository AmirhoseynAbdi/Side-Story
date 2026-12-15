import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Agent,
  ColorThemeId,
  EventOption,
  GameEvent,
  PlayerQuestState,
  QuestDefinition,
  QuestStepOption,
  ScreenBackdropId,
  VariableValue,
  WorldNode,
} from '../types';
import { resolveScreenBackdrop } from '../services/cardVisualService';
import { eventService } from '../services/eventService';
import {
  buildLocationDeck,
  getActiveDeckCard,
  advanceDeckIndex,
  reconcileDeckState,
  isDirectModalAction,
} from '../services/deckService';
import {
  buildQuestStarterCardAgentAndEvent,
  buildQuestStepCardAgentAndEvent,
  getActiveQuestStepsForLocation,
  getEligibleQuestStarters,
  getQuestIdFromStarterCardId,
  isQuestStarterCardId,
  isQuestStepCardId,
  parseQuestStepCardId,
} from '../services/questService';
import { EncounterOutcomeReport } from '../services/encounterOutcomeService';
import { assetService } from '../services/assetService';
import { CardTransition } from './CardTransition';
import { EncounterOutcomeCard } from './EncounterOutcomeCard';
import { CharacterHeader } from './CharacterHeader';
import { Shuffle, Compass, Layers, Flame } from 'lucide-react';

interface LocationExplorerProps {
  location: WorldNode;
  worldNodes?: Record<string, WorldNode>;
  agents: Agent[];
  agentsMap?: Record<string, Agent>;
  playerAgent?: Agent;
  quests?: QuestDefinition[];
  questState?: PlayerQuestState;
  storyFlags?: string[];
  deadAgentIds?: string[];
  activeQuestCount?: number;
  chronicleCount?: number;
  activeEncounterOutcome?: EncounterOutcomeReport | null;
  onDismissEncounterOutcome?: () => void;
  isDiceRolling?: boolean;
  isOverlayBlocked?: boolean;
  onAcceptQuest?: (questId: string) => void;
  onRefuseQuest?: (questId: string) => void;
  onSelectQuestStepOption?: (questId: string, option: QuestStepOption) => void;
  onAgentClick: (agentId: string) => void;
  onEventAction?: (option: EventOption, event: GameEvent) => void;
  onPassTurn?: () => void;
  onCampRest?: () => void;
  onOpenMap?: () => void;
  onOpenHero?: () => void;
  onOpenLevelUp?: () => void;
  onOpenInventory?: () => void;
  onOpenQuests?: () => void;
  onOpenChronicle?: () => void;
  onOpenSpells?: () => void;
  onOpenTutorials?: () => void;
  onReplayIntro?: () => void;
  onOpenSettings?: () => void;
  onToggleLog?: () => void;
  onReset?: () => void;
  controlMode?: 'swipe' | 'button' | 'hunter';
  currentTurn?: number;
  resourceNpcLastGatheredTurn?: Record<string, number>;
  factionStandings?: Record<string, number>;
  worldVariables?: Record<string, VariableValue>;
  screenBackdrop?: ScreenBackdropId;
  customScreenBackdropUrl?: string;
  colorTheme?: ColorThemeId;
}

const EMPTY_QUEST_STATE: PlayerQuestState = {
  activeQuests: {},
  completedQuestIds: [],
  focusedQuestId: null,
  refusedQuestIdsThisTurn: [],
};

export const LocationExplorer: React.FC<LocationExplorerProps> = ({
  location,
  worldNodes,
  agents,
  agentsMap,
  playerAgent,
  quests = [],
  questState = EMPTY_QUEST_STATE,
  storyFlags = [],
  deadAgentIds = [],
  activeQuestCount = 0,
  chronicleCount = 0,
  activeEncounterOutcome = null,
  onDismissEncounterOutcome,
  isDiceRolling = false,
  isOverlayBlocked = false,
  onAcceptQuest,
  onRefuseQuest,
  onSelectQuestStepOption,
  onAgentClick,
  onEventAction,
  onPassTurn,
  onCampRest,
  onOpenMap,
  onOpenHero,
  onOpenLevelUp,
  onOpenInventory,
  onOpenQuests,
  onOpenChronicle,
  onOpenSpells,
  onOpenTutorials,
  onReplayIntro,
  onOpenSettings,
  onToggleLog,
  onReset,
  controlMode = 'swipe',
  currentTurn = 0,
  resourceNpcLastGatheredTurn = {},
  factionStandings = {},
  worldVariables = {},
  screenBackdrop,
  customScreenBackdropUrl,
  colorTheme,
}) => {
  const resolvedScreenBackdrop = useMemo(
    () => resolveScreenBackdrop(screenBackdrop, customScreenBackdropUrl, colorTheme),
    [screenBackdrop, customScreenBackdropUrl, colorTheme]
  );
  const deadAgentSet = useMemo(() => new Set(deadAgentIds), [deadAgentIds]);

  const baseAgentsMap = useMemo(() => {
    const map: Record<string, Agent> = {};
    if (agentsMap) {
      (Object.entries(agentsMap) as [string, Agent][]).forEach(([id, a]) => {
        if (a && !a.isDead && !deadAgentSet.has(id)) {
          map[id] = a;
        }
      });
      return map;
    }
    agents.forEach((a) => {
      if (a && !a.isDead && !deadAgentSet.has(a.id)) {
        map[a.id] = a;
      }
    });
    return map;
  }, [agentsMap, agents, deadAgentSet]);

  const activeQuestStepEntries = useMemo(
    () =>
      getActiveQuestStepsForLocation(
        quests,
        questState,
        location,
        worldNodes
      ),
    [quests, questState, location, worldNodes]
  );

  const questStepCardsMap = useMemo(() => {
    const map: Record<
      string,
      { cardId: string; questId: string; stepId: string; agent: Agent; event: GameEvent }
    > = {};
    activeQuestStepEntries.forEach(({ quest, step, stepIndex, progress }) => {
      const built = buildQuestStepCardAgentAndEvent(
        quest,
        step,
        stepIndex,
        progress,
        location.id
      );
      map[built.cardId] = {
        cardId: built.cardId,
        questId: quest.id,
        stepId: step.id,
        agent: built.agent,
        event: built.event,
      };
    });
    return map;
  }, [activeQuestStepEntries, location.id]);

  const eligibleQuestStarters = useMemo(
    () =>
      getEligibleQuestStarters(
        quests,
        playerAgent,
        location,
        baseAgentsMap,
        questState,
        deadAgentIds
      ),
    [quests, playerAgent, location, baseAgentsMap, questState, deadAgentIds]
  );

  const questStarterCardsMap = useMemo(() => {
    const map: Record<string, { cardId: string; agent: Agent; event: GameEvent }> = {};
    eligibleQuestStarters.forEach((q) => {
      const built = buildQuestStarterCardAgentAndEvent(q, location.id);
      map[built.cardId] = built;
    });
    return map;
  }, [eligibleQuestStarters, location.id]);

  const resolvedAgentsMap = useMemo(() => {
    const combined: Record<string, Agent> = { ...baseAgentsMap };
    Object.keys(questStepCardsMap).forEach((cardId) => {
      combined[cardId] = questStepCardsMap[cardId].agent;
    });
    Object.keys(questStarterCardsMap).forEach((cardId) => {
      combined[cardId] = questStarterCardsMap[cardId].agent;
    });
    return combined;
  }, [baseAgentsMap, questStepCardsMap, questStarterCardsMap]);

  const playerAgentId = playerAgent?.id || 'player';

  const buildCombinedDeck = useCallback(() => {
    const baseIds = buildLocationDeck(location, baseAgentsMap, playerAgentId);
    const stepIds = Object.keys(questStepCardsMap);
    const starterIds = Object.keys(questStarterCardsMap);
    return [...stepIds, ...starterIds, ...baseIds];
  }, [location, baseAgentsMap, playerAgentId, questStepCardsMap, questStarterCardsMap]);

  const [deckIds, setDeckIds] = useState<string[]>(() => buildCombinedDeck());
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [deckSeed, setDeckSeed] = useState<number>(0);
  const [awaitingCheckResolution, setAwaitingCheckResolution] = useState<boolean>(false);
  const skipNextOutcomeAdvanceRef = useRef<boolean>(false);

  const shuffleNewLocationDeck = useCallback(() => {
    const freshIds = buildCombinedDeck();
    setDeckIds(freshIds);
    setCurrentIndex(0);
    setDeckSeed((prev) => prev + 1);
  }, [buildCombinedDeck]);

  useEffect(() => {
    shuffleNewLocationDeck();
  }, [location.id]);

  useEffect(() => {
    setDeckIds((prevIds) => {
      const stepIds = Object.keys(questStepCardsMap);
      const starterIds = Object.keys(questStarterCardsMap);
      let nextIds: string[];
      if (prevIds.length === 0) {
        nextIds = buildCombinedDeck();
      } else {
        const stillValid = prevIds.filter((id) => {
          if (isQuestStepCardId(id)) {
            return Boolean(questStepCardsMap[id]);
          }
          if (isQuestStarterCardId(id)) {
            return Boolean(questStarterCardsMap[id]);
          }
          const a = resolvedAgentsMap[id];
          return a && a.id !== playerAgentId && !a.isDead && !deadAgentSet.has(a.id) && a.stats.hp > 0;
        });

        const currentSet = new Set(stillValid);
        const newSteps: string[] = [];
        stepIds.forEach((sId) => {
          if (!currentSet.has(sId)) {
            newSteps.push(sId);
            currentSet.add(sId);
          }
        });

        const newStarters: string[] = [];
        starterIds.forEach((sId) => {
          if (!currentSet.has(sId)) {
            newStarters.push(sId);
            currentSet.add(sId);
          }
        });

        const locationIds = [
          ...(location.associatedAgentId ? [location.associatedAgentId] : []),
          ...location.presentAgentIds,
          ...(Object.values(resolvedAgentsMap) as Agent[])
            .filter(
              (a) =>
                a &&
                a.locationId === location.id &&
                a.id !== playerAgentId &&
                !isQuestStepCardId(a.id) &&
                !isQuestStarterCardId(a.id)
            )
            .map((a) => a.id),
        ];

        locationIds.forEach((id) => {
          const a = resolvedAgentsMap[id];
          if (
            a &&
            a.id !== playerAgentId &&
            !a.isDead &&
            !deadAgentSet.has(a.id) &&
            a.stats.hp > 0 &&
            !currentSet.has(id)
          ) {
            stillValid.push(id);
            currentSet.add(id);
          }
        });

        nextIds = [...newSteps, ...newStarters, ...stillValid];
      }

      const unchanged =
        prevIds.length === nextIds.length && prevIds.every((id, idx) => id === nextIds[idx]);
      if (unchanged) {
        return prevIds;
      }

      // If a brand-new quest chapter surfaced at the front of the deck, bring focus straight to it.
      const prevSet = new Set(prevIds);
      const addedStepIndex = nextIds.findIndex(
        (id) => isQuestStepCardId(id) && !prevSet.has(id)
      );
      if (addedStepIndex >= 0) {
        setCurrentIndex(addedStepIndex);
      } else {
        setCurrentIndex((prevIdx) => reconcileDeckState(prevIds, prevIdx, nextIds));
      }
      return nextIds;
    });
  }, [
    resolvedAgentsMap,
    questStepCardsMap,
    questStarterCardsMap,
    location.presentAgentIds,
    location.associatedAgentId,
    playerAgentId,
    buildCombinedDeck,
  ]);

  // When the player focuses a quest from the Journal and its chapter is in this location, jump directly to its card.
  useEffect(() => {
    if (!questState.focusedQuestId) return;
    const focusedCardIdx = deckIds.findIndex((id) => {
      if (!isQuestStepCardId(id)) return false;
      const parsed = parseQuestStepCardId(id);
      return parsed?.questId === questState.focusedQuestId;
    });
    if (focusedCardIdx >= 0) {
      setCurrentIndex(focusedCardIdx);
    }
  }, [questState.focusedQuestId, deckIds]);

  const { agent: activeCardAgent, resolvedIndex, remainingCount } = useMemo(
    () => getActiveDeckCard(deckIds, currentIndex, resolvedAgentsMap, playerAgentId),
    [deckIds, currentIndex, resolvedAgentsMap, playerAgentId]
  );

  const activeCardEvent = useMemo(() => {
    if (!activeCardAgent || !playerAgent) return null;
    if (isQuestStepCardId(activeCardAgent.id)) {
      return questStepCardsMap[activeCardAgent.id]?.event || null;
    }
    if (isQuestStarterCardId(activeCardAgent.id)) {
      return questStarterCardsMap[activeCardAgent.id]?.event || null;
    }
    return eventService.getEvent(activeCardAgent, playerAgent, location, {
      currentTurn,
      resourceNpcLastGatheredTurn,
      storyFlags,
      factionStandings,
      worldVariables,
      allAgents: resolvedAgentsMap,
      quests,
      questState,
    });
  }, [
    activeCardAgent,
    playerAgent,
    location,
    deckSeed,
    questStepCardsMap,
    questStarterCardsMap,
    currentTurn,
    resourceNpcLastGatheredTurn,
    storyFlags,
    factionStandings,
    worldVariables,
    resolvedAgentsMap,
    quests,
    questState,
  ]);

  const advanceToNextEncounter = useCallback(() => {
    setCurrentIndex((prevIdx) => {
      const currentResolved = getActiveDeckCard(
        deckIds,
        prevIdx,
        resolvedAgentsMap,
        playerAgentId
      ).resolvedIndex;
      const { nextIndex } = advanceDeckIndex(
        deckIds,
        currentResolved,
        resolvedAgentsMap,
        playerAgentId
      );
      return nextIndex;
    });
  }, [deckIds, resolvedAgentsMap, playerAgentId]);

  const [hasDiceRollStarted, setHasDiceRollStarted] = useState<boolean>(false);

  // Reset pending dice-check tracking if location or active card changes cleanly
  useEffect(() => {
    setAwaitingCheckResolution(false);
    setHasDiceRollStarted(false);
  }, [location.id, activeCardAgent?.id]);

  // If a D20 check finished rolling and went straight into Combat/Trade instead of an OutcomeCard,
  // advance deck cleanly without double-advancing when an EncounterOutcomeCard is shown.
  useEffect(() => {
    if (awaitingCheckResolution && isDiceRolling && !hasDiceRollStarted) {
      setHasDiceRollStarted(true);
      return;
    }
    if (awaitingCheckResolution && hasDiceRollStarted && !isDiceRolling) {
      if (activeEncounterOutcome) {
        // Outcome card is now displayed; clicking Continue will advance once
        setAwaitingCheckResolution(false);
        setHasDiceRollStarted(false);
        return;
      }
      if (!isOverlayBlocked) {
        setAwaitingCheckResolution(false);
        setHasDiceRollStarted(false);
        if (!skipNextOutcomeAdvanceRef.current) {
          advanceToNextEncounter();
        }
        skipNextOutcomeAdvanceRef.current = false;
      }
    }
  }, [
    awaitingCheckResolution,
    hasDiceRollStarted,
    isDiceRolling,
    activeEncounterOutcome,
    isOverlayBlocked,
    advanceToNextEncounter,
  ]);

  const handleContinueFromOutcome = useCallback(() => {
    setAwaitingCheckResolution(false);
    setHasDiceRollStarted(false);
    const shouldSkipAdvance = skipNextOutcomeAdvanceRef.current;
    skipNextOutcomeAdvanceRef.current = false;
    onDismissEncounterOutcome?.();
    if (!shouldSkipAdvance) {
      advanceToNextEncounter();
    }
  }, [onDismissEncounterOutcome, advanceToNextEncounter]);

  const handleCardOption = (option: EventOption) => {
    if (!activeCardAgent || !activeCardEvent) return;

    if (isQuestStepCardId(activeCardAgent.id)) {
      const parsed = parseQuestStepCardId(activeCardAgent.id);
      const stepOption = activeCardEvent.questStepOptions?.[option.id];
      if (parsed && stepOption) {
        skipNextOutcomeAdvanceRef.current = true;
        if (option.action?.isCheck) {
          setAwaitingCheckResolution(true);
          setHasDiceRollStarted(false);
        }
        onSelectQuestStepOption?.(parsed.questId, stepOption);
      }
      return;
    }

    if (isQuestStarterCardId(activeCardAgent.id)) {
      const questId = getQuestIdFromStarterCardId(activeCardAgent.id);
      if (questId) {
        skipNextOutcomeAdvanceRef.current = true;
        if (option.action?.type === 'ACCEPT_QUEST' || option.id.startsWith('accept_')) {
          onAcceptQuest?.(questId);
        } else {
          onRefuseQuest?.(questId);
        }
      }
      return;
    }

    skipNextOutcomeAdvanceRef.current = false;

    if (option.action?.isCheck) {
      const hasEnoughGold = !option.action.reqGold || (playerAgent?.gold || 0) >= option.action.reqGold;
      const hasRequiredItem =
        !option.action.reqItemId ||
        Boolean(
          playerAgent?.inventory?.some(
            (i) => i.itemId === option.action.reqItemId && i.quantity >= 1
          )
        );
      if (hasEnoughGold && hasRequiredItem) {
        setAwaitingCheckResolution(true);
        setHasDiceRollStarted(false);
      }
    }

    if (onEventAction) {
      onEventAction(option, activeCardEvent);
    } else {
      onAgentClick(activeCardAgent.id);
    }

    // If the action opens a sub-modal directly (Combat, Trade, Alchemy, Map, Resource Gather, Leave/Close), advance deck index now
    // Otherwise, wait for the player to read the EncounterOutcomeCard and click "Next Encounter"
    if (isDirectModalAction(option)) {
      advanceToNextEncounter();
    }
  };

  const handleSkipToNextCard = () => {
    skipNextOutcomeAdvanceRef.current = false;
    onDismissEncounterOutcome?.();
    advanceToNextEncounter();
  };

  const handleShuffleNextTurn = () => {
    onDismissEncounterOutcome?.();
    if (onPassTurn) {
      onPassTurn();
    }
    const freshIds = buildCombinedDeck();
    setDeckIds(freshIds);
    setCurrentIndex(0);
    setDeckSeed((prev) => prev + 1);
  };

  const handleCampRestDeck = () => {
    onCampRest?.();
    const freshIds = buildCombinedDeck();
    setDeckIds(freshIds);
    setCurrentIndex(0);
    setDeckSeed((prev) => prev + 1);
  };

  const isDeckExhausted = !activeCardAgent || resolvedIndex >= deckIds.length;

  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none bg-[#120f0c]">
      {/* Top-Left Hero Summary & Top-Right Unified 3-Hub Dock */}
      {playerAgent && (
        <CharacterHeader
          agent={playerAgent}
          location={location}
          activeQuestCount={activeQuestCount}
          chronicleCount={chronicleCount}
          onReset={onReset || (() => {})}
          onOpenHero={onOpenHero}
          onOpenLevelUp={onOpenLevelUp}
          onOpenInventory={onOpenInventory}
          onOpenMap={onOpenMap}
          onOpenQuests={onOpenQuests}
          onOpenChronicle={onOpenChronicle}
          onOpenSpells={onOpenSpells}
          onOpenTutorials={onOpenTutorials}
          onReplayIntro={onReplayIntro}
          onOpenSettings={onOpenSettings}
          onToggleLog={onToggleLog}
          onShuffleTurn={handleShuffleNextTurn}
          onSkipCard={handleSkipToNextCard}
          canSkipCard={!isDeckExhausted && remainingCount > 1 && !activeEncounterOutcome}
        />
      )}

      {/* Scorched Ruins Atmospheric Strip for Destroyed Locations */}
      {location.isDestroyed && (
        <div
          data-testid="destroyed-location-banner"
          className="relative z-30 px-4 py-1.5 bg-[#1e100f]/95 border-b border-[#cf564e]/40 flex items-center justify-center gap-2.5 text-center"
        >
          <Flame size={13} className="text-[#ef6a63] shrink-0" />
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#ef6a63] font-semibold shrink-0">
            Scorched Ruins · 0% Stability
          </span>
          <span className="text-xs text-[#d5b5b0] truncate max-w-xl hidden sm:inline">
            {location.destroyedSummary || location.description}
          </span>
        </div>
      )}

      {/* Main Full-Screen Interactive Perspective Stage */}
      <motion.div
        key={`stage_${location.id}`}
        initial={{ opacity: 0.72, scale: 0.992 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex-1 w-full h-full overflow-hidden flex items-center justify-center"
      >
        {activeEncounterOutcome && !isDiceRolling ? (
          <EncounterOutcomeCard
            key={activeEncounterOutcome.id}
            report={activeEncounterOutcome}
            location={location}
            onContinue={handleContinueFromOutcome}
            hasMoreEncounters={remainingCount > 1}
            isOverlayBlocked={isOverlayBlocked}
          />
        ) : !isDeckExhausted && activeCardAgent && activeCardEvent ? (
          <CardTransition
            key={`${activeCardAgent.id}_${resolvedIndex}_${deckSeed}`}
            event={activeCardEvent}
            agent={activeCardAgent}
            location={location}
            playerAgent={playerAgent}
            currentTurn={currentTurn}
            resourceNpcLastGatheredTurn={resourceNpcLastGatheredTurn}
            isOverlayBlocked={isOverlayBlocked || Boolean(activeEncounterOutcome)}
            mode={controlMode}
            onAction={handleCardOption}
            deckPositionLabel={`${resolvedIndex + 1}/${deckIds.length}`}
            remainingCards={Math.max(0, remainingCount - 1)}
            screenBackdrop={screenBackdrop}
            customScreenBackdropUrl={customScreenBackdropUrl}
            colorTheme={colorTheme}
          />
        ) : (
            <div
              key="location-cleared"
              className="relative w-full h-full flex items-center justify-center"
              style={{ backgroundColor: resolvedScreenBackdrop.baseColor }}
            >
              {resolvedScreenBackdrop.customImageUrl && (
                <img
                  src={resolvedScreenBackdrop.customImageUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
                />
              )}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: resolvedScreenBackdrop.backgroundCss }}
              />
              <div className="relative z-30 w-full max-w-sm mx-4 rounded-3xl border border-[#e8ce9e]/18 bg-[#18130f]/94 p-6 text-center shadow-2xl flex flex-col items-center gap-4 backdrop-blur-md">
                <div className="w-12 h-12 rounded-full bg-[#241d17] border border-[#dfb563]/30 flex items-center justify-center text-[#dfb563]">
                  <Layers size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-semibold text-[#f4ead5]">
                    {location.name} Cleared
                  </h3>
                  <p className="text-xs text-[#b6a68d] mt-1 leading-relaxed">
                    All encounters in{' '}
                    <span className="text-[#f4ead5] font-medium">{location.name}</span> have been
                    resolved.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5 w-full pt-1">
                  {onCampRest && (
                    <button
                      type="button"
                      data-testid="camp-rest-btn"
                      onClick={handleCampRestDeck}
                      className="flex-1 min-w-[130px] flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#dfb563] hover:bg-[#ecc981] text-[#120f0c] font-semibold text-xs transition-colors active:scale-95 cursor-pointer whitespace-nowrap"
                    >
                      <Flame size={14} />
                      Rest / Make Camp
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleShuffleNextTurn}
                    className={`flex-1 min-w-[120px] flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full font-semibold text-xs transition-colors active:scale-95 cursor-pointer whitespace-nowrap ${
                      onCampRest
                        ? 'bg-[#241d17] hover:bg-[#2f261e] text-[#f4ead5]'
                        : 'bg-[#dfb563] hover:bg-[#ecc981] text-[#120f0c]'
                    }`}
                  >
                    <Shuffle size={14} />
                    Next Turn
                  </button>
                  {onOpenMap && (
                    <button
                      type="button"
                      onClick={onOpenMap}
                      className="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#241d17] hover:bg-[#2f261e] text-[#f4ead5] font-semibold text-xs transition-colors active:scale-95 cursor-pointer whitespace-nowrap"
                    >
                      <Compass size={14} />
                      Open Map
                    </button>
                  )}
                </div>
              </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
