import React, { useEffect, useMemo, useState } from 'react';
import {
  Agent,
  ItemDefinition,
  SkillTreeConfig,
  SkillTreeNode,
  SkillUpgradePaymentMethod,
} from '../types';
import { ITEM_DEFINITIONS } from '../static/itemData';
import { ABILITIES } from '../static/abilityData';
import { SPELLS } from '../static/spellData';
import { audioService } from '../services/audioService';
import {
  SkillUpgradeResult,
  countOwnedItem,
  evaluateSkillNodeUpgrade,
  findSpellByIdOrKey,
  getSkillTreeRequiredItemIds,
  getTotalUnlockedSkillRanks,
} from '../services/skillTreeService';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  Crown,
  Eye,
  Feather,
  Flame,
  Gem,
  GitBranch,
  Heart,
  LayoutList,
  Lock,
  Moon,
  ScrollText,
  Shield,
  Sparkles,
  Star,
  Sword,
  X,
  Zap,
} from 'lucide-react';

interface SkillTreeViewProps {
  agent: Agent;
  skillTree: SkillTreeConfig;
  itemsCatalog?: Record<string, ItemDefinition>;
  onUpgradeNode: (nodeId: string, paymentMethod: SkillUpgradePaymentMethod) => SkillUpgradeResult;
}

export const renderSkillIcon = (iconName: string, size = 18, className = '') => {
  switch ((iconName || '').toLowerCase()) {
    case 'shield':
      return <Shield size={size} className={className} />;
    case 'heart':
      return <Heart size={size} className={className} />;
    case 'sword':
    case 'dagger':
      return <Sword size={size} className={className} />;
    case 'crown':
      return <Crown size={size} className={className} />;
    case 'compass':
      return <Compass size={size} className={className} />;
    case 'feather':
      return <Feather size={size} className={className} />;
    case 'eye':
      return <Eye size={size} className={className} />;
    case 'moon':
      return <Moon size={size} className={className} />;
    case 'book':
      return <BookOpen size={size} className={className} />;
    case 'flame':
      return <Flame size={size} className={className} />;
    case 'star':
      return <Star size={size} className={className} />;
    case 'zap':
      return <Zap size={size} className={className} />;
    case 'gem':
      return <Gem size={size} className={className} />;
    case 'scroll':
      return <ScrollText size={size} className={className} />;
    case 'award':
      return <Award size={size} className={className} />;
    default:
      return <Sparkles size={size} className={className} />;
  }
};

const formatBonusChips = (node: SkillTreeNode): string[] => {
  const list: string[] = [];
  const b = node.bonuses || {};
  if (b.str) list.push(`${b.str > 0 ? '+' : ''}${b.str} STR`);
  if (b.dex) list.push(`${b.dex > 0 ? '+' : ''}${b.dex} DEX`);
  if (b.con) list.push(`${b.con > 0 ? '+' : ''}${b.con} CON`);
  if (b.int) list.push(`${b.int > 0 ? '+' : ''}${b.int} INT`);
  if (b.wis) list.push(`${b.wis > 0 ? '+' : ''}${b.wis} WIS`);
  if (b.cha) list.push(`${b.cha > 0 ? '+' : ''}${b.cha} CHA`);
  if (b.maxHp) list.push(`+${b.maxHp} Max HP`);
  if (b.maxMana) list.push(`+${b.maxMana} Max MP`);
  if (b.maxStamina) list.push(`+${b.maxStamina} Max Stamina`);
  if (b.ac) list.push(`+${b.ac} AC`);
  if (node.bonusGold) list.push(`+${node.bonusGold}g`);
  return list;
};

const NODE_WIDTH = 176;
const NODE_HEIGHT = 82;
const COL_GAP = 32;
const ROW_GAP = 42;
const PAD_X = 24;
const PAD_Y = 20;

const useIsDesktopViewport = (): boolean => {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
    return window.matchMedia('(min-width: 1024px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
};

export const SkillTreeView: React.FC<SkillTreeViewProps> = ({
  agent,
  skillTree,
  itemsCatalog = ITEM_DEFINITIONS,
  onUpgradeNode,
}) => {
  const isDesktop = useIsDesktopViewport();
  const [selectedNodeId, setSelectedNodeId] = useState<string>(skillTree.nodes[0]?.id || '');
  const [activeBranchFilter, setActiveBranchFilter] = useState<string>(
    () => skillTree.branches[0]?.id || 'ALL'
  );
  const [mobileViewMode, setMobileViewMode] = useState<'list' | 'graph'>('list');
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // Keep selected branch valid if skillTree changes across packs
  useEffect(() => {
    if (
      activeBranchFilter !== 'ALL' &&
      !skillTree.branches.some((b) => b.id === activeBranchFilter)
    ) {
      setActiveBranchFilter(skillTree.branches[0]?.id || 'ALL');
    }
  }, [activeBranchFilter, skillTree.branches]);

  const selectedNode = useMemo(
    () => skillTree.nodes.find((n) => n.id === selectedNodeId) || skillTree.nodes[0] || null,
    [skillTree.nodes, selectedNodeId]
  );

  const branchById = useMemo(() => {
    const map: Record<string, (typeof skillTree.branches)[number]> = {};
    skillTree.branches.forEach((b) => {
      map[b.id] = b;
    });
    return map;
  }, [skillTree.branches]);

  const evaluationsById = useMemo(() => {
    const map: Record<string, ReturnType<typeof evaluateSkillNodeUpgrade>> = {};
    skillTree.nodes.forEach((n) => {
      map[n.id] = evaluateSkillNodeUpgrade(agent, skillTree, n.id, itemsCatalog);
    });
    return map;
  }, [agent, skillTree, itemsCatalog]);

  const layout = useMemo(() => {
    const branchIndex: Record<string, number> = {};
    skillTree.branches.forEach((b, i) => {
      branchIndex[b.id] = i;
    });

    let maxCol = Math.max(2, skillTree.branches.length - 1);
    let maxTier = 0;

    const positions: Record<string, { x: number; y: number; col: number; tier: number }> = {};
    const occupied = new Set<string>();

    skillTree.nodes.forEach((node) => {
      let col = typeof node.column === 'number' ? node.column : branchIndex[node.branchId] ?? 0;
      const tier = Math.max(0, node.tier || 0);
      while (occupied.has(`${col}:${tier}`)) {
        col += 1;
      }
      occupied.add(`${col}:${tier}`);
      maxCol = Math.max(maxCol, col);
      maxTier = Math.max(maxTier, tier);
      positions[node.id] = {
        col,
        tier,
        x: PAD_X + col * (NODE_WIDTH + COL_GAP),
        y: PAD_Y + tier * (NODE_HEIGHT + ROW_GAP),
      };
    });

    const width = PAD_X * 2 + (maxCol + 1) * NODE_WIDTH + maxCol * COL_GAP;
    const height = PAD_Y * 2 + (maxTier + 1) * NODE_HEIGHT + maxTier * ROW_GAP;

    return { positions, width, height, maxCol, maxTier };
  }, [skillTree.branches, skillTree.nodes]);

  const requiredItems = useMemo(() => {
    if (!skillTree.allowItemUpgrade) return [];
    return getSkillTreeRequiredItemIds(skillTree).map((itemId) => ({
      itemId,
      name: itemsCatalog[itemId]?.name || itemId,
      owned: countOwnedItem(agent, itemId),
    }));
  }, [agent, skillTree, itemsCatalog]);

  // Mobile tiered node groups for the active branch (or all branches)
  const mobileTierGroups = useMemo(() => {
    const filtered =
      activeBranchFilter === 'ALL'
        ? skillTree.nodes
        : skillTree.nodes.filter((n) => n.branchId === activeBranchFilter);

    const byTier = new Map<number, SkillTreeNode[]>();
    filtered.forEach((node) => {
      const tier = Math.max(0, node.tier || 0);
      const list = byTier.get(tier) || [];
      list.push(node);
      byTier.set(tier, list);
    });

    return Array.from(byTier.entries())
      .sort(([a], [b]) => a - b)
      .map(([tier, nodes]) => ({
        tier,
        nodes: [...nodes].sort((a, b) => (a.column ?? 0) - (b.column ?? 0)),
      }));
  }, [skillTree.nodes, activeBranchFilter]);

  const branchStatsById = useMemo(() => {
    const map: Record<string, { unlocked: number; total: number; ready: number }> = {};
    skillTree.branches.forEach((b) => {
      map[b.id] = { unlocked: 0, total: 0, ready: 0 };
    });
    skillTree.nodes.forEach((node) => {
      const bucket = map[node.branchId];
      if (!bucket) return;
      const ev = evaluationsById[node.id];
      bucket.total += node.maxRank || 1;
      bucket.unlocked += ev?.currentRank || 0;
      if (ev?.canUpgrade && !ev.isMaxed) bucket.ready += 1;
    });
    return map;
  }, [skillTree.branches, skillTree.nodes, evaluationsById]);

  const totalRanks = getTotalUnlockedSkillRanks(agent);
  const totalPossibleRanks = skillTree.nodes.reduce((sum, n) => sum + (n.maxRank || 1), 0);

  const selectedEval = selectedNode ? evaluationsById[selectedNode.id] : null;
  const selectedBranch = selectedNode ? branchById[selectedNode.branchId] : null;

  const handleSelectNode = (nodeId: string, openDrawerOnMobile = true) => {
    audioService.playUiSound('click');
    setSelectedNodeId(nodeId);
    if (!isDesktop && openDrawerOnMobile) {
      setMobileInspectorOpen(true);
    }
  };

  const handleUpgrade = (method: SkillUpgradePaymentMethod) => {
    if (!selectedNode) return;
    const res = onUpgradeNode(selectedNode.id, method);
    if (res.applied) {
      setFeedback({
        tone: 'ok',
        text: `Unlocked ${selectedNode.title} Rank ${res.newRank}${
          res.grantedSummary.length > 0 ? ` (${res.grantedSummary.join(', ')})` : ''
        }.`,
      });
    } else {
      audioService.playUiSound('click');
      setFeedback({
        tone: 'err',
        text: res.error || 'Unable to unlock this skill right now.',
      });
    }
    setTimeout(() => setFeedback(null), 3600);
  };

  const renderConstellationGraph = () => (
    <div
      className="relative rounded-xl bg-[#16120e] border border-white/[0.07] overflow-auto"
      style={{ minHeight: isDesktop ? Math.max(420, layout.height + 12) : undefined }}
    >
      <div className="relative" style={{ width: layout.width, height: layout.height }}>
        {/* SVG Prerequisite Connectors */}
        <svg
          width={layout.width}
          height={layout.height}
          className="absolute inset-0 pointer-events-none"
        >
          {skillTree.nodes.map((node) => {
            const childPos = layout.positions[node.id];
            if (!childPos) return null;
            const childEval = evaluationsById[node.id];
            const branchColor = branchById[node.branchId]?.accentColor || '#dfb563';

            return (node.prerequisiteNodeIds || []).map((prereqId) => {
              const parentPos = layout.positions[prereqId];
              if (!parentPos) return null;
              const parentRank = agent.skillTreeRanks?.[prereqId] || 0;
              const isUnlockedEdge = parentRank > 0 && (childEval?.currentRank || 0) > 0;
              const isReadyEdge = parentRank > 0 && !isUnlockedEdge;

              const x1 = parentPos.x + NODE_WIDTH / 2;
              const y1 = parentPos.y + NODE_HEIGHT;
              const x2 = childPos.x + NODE_WIDTH / 2;
              const y2 = childPos.y;
              const midY = (y1 + y2) / 2;

              return (
                <path
                  key={`${prereqId}->${node.id}`}
                  d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                  fill="none"
                  stroke={
                    isUnlockedEdge
                      ? branchColor
                      : isReadyEdge
                        ? '#dfb563'
                        : 'rgba(255,255,255,0.14)'
                  }
                  strokeWidth={isUnlockedEdge ? 2.5 : isReadyEdge ? 1.8 : 1.4}
                  strokeDasharray={isReadyEdge ? '4 4' : undefined}
                  opacity={isUnlockedEdge ? 0.92 : isReadyEdge ? 0.72 : 0.6}
                />
              );
            });
          })}
        </svg>

        {/* Interactive Skill Nodes */}
        {skillTree.nodes.map((node) => {
          const pos = layout.positions[node.id];
          const ev = evaluationsById[node.id];
          if (!pos || !ev) return null;
          const branch = branchById[node.branchId];
          const accent = branch?.accentColor || '#dfb563';
          const isSelected = selectedNode?.id === node.id;
          const isUnlocked = ev.currentRank > 0;
          const isLocked = !ev.meetsPrerequisites || !ev.meetsLevel;

          const costSnippets: string[] = [];
          if (ev.activeSkillPointCost > 0) costSnippets.push(`${ev.activeSkillPointCost} SP`);
          if (ev.activeXpCost > 0) costSnippets.push(`${ev.activeXpCost} XP`);
          if (ev.activeItemCosts.length > 0) {
            costSnippets.push(
              ev.activeItemCosts
                .map((c) => `${c.required}× ${c.itemName.split(' ')[0]}`)
                .join('+')
            );
          }

          return (
            <button
              key={node.id}
              type="button"
              data-testid={`skill-node-${node.id}`}
              onClick={() => handleSelectNode(node.id, true)}
              style={{
                left: pos.x,
                top: pos.y,
                width: NODE_WIDTH,
                height: NODE_HEIGHT,
                borderColor: isSelected
                  ? '#dfb563'
                  : isUnlocked
                    ? `${accent}aa`
                    : ev.canUpgrade
                      ? 'rgba(223,181,99,0.55)'
                      : 'rgba(255,255,255,0.1)',
              }}
              className={`absolute rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-[#241c14] shadow-lg'
                  : isUnlocked
                    ? 'bg-[#1c1611] hover:bg-[#231b14]'
                    : isLocked
                      ? 'bg-[#13100d] opacity-70 hover:opacity-95'
                      : 'bg-[#19140f] hover:bg-[#221b14]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isUnlocked ? `${accent}26` : 'rgba(255,255,255,0.05)',
                      color: isUnlocked ? accent : ev.canUpgrade ? '#dfb563' : '#8e7f69',
                    }}
                  >
                    {isLocked && !isUnlocked ? (
                      <Lock size={14} />
                    ) : (
                      renderSkillIcon(node.icon, 15)
                    )}
                  </span>
                  <span className="text-xs font-semibold text-[#f4ead5] leading-tight line-clamp-2">
                    {node.title}
                  </span>
                </div>

                <span
                  className={`text-[10px] font-mono tabular-nums shrink-0 ${
                    ev.isMaxed
                      ? 'text-[#7ec99b] font-bold'
                      : ev.canUpgrade
                        ? 'text-[#dfb563] font-semibold'
                        : 'text-[#8e7f69]'
                  }`}
                >
                  {ev.currentRank}/{ev.maxRank}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-[#9f8f77] truncate">
                <span className="truncate">
                  {ev.isMaxed
                    ? 'Mastered'
                    : costSnippets.join(ev.upgradeRule === 'ALL_REQUIRED' ? ' + ' : ' · ') ||
                      'Disabled'}
                </span>
                {ev.canUpgrade && !ev.isMaxed && (
                  <span className="text-[#dfb563] shrink-0">Ready</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderInspectorBody = () => {
    if (!selectedNode || !selectedEval) {
      return (
        <div className="text-xs text-[#9f8f77]">
          Select a skill node to inspect its effects and upgrade options.
        </div>
      );
    }

    return (
      <>
        {/* Header */}
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: `${selectedBranch?.accentColor || '#dfb563'}22`,
              color: selectedBranch?.accentColor || '#dfb563',
            }}
          >
            {renderSkillIcon(selectedNode.icon, 21)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-base font-serif font-semibold text-[#f4ead5] leading-snug">
                {selectedNode.title}
              </h4>
              <span className="text-xs font-mono tabular-nums text-[#dfb563] shrink-0">
                Rank {selectedEval.currentRank}/{selectedEval.maxRank}
              </span>
            </div>
            <p className="text-[11px] text-[#9f8f77] mt-0.5">
              {selectedBranch?.name || 'Mastery'} · Tier {selectedNode.tier + 1}
              {selectedNode.minLevel && selectedNode.minLevel > 1
                ? ` · Lv.${selectedNode.minLevel}+`
                : ''}
            </p>
          </div>
        </div>

        <p className="text-xs sm:text-[13px] text-[#d9cbb3] leading-relaxed">
          {selectedNode.description}
        </p>

        {/* Effects / Per-Rank Rewards */}
        <div className="rounded-xl bg-[#120f0c] border border-white/[0.06] p-3 space-y-2">
          <div className="text-[11px] font-semibold text-[#dfb563]">Effects Per Rank</div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#e6dac4]">
            {formatBonusChips(selectedNode).map((chip) => (
              <span key={chip}>{chip}</span>
            ))}
            {formatBonusChips(selectedNode).length === 0 &&
              !selectedNode.unlockAbilityId &&
              !selectedNode.unlockSpellId && (
                <span className="text-[#8e7f69]">Passive mastery unlock</span>
              )}
          </div>

          {selectedNode.unlockAbilityId && (
            <div className="pt-1.5 border-t border-white/[0.06] text-xs text-[#d9cbb3]">
              <span className="text-[#9f8f77]">Unlocks Ability: </span>
              <span className="font-semibold text-[#f4ead5]">
                {ABILITIES[selectedNode.unlockAbilityId]?.name || selectedNode.unlockAbilityId}
              </span>
            </div>
          )}

          {selectedNode.unlockSpellId && (
            <div className="pt-1.5 border-t border-white/[0.06] text-xs text-[#d9cbb3]">
              <span className="text-[#9f8f77]">Unlocks Spell: </span>
              <span className="font-semibold text-[#f4ead5]">
                {findSpellByIdOrKey(selectedNode.unlockSpellId, SPELLS)?.name ||
                  selectedNode.unlockSpellId}
              </span>
            </div>
          )}
        </div>

        {/* Prerequisites & Level Gate */}
        {(selectedNode.prerequisiteNodeIds.length > 0 || (selectedNode.minLevel || 1) > 1) && (
          <div className="rounded-xl bg-[#120f0c] border border-white/[0.06] p-3 space-y-1.5 text-xs">
            <div className="text-[11px] font-semibold text-[#b6a68d]">Requirements</div>
            {(selectedNode.minLevel || 1) > 1 && (
              <div
                className={`flex items-center justify-between font-mono tabular-nums ${
                  selectedEval.meetsLevel ? 'text-[#7ec99b]' : 'text-[#e07a6b]'
                }`}
              >
                <span>Hero Level {selectedNode.minLevel}</span>
                <span>{selectedEval.meetsLevel ? 'Met' : `Lv.${agent.level}`}</span>
              </div>
            )}
            {selectedNode.prerequisiteNodeIds.map((pid) => {
              const prereq = skillTree.nodes.find((n) => n.id === pid);
              const met = (agent.skillTreeRanks?.[pid] || 0) >= 1;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => handleSelectNode(pid, true)}
                  className={`w-full py-1 flex items-center justify-between text-left hover:underline cursor-pointer ${
                    met ? 'text-[#7ec99b]' : 'text-[#e07a6b]'
                  }`}
                >
                  <span className="truncate pr-2">{prereq?.title || pid}</span>
                  <span className="font-mono text-[11px] shrink-0">
                    {met ? 'Unlocked' : 'Locked'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Upgrade Cost & Payment Actions */}
        <div className="rounded-xl bg-[#120f0c] border border-white/[0.06] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#dfb563]">Upgrade Path</span>
            <span className="text-[10px] font-mono text-[#9f8f77]">
              {selectedEval.upgradeRule === 'ALL_REQUIRED'
                ? 'Requires All Costs'
                : 'Choose Any Option'}
            </span>
          </div>

          {selectedEval.isMaxed ? (
            <div className="flex items-center gap-2 text-xs font-medium text-[#7ec99b] py-1">
              <Check size={15} />
              <span>Fully mastered at maximum rank.</span>
            </div>
          ) : !selectedEval.meetsPrerequisites || !selectedEval.meetsLevel ? (
            <div className="text-xs text-[#e07a6b] leading-relaxed">
              {selectedEval.blockReason}
            </div>
          ) : !selectedEval.hasAnyConfiguredCost ? (
            <div className="text-xs text-[#9f8f77]">{selectedEval.blockReason}</div>
          ) : selectedEval.upgradeRule === 'ALL_REQUIRED' ? (
            <div className="space-y-2.5">
              <div className="space-y-1.5 text-xs font-mono tabular-nums">
                {selectedEval.activeSkillPointCost > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#d9cbb3]">Skill Points</span>
                    <span
                      className={
                        selectedEval.canAffordSkillPoints ? 'text-[#7ec99b]' : 'text-[#e07a6b]'
                      }
                    >
                      {agent.skillPoints || 0} / {selectedEval.activeSkillPointCost}
                    </span>
                  </div>
                )}
                {selectedEval.activeXpCost > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#d9cbb3]">Experience (XP)</span>
                    <span
                      className={selectedEval.canAffordXp ? 'text-[#7ec99b]' : 'text-[#e07a6b]'}
                    >
                      {agent.stats.xp} / {selectedEval.activeXpCost}
                    </span>
                  </div>
                )}
                {selectedEval.activeItemCosts.map((ic) => (
                  <div key={ic.itemId} className="flex items-center justify-between gap-2">
                    <span className="text-[#d9cbb3] truncate">{ic.itemName}</span>
                    <span className={ic.satisfied ? 'text-[#7ec99b]' : 'text-[#e07a6b]'}>
                      {ic.owned} / {ic.required}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                data-testid="skill-upgrade-all-required"
                disabled={!selectedEval.availableMethods.includes('ALL_REQUIRED')}
                onClick={() => handleUpgrade('ALL_REQUIRED')}
                className={`w-full min-h-[44px] py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedEval.availableMethods.includes('ALL_REQUIRED')
                    ? 'bg-[#dfb563] hover:bg-[#ebd08c] text-[#120f0c] cursor-pointer'
                    : 'bg-[#1c1712] text-[#7c6f5c] cursor-not-allowed'
                }`}
              >
                Unlock Rank {selectedEval.currentRank + 1}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {selectedEval.activeSkillPointCost > 0 && (
                <button
                  type="button"
                  data-testid="skill-upgrade-sp"
                  disabled={!selectedEval.availableMethods.includes('SKILL_POINTS')}
                  onClick={() => handleUpgrade('SKILL_POINTS')}
                  className={`w-full min-h-[44px] py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                    selectedEval.availableMethods.includes('SKILL_POINTS')
                      ? 'bg-[#dfb563] hover:bg-[#ebd08c] text-[#120f0c] cursor-pointer'
                      : 'bg-[#1c1712] text-[#7c6f5c] cursor-not-allowed'
                  }`}
                >
                  <span>Spend Skill Points</span>
                  <span className="font-mono tabular-nums shrink-0">
                    {selectedEval.activeSkillPointCost} SP ({agent.skillPoints || 0})
                  </span>
                </button>
              )}

              {selectedEval.activeXpCost > 0 && (
                <button
                  type="button"
                  data-testid="skill-upgrade-xp"
                  disabled={!selectedEval.availableMethods.includes('XP')}
                  onClick={() => handleUpgrade('XP')}
                  className={`w-full min-h-[44px] py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                    selectedEval.availableMethods.includes('XP')
                      ? 'bg-[#2a2219] hover:bg-[#382d21] border border-[#dfb563]/45 text-[#f4ead5] cursor-pointer'
                      : 'bg-[#1c1712] text-[#7c6f5c] cursor-not-allowed'
                  }`}
                >
                  <span>Spend XP Directly</span>
                  <span className="font-mono tabular-nums shrink-0">
                    {selectedEval.activeXpCost} XP
                  </span>
                </button>
              )}

              {selectedEval.activeItemCosts.length > 0 && (
                <button
                  type="button"
                  data-testid="skill-upgrade-items"
                  disabled={!selectedEval.availableMethods.includes('ITEMS')}
                  onClick={() => handleUpgrade('ITEMS')}
                  className={`w-full min-h-[44px] py-2.5 px-3 rounded-lg text-xs font-semibold flex flex-col gap-1 text-left transition-colors ${
                    selectedEval.availableMethods.includes('ITEMS')
                      ? 'bg-[#202920] hover:bg-[#293629] border border-[#6ec08c]/45 text-[#e6f5eb] cursor-pointer'
                      : 'bg-[#1c1712] text-[#7c6f5c] cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span>Consume Upgrade Item</span>
                    <span className="font-mono text-[11px]">
                      {selectedEval.canAffordItems ? 'Ready' : 'Missing'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums opacity-85 leading-snug">
                    {selectedEval.activeItemCosts
                      .map((ic) => `${ic.required}× ${ic.itemName} (${ic.owned} owned)`)
                      .join(' + ')}
                  </div>
                </button>
              )}
            </div>
          )}
        </div>

        {feedback && (
          <div
            className={`rounded-lg px-3 py-2 text-xs font-medium ${
              feedback.tone === 'ok'
                ? 'bg-[#1d2b21] text-[#8ad9a6] border border-[#6ec08c]/35'
                : 'bg-[#2b1a18] text-[#ee968a] border border-[#e07a6b]/35'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </>
    );
  };

  return (
    <div
      data-testid="skill-tree-view"
      className="flex-1 min-h-0 flex flex-col bg-[#120f0c] relative overflow-hidden"
    >
      {/* Resource & Tree Header Strip */}
      <div className="px-3.5 sm:px-6 py-2.5 sm:py-3 bg-[#18130f] border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3 shrink-0">
        <div className="min-w-0 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-serif font-semibold text-[#f4ead5] truncate">
              {skillTree.title}
            </h3>
            <p className="hidden sm:block text-[11px] text-[#9f8f77] truncate">
              {skillTree.subtitle}
            </p>
          </div>

          {!isDesktop && (
            <div className="flex items-center rounded-lg bg-[#120f0c] border border-white/[0.08] p-0.5 text-[11px] shrink-0">
              <button
                type="button"
                data-testid="skill-mobile-mode-list"
                onClick={() => {
                  audioService.playUiSound('click');
                  setMobileViewMode('list');
                }}
                className={`px-2 py-1 rounded-md inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  mobileViewMode === 'list'
                    ? 'bg-[#2a2117] text-[#dfb563] font-semibold'
                    : 'text-[#9f8f77]'
                }`}
              >
                <LayoutList size={12} />
                <span>Paths</span>
              </button>
              <button
                type="button"
                data-testid="skill-mobile-mode-graph"
                onClick={() => {
                  audioService.playUiSound('click');
                  setMobileViewMode('graph');
                }}
                className={`px-2 py-1 rounded-md inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  mobileViewMode === 'graph'
                    ? 'bg-[#2a2117] text-[#dfb563] font-semibold'
                    : 'text-[#9f8f77]'
                }`}
              >
                <GitBranch size={12} />
                <span>Tree</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs font-mono tabular-nums text-[#d9cbb3] overflow-x-auto no-scrollbar">
          {skillTree.allowSkillPointUpgrade && (
            <span
              data-testid="skill-tree-sp-count"
              className="text-[#dfb563] font-semibold whitespace-nowrap shrink-0"
            >
              {agent.skillPoints || 0} SP
            </span>
          )}
          {skillTree.allowXpUpgrade && (
            <span className="whitespace-nowrap shrink-0">{agent.stats.xp} XP</span>
          )}
          <span className="text-[#8e7f69] whitespace-nowrap shrink-0">
            Ranks {totalRanks}/{totalPossibleRanks}
          </span>
          {requiredItems.slice(0, isDesktop ? 3 : 2).map((item) => (
            <span
              key={item.itemId}
              className={`whitespace-nowrap shrink-0 ${
                item.owned > 0 ? 'text-[#7ec99b]' : 'text-[#8e7f69]'
              }`}
            >
              {item.name}: {item.owned}
            </span>
          ))}
        </div>
      </div>

      {/* DESKTOP LAYOUT (>= 1024px): 12-Col Split Constellation Graph + Side Inspector */}
      {isDesktop ? (
        <div className="flex-1 min-h-0 grid grid-cols-12 overflow-hidden">
          <div className="col-span-8 min-h-0 overflow-auto p-5 bg-[#120f0c]">
            {/* Branch Legend Row */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mb-3 px-1">
              {skillTree.branches.map((branch) => (
                <div key={branch.id} className="flex items-center gap-2 text-xs">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: branch.accentColor }}
                  />
                  <span className="font-serif font-semibold text-[#f4ead5]">{branch.name}</span>
                  {branch.tagline && (
                    <span className="text-[11px] text-[#8e7f69]">· {branch.tagline}</span>
                  )}
                </div>
              ))}
            </div>

            {renderConstellationGraph()}
          </div>

          <div className="col-span-4 border-l border-white/[0.07] bg-[#16120e] p-5 overflow-y-auto flex flex-col gap-4">
            {renderInspectorBody()}
          </div>
        </div>
      ) : (
        /* MOBILE & TABLET LAYOUT (< 1024px): Full-Height Branch Paths / Graph + Slide-Over Inspector */
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
          {/* Branch Selector Strip (when in Paths list mode) */}
          {mobileViewMode === 'list' && (
            <div className="px-3 py-2 bg-[#16120e] border-b border-white/[0.06] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {skillTree.branches.map((branch) => {
                const isActive = activeBranchFilter === branch.id;
                const stats = branchStatsById[branch.id];
                return (
                  <button
                    key={branch.id}
                    type="button"
                    data-testid={`skill-branch-tab-${branch.id}`}
                    onClick={() => {
                      audioService.playUiSound('click');
                      setActiveBranchFilter(branch.id);
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                      isActive
                        ? 'bg-[#261e16] text-[#f4ead5] border-[#dfb563]/65'
                        : 'bg-[#120f0c] text-[#9f8f77] border-white/[0.06] hover:text-[#f4ead5]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: branch.accentColor }}
                    />
                    <span>{branch.name}</span>
                    {stats && (
                      <span className="font-mono text-[10px] tabular-nums text-[#8e7f69]">
                        {stats.unlocked}/{stats.total}
                      </span>
                    )}
                    {stats && stats.ready > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#dfb563] shrink-0" />
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                data-testid="skill-branch-tab-all"
                onClick={() => {
                  audioService.playUiSound('click');
                  setActiveBranchFilter('ALL');
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  activeBranchFilter === 'ALL'
                    ? 'bg-[#261e16] text-[#dfb563] border-[#dfb563]/65'
                    : 'bg-[#120f0c] text-[#9f8f77] border-white/[0.06]'
                }`}
              >
                All ({skillTree.nodes.length})
              </button>
            </div>
          )}

          {/* Scrollable Tree Content */}
          {mobileViewMode === 'list' ? (
            <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-4">
              {activeBranchFilter !== 'ALL' && branchById[activeBranchFilter]?.tagline && (
                <p className="text-[11px] text-[#9f8f77] px-0.5 leading-snug">
                  {branchById[activeBranchFilter].tagline}
                </p>
              )}

              {mobileTierGroups.map(({ tier, nodes }, tierIdx) => (
                <div key={tier} className="space-y-2">
                  <div className="flex items-center gap-2 px-0.5">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#dfb563] font-semibold">
                      Tier {tier + 1}
                    </span>
                    <div className="h-px flex-1 bg-white/[0.06]" />
                  </div>

                  <div className="space-y-2">
                    {nodes.map((node) => {
                      const ev = evaluationsById[node.id];
                      if (!ev) return null;
                      const branch = branchById[node.branchId];
                      const accent = branch?.accentColor || '#dfb563';
                      const isSelected = selectedNode?.id === node.id;
                      const isUnlocked = ev.currentRank > 0;
                      const isLocked = !ev.meetsPrerequisites || !ev.meetsLevel;
                      const bonusPreview = formatBonusChips(node).slice(0, 3);
                      const prereqTitles = (node.prerequisiteNodeIds || [])
                        .map((pid) => skillTree.nodes.find((n) => n.id === pid)?.title || pid)
                        .filter(Boolean);

                      const costSnippets: string[] = [];
                      if (ev.activeSkillPointCost > 0)
                        costSnippets.push(`${ev.activeSkillPointCost} SP`);
                      if (ev.activeXpCost > 0) costSnippets.push(`${ev.activeXpCost} XP`);
                      if (ev.activeItemCosts.length > 0) {
                        costSnippets.push(
                          ev.activeItemCosts
                            .map((c) => `${c.required}× ${c.itemName.split(' ')[0]}`)
                            .join('+')
                        );
                      }

                      return (
                        <button
                          key={node.id}
                          type="button"
                          data-testid={`skill-node-${node.id}`}
                          onClick={() => handleSelectNode(node.id, true)}
                          style={{
                            borderColor: isSelected
                              ? '#dfb563'
                              : isUnlocked
                                ? `${accent}88`
                                : ev.canUpgrade
                                  ? 'rgba(223,181,99,0.45)'
                                  : 'rgba(255,255,255,0.08)',
                          }}
                          className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer flex items-start gap-3 ${
                            isSelected
                              ? 'bg-[#241c14]'
                              : isUnlocked
                                ? 'bg-[#1c1611]'
                                : isLocked
                                  ? 'bg-[#14100d] opacity-75'
                                  : 'bg-[#18130f]'
                          }`}
                        >
                          <span
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                            style={{
                              backgroundColor: isUnlocked
                                ? `${accent}26`
                                : 'rgba(255,255,255,0.05)',
                              color: isUnlocked
                                ? accent
                                : ev.canUpgrade
                                  ? '#dfb563'
                                  : '#8e7f69',
                            }}
                          >
                            {isLocked && !isUnlocked ? (
                              <Lock size={16} />
                            ) : (
                              renderSkillIcon(node.icon, 18)
                            )}
                          </span>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-sm font-serif font-semibold text-[#f4ead5] leading-snug">
                                  {node.title}
                                </div>
                                {activeBranchFilter === 'ALL' && branch && (
                                  <div className="text-[10px] font-mono text-[#9f8f77] flex items-center gap-1 mt-0.5">
                                    <span
                                      className="w-1.5 h-1.5 rounded-full shrink-0"
                                      style={{ backgroundColor: accent }}
                                    />
                                    <span>{branch.name}</span>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`text-xs font-mono tabular-nums ${
                                    ev.isMaxed
                                      ? 'text-[#7ec99b] font-bold'
                                      : ev.canUpgrade
                                        ? 'text-[#dfb563] font-semibold'
                                        : 'text-[#8e7f69]'
                                  }`}
                                >
                                  {ev.currentRank}/{ev.maxRank}
                                </span>
                                <ChevronRight size={14} className="text-[#8e7f69]" />
                              </div>
                            </div>

                            {bonusPreview.length > 0 && (
                              <div className="text-[11px] font-mono text-[#c9bba3] leading-snug">
                                {bonusPreview.join(' · ')}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] font-mono tabular-nums">
                              <span className="text-[#9f8f77] truncate">
                                {ev.isMaxed
                                  ? 'Mastered'
                                  : prereqTitles.length > 0 && !ev.meetsPrerequisites
                                    ? `Needs: ${prereqTitles[0]}`
                                    : costSnippets.join(
                                        ev.upgradeRule === 'ALL_REQUIRED' ? ' + ' : ' · '
                                      ) || 'Disabled'}
                              </span>

                              {ev.isMaxed ? (
                                <span className="text-[#7ec99b] font-semibold shrink-0">
                                  Maxed
                                </span>
                              ) : ev.canUpgrade ? (
                                <span className="text-[#dfb563] font-semibold shrink-0">
                                  Ready to Unlock
                                </span>
                              ) : isLocked ? (
                                <span className="text-[#8e7f69] shrink-0">Locked</span>
                              ) : null}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {tierIdx < mobileTierGroups.length - 1 && (
                    <div className="flex justify-center py-0.5" aria-hidden="true">
                      <div className="w-px h-3 bg-[#dfb563]/30" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-auto p-3 bg-[#120f0c]">
              <div className="text-[11px] text-[#9f8f77] mb-2 px-1">
                Scroll to pan constellation · Tap any skill node to inspect &amp; unlock
              </div>
              {renderConstellationGraph()}
            </div>
          )}

          {/* Compact Pinned Selected-Node Action Bar (when inspector sheet is closed) */}
          {selectedNode && selectedEval && !mobileInspectorOpen && (
            <div className="px-3.5 py-2.5 bg-[#1b1612] border-t border-[#e8ce9e]/14 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${selectedBranch?.accentColor || '#dfb563'}22`,
                    color: selectedBranch?.accentColor || '#dfb563',
                  }}
                >
                  {renderSkillIcon(selectedNode.icon, 16)}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-serif font-semibold text-[#f4ead5] truncate">
                    {selectedNode.title}
                  </div>
                  <div className="text-[10px] font-mono text-[#9f8f77] tabular-nums">
                    Rank {selectedEval.currentRank}/{selectedEval.maxRank}
                    {selectedEval.canUpgrade && !selectedEval.isMaxed ? ' · Ready' : ''}
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="skill-mobile-inspect-cta"
                onClick={() => {
                  audioService.playUiSound('click');
                  setMobileInspectorOpen(true);
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#dfb563] hover:bg-[#ecc981] text-[#120f0c] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {selectedEval.canUpgrade && !selectedEval.isMaxed ? 'Unlock' : 'Inspect'}
              </button>
            </div>
          )}

          {/* Full-Height Mobile Skill Inspector Sheet */}
          {mobileInspectorOpen && (
            <div
              data-testid="skill-mobile-inspector-drawer"
              className="absolute inset-0 z-30 bg-[#16120e] flex flex-col overflow-hidden"
            >
              <div className="px-3.5 py-2.5 bg-[#1e1813] border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="skill-mobile-inspector-close"
                  onClick={() => {
                    audioService.playUiSound('click');
                    setMobileInspectorOpen(false);
                  }}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#120f0c] hover:bg-[#2a2117] text-xs font-medium text-[#f4ead5] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft size={14} className="text-[#dfb563]" />
                  <span>Back to Skill Tree</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioService.playUiSound('click');
                    setMobileInspectorOpen(false);
                  }}
                  aria-label="Close Skill Details"
                  className="min-h-[36px] min-w-[36px] rounded-lg bg-[#120f0c] text-[#b6a68d] hover:text-[#f4ead5] inline-flex items-center justify-center cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col gap-4">
                {renderInspectorBody()}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
