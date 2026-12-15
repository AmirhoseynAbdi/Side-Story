import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { WorldMap } from './WorldMap';
import { WorldNode, Agent, QuestDefinition, PlayerQuestState } from '../types';
import { mapService } from '../services/mapService';
import { audioService } from '../services/audioService';
import { assetService } from '../services/assetService';
import { getPackMapTitle } from '../services/packContentService';
import { getQuestLocationMarkers } from '../services/questService';
import { PrologueProgressSummary } from '../services/prologueService';
import { Lock, FastForward } from 'lucide-react';

interface MapModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodes: Record<string, WorldNode>;
  playerAgent?: Agent;
  quests?: QuestDefinition[];
  questState?: PlayerQuestState;
  agentsMap?: Record<string, Agent>;
  deadAgentIds?: string[];
  initialFocusedLocationId?: string | null;
  prologueSummary?: PrologueProgressSummary;
  onSkipPrologue?: () => void;
  onTravel?: (toNodeId: string) => void;
  onFocusQuest?: (questId: string) => void;
}

function formatFactionName(raw?: string): string {
  if (!raw) return 'Neutral';
  const upper = raw.trim().toUpperCase();
  if (upper === 'GCPD') return 'GCPD';
  return raw
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const MapModal: React.FC<MapModalProps> = ({
  isOpen,
  onClose,
  nodes,
  playerAgent,
  quests = [],
  questState,
  agentsMap = {},
  deadAgentIds = [],
  initialFocusedLocationId,
  prologueSummary,
  onSkipPrologue,
  onTravel,
  onFocusQuest,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | undefined>(undefined);
  const wasOpenRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();

  // Only initialize selection when the modal opens or when an explicit focused location changes.
  // Never reset the user's clicked pin just because playerAgent or nodes re-render.
  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;

    if (!isOpen) return;

    if (initialFocusedLocationId && nodes[initialFocusedLocationId]) {
      setSelectedNodeId(initialFocusedLocationId);
      return;
    }

    if (justOpened) {
      if (playerAgent?.locationId && nodes[playerAgent.locationId]) {
        setSelectedNodeId(playerAgent.locationId);
      } else {
        const firstId = Object.keys(nodes)[0];
        setSelectedNodeId(firstId);
      }
      return;
    }

    if (selectedNodeId && !nodes[selectedNodeId]) {
      setSelectedNodeId(playerAgent?.locationId || Object.keys(nodes)[0]);
    }
  }, [isOpen, initialFocusedLocationId, playerAgent?.locationId, nodes, selectedNodeId]);

  const questLocationMarkers = useMemo(() => {
    if (!questState || quests.length === 0) return {};
    return getQuestLocationMarkers(quests, questState, nodes, agentsMap, playerAgent, deadAgentIds);
  }, [quests, questState, nodes, agentsMap, playerAgent, deadAgentIds]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        audioService.playUiSound('click');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleNodeClick = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    audioService.playUiSound('click');
  };

  const selectedNode = selectedNodeId ? nodes[selectedNodeId] : null;
  const currentLocationId = playerAgent?.locationId;
  const reachableNodeIds = currentLocationId
    ? mapService.getValidNeighbors(currentLocationId, nodes)
    : [];

  const handleTravelClick = (targetId?: string) => {
    const destId = targetId || selectedNodeId;
    if (onTravel && destId) {
      onTravel(destId);
      onClose();
    }
  };

  let travelCheck = null;
  if (playerAgent && selectedNodeId) {
    travelCheck = mapService.canTravel(playerAgent, selectedNodeId, nodes);
  }

  // Sort reachable destinations first, then current location, then unlocked, then sealed/locked
  const sortedNodes: WorldNode[] = (Object.values(nodes) as WorldNode[]).sort((a, b) => {
    const rank = (n: WorldNode) => {
      if (n.isLocked) return 3;
      if (reachableNodeIds.includes(n.id)) return 0;
      if (n.id === currentLocationId) return 1;
      return 2;
    };
    const diff = rank(a) - rank(b);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });

  const mapTitle = getPackMapTitle(assetService.getPackAssetTheme());

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center p-0 sm:p-4 bg-[#090705]/90"
    >
      <motion.div
        data-testid="map-hub-modal"
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.975, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl rpg-modal-frame flex flex-col h-[100dvh] sm:h-auto sm:max-h-[92vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex justify-between items-center gap-2 px-4 sm:px-6 py-3 sm:py-3.5 rpg-modal-header shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-serif text-[#f4ead5] font-semibold tracking-tight truncate">
              {mapTitle}
            </h2>
            <p className="hidden sm:block text-[11px] text-[#b6a68d]">
              Click any pin on the map or pick a neighboring destination to travel
            </p>
          </div>
          <button
            type="button"
            data-testid="close-map-btn"
            onClick={onClose}
            aria-label="Close World Map"
            className="text-[#b6a68d] hover:text-[#f4ead5] min-w-[36px] min-h-[36px] p-1.5 rpg-btn-iron transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Playable Prologue Frontier Banner inside Map */}
        {prologueSummary?.isActive && (
          <div
            data-testid="map-prologue-banner"
            className="px-3.5 sm:px-6 py-2 bg-[#231b12] border-y border-[#dfb563]/30 flex flex-wrap items-center justify-between gap-2 shrink-0"
          >
            <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
              <Lock size={13} className="text-[#dfb563] shrink-0 mt-0.5 sm:mt-0" />
              <div className="min-w-0 text-xs text-[#e5d7be] leading-snug">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#dfb563] font-semibold mr-2">
                  {prologueSummary.unlockedCount}/{prologueSummary.totalCount} Regions Open
                </span>
                <span>
                  Break the blockade at Southgate Watch to unlock the full realm map and all factions.
                </span>
              </div>
            </div>
            {onSkipPrologue && (
              <button
                type="button"
                data-testid="map-skip-prologue-btn"
                onClick={onSkipPrologue}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#dfb563]/15 hover:bg-[#dfb563]/28 border border-[#dfb563]/40 text-[11px] font-medium text-[#f4ead5] transition-colors cursor-pointer shrink-0"
              >
                <FastForward size={11} className="text-[#dfb563]" />
                <span>Unlock Whole Realm Now</span>
              </button>
            )}
          </div>
        )}

        {/* Responsive 2-Column Body on Desktop, Stacked Scroll on Mobile */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden bg-[#120f0c]">
          {/* Left Pane: Full Interactive World Map */}
          <div className="p-3.5 sm:p-5 lg:w-[56%] flex items-center justify-center shrink-0">
            <div className="w-full max-w-[530px] mx-auto">
              <WorldMap
                nodes={nodes}
                activeNodeId={currentLocationId}
                selectedNodeId={selectedNodeId}
                reachableNodeIds={reachableNodeIds}
                questLocationMarkers={questLocationMarkers}
                onNodeClick={handleNodeClick}
              />
            </div>
          </div>

          {/* Right Pane: Selected Location Details + Realm Destinations */}
          <div className="flex-1 min-h-0 flex flex-col lg:overflow-hidden bg-[#16120e]">
            {/* Selected Location Details / Travel CTA */}
            <div className="px-4 sm:px-5 py-4 bg-[#1d1712] shrink-0">
              {selectedNode ? (
                <div className="flex flex-col gap-2.5">
                  <div className="flex justify-between items-start gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-serif font-semibold text-[#f4ead5] truncate">
                        {selectedNode.name}
                      </h3>
                      <p
                        className={`text-[11px] ${
                          selectedNode.isDestroyed ? 'text-[#ef6a63] font-mono uppercase' : 'text-[#dfb563]'
                        }`}
                      >
                        {selectedNode.isDestroyed
                          ? 'SCORCHED RUINS · Survivors & Scavengers'
                          : `${selectedNode.type} · ${
                              assetService.resolveStageBackground(
                                selectedNode.backgroundImage,
                                `${selectedNode.name} ${selectedNode.type}`,
                                undefined,
                                selectedNode.environmentTheme
                              ).label
                            }`}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] text-[#b6a68d]">
                        {selectedNode.isDestroyed
                          ? 'Unclaimed Ruins'
                          : formatFactionName(selectedNode.controllingFaction)}
                      </div>
                      <div
                        className={`text-[11px] font-mono tabular-nums ${
                          selectedNode.isDestroyed ? 'text-[#ef6a63] font-semibold' : 'text-[#f4ead5]'
                        }`}
                      >
                        Stability {selectedNode.stability}%
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#b6a68d] leading-relaxed">{selectedNode.description}</p>
                  {selectedNode.isLocked && (
                    <div
                      data-testid="map-selected-locked-notice"
                      className="px-2.5 py-2 rounded-lg bg-[#211a12] border border-[#dfb563]/35 text-[11px] text-[#e5d7be] leading-snug flex items-start gap-2"
                    >
                      <Lock size={13} className="text-[#dfb563] shrink-0 mt-0.5" />
                      <span>
                        {selectedNode.lockReason ||
                          'Sealed behind the border blockade until you finish the prologue.'}
                      </span>
                    </div>
                  )}
                  {selectedNode.isDestroyed && selectedNode.destroyedSummary && (
                    <div className="px-2.5 py-2 rounded-lg bg-[#241110] border border-[#cf564e]/40 text-[11px] text-[#f3a6a1] leading-snug">
                      {selectedNode.destroyedSummary}
                    </div>
                  )}

                  {/* Quest Hook on Selected Location */}
                  {(() => {
                    const marker = questLocationMarkers[selectedNode.id];
                    const activeEntry = marker?.activeSteps?.[0];
                    const availableQuest = marker?.availableQuests?.[0];
                    if (!activeEntry && !availableQuest) return null;
                    const isHere = selectedNode.id === currentLocationId;
                    return (
                      <div className="mt-0.5 p-2.5 rounded-lg bg-[#120f0c] ring-1 ring-[#dfb563]/35 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono uppercase text-[#dfb563]">
                            {activeEntry
                              ? '★ Active Quest Chapter in Deck'
                              : '! New Quest Available in Deck'}
                          </div>
                          <div className="text-xs font-serif font-semibold text-[#f4ead5] truncate">
                            {activeEntry
                              ? `${activeEntry.quest.title} — ${activeEntry.step.title}`
                              : availableQuest!.title}
                          </div>
                          {activeEntry?.step.objective && (
                            <div className="text-[11px] text-[#b6a68d] truncate mt-0.5">
                              {activeEntry.step.objective}
                            </div>
                          )}
                        </div>
                        {activeEntry && isHere && onFocusQuest && (
                          <button
                            type="button"
                            data-testid={`map-focus-quest-${activeEntry.quest.id}`}
                            onClick={() => {
                              onClose();
                              onFocusQuest(activeEntry.quest.id);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#dfb563] hover:bg-[#ecc981] text-[#120f0c] font-semibold text-[11px] uppercase tracking-wider cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                          >
                            Open in Deck
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {selectedNodeId !== currentLocationId ? (
                    <div className="mt-1 pt-2.5 bg-[#16120e] -mx-4 sm:-mx-5 px-4 sm:px-5 pb-0.5 rounded-b-none">
                      {travelCheck?.allowed ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs text-[#b6a68d]">
                            Travel Cost{' '}
                            <span className="text-[#f4ead5] font-mono font-semibold tabular-nums">
                              {travelCheck.cost?.turns || 1} Turn
                            </span>
                          </div>
                          <button
                            type="button"
                            data-testid="map-selected-travel-btn"
                            onClick={() => handleTravelClick(selectedNodeId)}
                            className="px-4 py-1.5 bg-[#dfb563] text-[#120f0c] font-semibold uppercase tracking-wider text-xs rounded-lg hover:bg-[#ecc981] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Travel Here
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 opacity-85">
                          <div className="text-xs text-[#cf564e] font-medium">
                            {travelCheck?.reason || 'Not directly connected — travel via a neighboring road.'}
                          </div>
                          <button
                            type="button"
                            disabled
                            className="px-3 py-1.5 bg-white/[0.04] text-[#b6a68d]/60 font-semibold uppercase tracking-wider text-xs rounded-lg cursor-not-allowed whitespace-nowrap shrink-0"
                          >
                            {selectedNode.isLocked ? 'Sealed' : 'Distant'}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-1 pt-2 flex items-center justify-between text-xs">
                      <span className="text-[#6c9be8] font-mono uppercase tracking-wider font-semibold">
                        Current Location
                      </span>
                      <span className="text-[#b6a68d] font-mono text-[11px]">
                        {reachableNodeIds.length} adjacent routes
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-[#b6a68d] text-xs py-2">
                  Select a location on the map to inspect details or travel.
                </div>
              )}
            </div>

            {/* Borderless Destination Directory */}
            <div className="p-3.5 sm:p-4 flex-1 lg:overflow-y-auto space-y-2">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-[#b6a68d] mb-1.5 px-1">
                <span>Destinations ({sortedNodes.length})</span>
                <span className="text-[#59a976] font-mono">{reachableNodeIds.length} Reachable</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {sortedNodes.map((node) => {
                  const isCurrent = node.id === currentLocationId;
                  const isReachable = reachableNodeIds.includes(node.id);
                  const isSelected = node.id === selectedNodeId;
                  const stageBg = assetService.resolveStageBackground(
                    node.backgroundImage,
                    `${node.name} ${node.type}`,
                    undefined,
                    node.environmentTheme
                  );
                  return (
                    <div
                      key={node.id}
                      onClick={() => handleNodeClick(node.id)}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#2a221b] ring-1 ring-[#dfb563]/65'
                          : isReachable
                            ? 'bg-[#1b1a15] hover:bg-[#232018]'
                            : 'bg-[#191511]/85 opacity-75 hover:opacity-100 hover:bg-[#201b16]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {isReachable && !isCurrent && (
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-full bg-[#55c67a] shrink-0"
                            />
                          )}
                          {isCurrent && (
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-full bg-[#dfb563] shrink-0"
                            />
                          )}
                          <span className="text-xs font-serif font-semibold text-[#f4ead5] truncate">
                            {node.name}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#b6a68d]/85 truncate mt-0.5">
                          {node.isLocked ? (
                            <span className="text-[#dfb563]/85 font-mono uppercase font-semibold">
                              Sealed
                            </span>
                          ) : node.isDestroyed ? (
                            <span className="text-[#ef6a63] font-mono uppercase font-semibold">
                              Ruined
                            </span>
                          ) : (
                            stageBg.label
                          )}{' '}
                          ·{' '}
                          {node.isLocked
                            ? 'Unlocks after Prologue'
                            : isCurrent
                              ? 'You are here'
                              : isReachable
                                ? '1 Turn Travel'
                                : 'Via neighboring route'}
                          {!node.isLocked && questLocationMarkers[node.id]?.activeSteps?.[0] ? (
                            <span className="text-[#dfb563] font-medium">
                              {' '}· ★ {questLocationMarkers[node.id].activeSteps[0].quest.title}
                            </span>
                          ) : !node.isLocked && questLocationMarkers[node.id]?.availableQuests?.[0] ? (
                            <span className="text-[#ecc981]">
                              {' '}· ! {questLocationMarkers[node.id].availableQuests[0].title}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {node.isLocked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[#9d8e77] shrink-0 whitespace-nowrap">
                          <Lock size={10} />
                          Sealed
                        </span>
                      ) : isCurrent ? (
                        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#6c9be8] shrink-0 whitespace-nowrap">
                          Current
                        </span>
                      ) : isReachable ? (
                        <button
                          type="button"
                          data-testid={`map-travel-${node.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTravelClick(node.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#dfb563] hover:bg-[#ecc981] text-[#120f0c] font-semibold text-[10px] uppercase tracking-wider shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Travel
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
