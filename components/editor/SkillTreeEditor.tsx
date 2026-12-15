import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ability,
  ItemDefinition,
  SkillTreeBranch,
  SkillTreeConfig,
  SkillTreeCostRule,
  SkillTreeNode,
  Spell,
} from '../../types';
import { modService } from '../../services/modService';
import { normalizeSkillTreeConfig } from '../../services/skillTreeService';
import { renderSkillIcon } from '../SkillTreeView';
import {
  Copy,
  GitBranch,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface SkillTreeEditorProps {
  initialSelectedId?: string | null;
  onBack: () => void;
  onSaved?: () => void;
}

type InspectorTab = 'node' | 'rules' | 'branches';

const ICON_OPTIONS = [
  'shield',
  'heart',
  'sword',
  'crown',
  'compass',
  'feather',
  'eye',
  'moon',
  'sparkles',
  'book',
  'flame',
  'star',
  'zap',
  'gem',
  'scroll',
  'award',
];

const BRANCH_SWATCHES = [
  '#d97757',
  '#dfb563',
  '#7ca7d9',
  '#6ec08c',
  '#b489eb',
  '#e07a6b',
];

const NODE_WIDTH = 184;
const NODE_HEIGHT = 86;
const COL_GAP = 32;
const ROW_GAP = 44;
const PAD_X = 28;
const PAD_Y = 24;

export const SkillTreeEditor: React.FC<SkillTreeEditorProps> = ({
  initialSelectedId,
  onSaved,
}) => {
  const [tree, setTree] = useState<SkillTreeConfig>(() => modService.getMergedSkillTree());
  const [selectedNodeId, setSelectedNodeId] = useState<string>(() => {
    const initial = modService.getMergedSkillTree();
    if (initialSelectedId && initial.nodes.some((n) => n.id === initialSelectedId)) {
      return initialSelectedId;
    }
    return initial.nodes[0]?.id || '';
  });
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('node');
  const [mobileEditorPane, setMobileEditorPane] = useState<'canvas' | 'inspector'>('canvas');
  const [isDirty, setIsDirty] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedId && tree.nodes.some((n) => n.id === initialSelectedId)) {
      setSelectedNodeId(initialSelectedId);
      setInspectorTab('node');
    }
  }, [initialSelectedId, tree.nodes]);

  const { itemsList, itemsById, spellsList, abilitiesList } = useMemo(() => {
    const mods = modService.loadMods();
    const itemsMap = modService.getMergedItems(mods);
    const spellsMap = modService.getMergedSpells(mods);
    const abilitiesMap = modService.getMergedAbilities(mods);

    const uniqueSpellsMap = new Map<string, Spell>();
    Object.values(spellsMap).forEach((s) => {
      if (s?.id && !uniqueSpellsMap.has(s.id)) uniqueSpellsMap.set(s.id, s);
    });

    return {
      itemsById: itemsMap as Record<string, ItemDefinition>,
      itemsList: Object.values(itemsMap).sort((a, b) => a.name.localeCompare(b.name)),
      spellsList: Array.from(uniqueSpellsMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
      abilitiesList: (Object.values(abilitiesMap) as Ability[]).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  const updateTree = useCallback((updater: (prev: SkillTreeConfig) => SkillTreeConfig) => {
    setTree((prev) => updater(prev));
    setIsDirty(true);
  }, []);

  const handleSave = useCallback(() => {
    const saved = modService.saveSkillTree(tree);
    setTree(saved);
    setIsDirty(false);
    onSaved?.();
    showToast('Skill Tree saved to active story pack.');
  }, [tree, onSaved, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  const handleResetDefault = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    const reset = modService.resetSkillTree();
    setTree(reset);
    setSelectedNodeId(reset.nodes[0]?.id || '');
    setIsDirty(false);
    setConfirmReset(false);
    onSaved?.();
    showToast('Skill Tree restored to default.');
  };

  const selectedNode = useMemo(
    () => tree.nodes.find((n) => n.id === selectedNodeId) || tree.nodes[0] || null,
    [tree.nodes, selectedNodeId]
  );

  const branchById = useMemo(() => {
    const map: Record<string, SkillTreeBranch> = {};
    tree.branches.forEach((b) => {
      map[b.id] = b;
    });
    return map;
  }, [tree.branches]);

  const updateSelectedNode = useCallback(
    (patch: Partial<SkillTreeNode>) => {
      if (!selectedNode) return;
      updateTree((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === selectedNode.id ? { ...n, ...patch } : n)),
      }));
    },
    [selectedNode, updateTree]
  );

  const handleAddNode = (preferredBranchId?: string, preferredTier?: number, preferredCol?: number) => {
    const branchId = preferredBranchId || selectedNode?.branchId || tree.branches[0]?.id || 'vanguard';
    const branchIndex = Math.max(
      0,
      tree.branches.findIndex((b) => b.id === branchId)
    );
    const sameBranchNodes = tree.nodes.filter((n) => n.branchId === branchId);
    const nextTier =
      preferredTier !== undefined
        ? preferredTier
        : Math.min(5, sameBranchNodes.reduce((max, n) => Math.max(max, n.tier), -1) + 1);
    const nextCol = preferredCol !== undefined ? preferredCol : branchIndex;
    const newId = `skill_${Date.now().toString(36)}`;
    const newNode: SkillTreeNode = {
      id: newId,
      branchId,
      title: 'New Mastery',
      description: 'Describe what this skill unlocks or enhances.',
      icon: branchById[branchId]?.icon || 'sparkles',
      tier: nextTier,
      column: nextCol,
      maxRank: 1,
      minLevel: Math.max(1, nextTier + 1),
      prerequisiteNodeIds:
        sameBranchNodes.length > 0 ? [sameBranchNodes[sameBranchNodes.length - 1].id] : [],
      upgradeRule: 'ANY_ONE',
      skillPointCost: tree.allowSkillPointUpgrade ? 1 : 0,
      xpCost: tree.allowXpUpgrade ? 100 : 0,
      itemCosts: tree.allowItemUpgrade ? [{ itemId: 'scroll_technique', quantity: 1 }] : [],
      bonuses: { maxHp: 4 },
    };

    updateTree((prev) => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
    }));
    setSelectedNodeId(newId);
    setInspectorTab('node');
  };

  const handleDuplicateNode = () => {
    if (!selectedNode) return;
    const copyId = `${selectedNode.id}_${Date.now().toString(36).slice(-4)}`;
    const copy: SkillTreeNode = {
      ...JSON.parse(JSON.stringify(selectedNode)),
      id: copyId,
      title: `${selectedNode.title} (Copy)`,
      tier: Math.min(5, selectedNode.tier + 1),
    };
    updateTree((prev) => ({
      ...prev,
      nodes: [...prev.nodes, copy],
    }));
    setSelectedNodeId(copyId);
  };

  const handleDeleteNode = (nodeId: string) => {
    updateTree((prev) => {
      const remaining = prev.nodes
        .filter((n) => n.id !== nodeId)
        .map((n) => ({
          ...n,
          prerequisiteNodeIds: (n.prerequisiteNodeIds || []).filter((pid) => pid !== nodeId),
        }));
      return { ...prev, nodes: remaining };
    });
    const nextNode = tree.nodes.find((n) => n.id !== nodeId);
    setSelectedNodeId(nextNode?.id || '');
  };

  const applyPresetMode = (
    mode: 'ALL_FLEXIBLE' | 'LEVEL_UP_ONLY' | 'XP_AND_LEVEL' | 'ITEMS_ONLY'
  ) => {
    updateTree((prev) => {
      if (mode === 'ALL_FLEXIBLE') {
        return {
          ...prev,
          allowSkillPointUpgrade: true,
          pointsPerLevel: Math.max(1, prev.pointsPerLevel || 1),
          allowXpUpgrade: true,
          allowItemUpgrade: true,
        };
      }
      if (mode === 'LEVEL_UP_ONLY') {
        return {
          ...prev,
          allowSkillPointUpgrade: true,
          pointsPerLevel: Math.max(1, prev.pointsPerLevel || 1),
          allowXpUpgrade: false,
          allowItemUpgrade: false,
        };
      }
      if (mode === 'XP_AND_LEVEL') {
        return {
          ...prev,
          allowSkillPointUpgrade: true,
          pointsPerLevel: Math.max(1, prev.pointsPerLevel || 1),
          allowXpUpgrade: true,
          allowItemUpgrade: false,
        };
      }
      return {
        ...prev,
        allowSkillPointUpgrade: false,
        allowXpUpgrade: false,
        allowItemUpgrade: true,
      };
    });
    showToast('Updated global progression mode.');
  };

  // Graph positioning
  const layout = useMemo(() => {
    const branchIdx: Record<string, number> = {};
    tree.branches.forEach((b, i) => {
      branchIdx[b.id] = i;
    });

    let maxCol = Math.max(2, tree.branches.length - 1);
    let maxTier = 3;
    const positions: Record<string, { x: number; y: number; col: number; tier: number }> = {};
    const occupied = new Set<string>();

    tree.nodes.forEach((node) => {
      let col = typeof node.column === 'number' ? node.column : branchIdx[node.branchId] ?? 0;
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
  }, [tree.branches, tree.nodes]);

  const activeMethodsLabel = useMemo(() => {
    const parts: string[] = [];
    if (tree.allowSkillPointUpgrade) parts.push(`Level-Up SP (${tree.pointsPerLevel}/lv)`);
    if (tree.allowXpUpgrade) parts.push('Direct XP');
    if (tree.allowItemUpgrade) parts.push('Consumable Items');
    return parts.length > 0 ? parts.join(' · ') : 'All methods disabled';
  }, [tree.allowSkillPointUpgrade, tree.pointsPerLevel, tree.allowXpUpgrade, tree.allowItemUpgrade]);

  const handleAddItemCost = (presetItemId?: string) => {
    if (!selectedNode) return;
    const defaultItemId = presetItemId || itemsList[0]?.id || 'tablet_ancients';
    const current = selectedNode.itemCosts ? [...selectedNode.itemCosts] : [];
    const existingIdx = current.findIndex((ic) => ic.itemId === defaultItemId);
    if (existingIdx >= 0 && presetItemId) {
      current[existingIdx] = {
        ...current[existingIdx],
        quantity: current[existingIdx].quantity + 1,
      };
    } else {
      current.push({ itemId: defaultItemId, quantity: 1 });
    }
    updateSelectedNode({ itemCosts: current });
  };

  const handleAddBranch = () => {
    const idx = tree.branches.length;
    const id = `branch_${Date.now().toString(36).slice(-4)}`;
    const nextBranch: SkillTreeBranch = {
      id,
      name: `Path ${idx + 1}`,
      tagline: 'Custom discipline path.',
      accentColor: BRANCH_SWATCHES[idx % BRANCH_SWATCHES.length],
      icon: 'sparkles',
    };
    updateTree((prev) => ({
      ...prev,
      branches: [...prev.branches, nextBranch],
    }));
  };

  const handleDeleteBranch = (branchId: string) => {
    if (tree.branches.length <= 1) return;
    const fallback = tree.branches.find((b) => b.id !== branchId);
    if (!fallback) return;
    updateTree((prev) => ({
      ...prev,
      branches: prev.branches.filter((b) => b.id !== branchId),
      nodes: prev.nodes.map((n) => (n.branchId === branchId ? { ...n, branchId: fallback.id } : n)),
    }));
  };

  const safeNormalized = useMemo(() => normalizeSkillTreeConfig(tree), [tree]);

  return (
    <div
      data-testid="skill-tree-editor"
      className="h-full flex flex-col bg-[#100d0b] text-[#f3ead8] overflow-hidden"
    >
      {/* Top Editor Header */}
      <div className="px-4 py-2.5 bg-[#16120f] border-b border-[#e8ce9e]/12 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#221c16] border border-[#dfb563]/30 flex items-center justify-center text-[#dfb563] shrink-0">
            <GitBranch size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-serif font-semibold text-[#f3ead8] truncate">
                {tree.title || 'Skill Tree Studio'}
              </h1>
              {isDirty && (
                <span className="text-[11px] font-mono text-[#dfb563]">· Unsaved</span>
              )}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#9a8b74] truncate">
              {safeNormalized.nodes.length} nodes · {safeNormalized.branches.length} branches ·{' '}
              {activeMethodsLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="skill-editor-add-node"
            onClick={() => handleAddNode()}
            className="px-3 py-1.5 rounded-lg bg-[#221c17] hover:bg-[#2c241d] border border-[#e8ce9e]/15 text-xs font-medium text-[#f3ead8] flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus size={13} className="text-[#dfb563]" />
            <span>Add Node</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefault}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              confirmReset
                ? 'bg-[#3b1c19] border-[#e07a6b]/55 text-[#f7bdb4]'
                : 'bg-[#191512] hover:bg-[#221c17] border-[#e8ce9e]/12 text-[#a6967f] hover:text-[#f3ead8]'
            }`}
          >
            <RotateCcw size={13} />
            <span>{confirmReset ? 'Confirm Reset' : 'Reset'}</span>
          </button>

          <button
            type="button"
            data-testid="skill-editor-save"
            onClick={handleSave}
            className="px-3.5 py-1.5 rounded-lg bg-[#dfb563] hover:bg-[#ecc981] text-[#100d0b] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Save size={13} />
            <span>Save Tree</span>
          </button>
        </div>
      </div>

      {/* Mobile/Tablet Pane Switcher (< lg) */}
      <div className="lg:hidden px-3 py-2 bg-[#14100d] border-b border-[#e8ce9e]/10 grid grid-cols-2 gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setMobileEditorPane('canvas')}
          className={`min-h-[36px] py-1.5 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            mobileEditorPane === 'canvas'
              ? 'bg-[#dfb563] text-[#100d0b] font-semibold'
              : 'bg-[#1b1612] text-[#a6967f]'
          }`}
        >
          <GitBranch size={13} />
          <span>Tree Canvas</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileEditorPane('inspector')}
          className={`min-h-[36px] py-1.5 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            mobileEditorPane === 'inspector'
              ? 'bg-[#dfb563] text-[#100d0b] font-semibold'
              : 'bg-[#1b1612] text-[#a6967f]'
          }`}
        >
          <Sliders size={13} />
          <span>Inspector</span>
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Left: Visual Node Graph Canvas */}
        <div
          className={`flex-1 min-w-0 min-h-0 flex-col overflow-hidden bg-[#100d0b] ${
            mobileEditorPane === 'canvas' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Branch Legend Bar */}
          <div className="px-4 py-2 bg-[#14100d] border-b border-[#e8ce9e]/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {tree.branches.map((branch, idx) => {
                const count = tree.nodes.filter((n) => n.branchId === branch.id).length;
                return (
                  <div key={branch.id} className="flex items-center gap-1.5 text-xs">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: branch.accentColor }}
                    />
                    <span className="font-medium text-[#e9dec9]">{branch.name}</span>
                    <span className="font-mono text-[11px] text-[#8d7e69] tabular-nums">
                      ({count})
                    </span>
                    <button
                      type="button"
                      title={`Add node to ${branch.name}`}
                      onClick={() => handleAddNode(branch.id, undefined, idx)}
                      className="p-0.5 rounded text-[#8d7e69] hover:text-[#dfb563] cursor-pointer"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
            <span className="text-[11px] text-[#8d7e69]">
              Click any node to configure costs, items &amp; rewards
            </span>
          </div>

          {/* Dot-grid interactive canvas */}
          <div className="flex-1 min-h-0 overflow-auto studio-dot-grid p-4">
            <div
              className="relative mx-auto"
              style={{ width: layout.width, height: layout.height }}
            >
              {/* SVG Prerequisite Lines */}
              <svg
                width={layout.width}
                height={layout.height}
                className="absolute inset-0 pointer-events-none"
              >
                {tree.nodes.map((node) => {
                  const childPos = layout.positions[node.id];
                  if (!childPos) return null;
                  const branchColor = branchById[node.branchId]?.accentColor || '#dfb563';
                  const isConnectedToSelected =
                    selectedNode?.id === node.id ||
                    (selectedNode?.prerequisiteNodeIds || []).includes(node.id);

                  return (node.prerequisiteNodeIds || []).map((prereqId) => {
                    const parentPos = layout.positions[prereqId];
                    if (!parentPos) return null;
                    const x1 = parentPos.x + NODE_WIDTH / 2;
                    const y1 = parentPos.y + NODE_HEIGHT;
                    const x2 = childPos.x + NODE_WIDTH / 2;
                    const y2 = childPos.y;
                    const midY = (y1 + y2) / 2;
                    const highlight =
                      isConnectedToSelected || selectedNode?.id === prereqId;

                    return (
                      <path
                        key={`${prereqId}->${node.id}`}
                        d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                        fill="none"
                        stroke={highlight ? '#dfb563' : branchColor}
                        strokeWidth={highlight ? 2.4 : 1.6}
                        opacity={highlight ? 0.95 : 0.45}
                      />
                    );
                  });
                })}
              </svg>

              {/* Nodes */}
              {tree.nodes.map((node) => {
                const pos = layout.positions[node.id];
                if (!pos) return null;
                const branch = branchById[node.branchId];
                const accent = branch?.accentColor || '#dfb563';
                const isSelected = selectedNode?.id === node.id;

                const costParts: string[] = [];
                if (tree.allowSkillPointUpgrade && (node.skillPointCost || 0) > 0) {
                  costParts.push(`${node.skillPointCost} SP`);
                }
                if (tree.allowXpUpgrade && (node.xpCost || 0) > 0) {
                  costParts.push(`${node.xpCost} XP`);
                }
                if (tree.allowItemUpgrade && (node.itemCosts?.length || 0) > 0) {
                  costParts.push(
                    (node.itemCosts || [])
                      .map((ic) => `${ic.quantity}× ${(itemsById[ic.itemId]?.name || ic.itemId).split(' ')[0]}`)
                      .join('+')
                  );
                }

                return (
                  <button
                    key={node.id}
                    type="button"
                    data-testid={`editor-skill-node-${node.id}`}
                    onClick={() => {
                      setSelectedNodeId(node.id);
                      setInspectorTab('node');
                      setMobileEditorPane('inspector');
                    }}
                    style={{
                      left: pos.x,
                      top: pos.y,
                      width: NODE_WIDTH,
                      height: NODE_HEIGHT,
                      borderColor: isSelected ? '#dfb563' : `${accent}55`,
                    }}
                    className={`absolute rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-[#241c15] shadow-lg'
                        : 'bg-[#191512] hover:bg-[#211b16]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: `${accent}24`,
                            color: accent,
                          }}
                        >
                          {renderSkillIcon(node.icon, 15)}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f3ead8] truncate">
                            {node.title}
                          </div>
                          <div className="text-[10px] font-mono text-[#9a8b74] tabular-nums">
                            T{node.tier + 1} · Max {node.maxRank}
                            {(node.minLevel || 1) > 1 ? ` · Lv.${node.minLevel}+` : ''}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] font-mono tabular-nums text-[#c9ba9f] truncate">
                      {costParts.length > 0
                        ? costParts.join(node.upgradeRule === 'ALL_REQUIRED' ? ' + ' : ' · ')
                        : 'No active cost'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Tabbed Dark Atelier Inspector */}
        <aside
          className={`w-full lg:w-[410px] xl:w-[440px] flex-1 lg:flex-initial border-t lg:border-t-0 lg:border-l border-[#e8ce9e]/12 bg-[#16120f] flex-col shrink-0 min-h-0 ${
            mobileEditorPane === 'inspector' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Inspector Tabs */}
          <div className="px-3 pt-2.5 pb-2 border-b border-[#e8ce9e]/10 flex items-center gap-1 shrink-0">
            {(
              [
                { id: 'node', label: 'Node', icon: <Sparkles size={13} /> },
                { id: 'rules', label: 'Progression Rules', icon: <Sliders size={13} /> },
                { id: 'branches', label: 'Branches', icon: <Layers size={13} /> },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`skill-inspector-tab-${tab.id}`}
                onClick={() => setInspectorTab(tab.id)}
                className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  inspectorTab === tab.id
                    ? 'bg-[#261f18] text-[#dfb563]'
                    : 'text-[#a6967f] hover:text-[#f3ead8] hover:bg-[#1e1915]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Inspector Scroll Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-5">
            {inspectorTab === 'node' && selectedNode && (
              <>
                {/* Identity */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-[#dfb563]">Node Identity</h2>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleDuplicateNode}
                        title="Duplicate node"
                        className="p-1.5 rounded-md bg-[#1e1915] hover:bg-[#2a231c] text-[#a6967f] hover:text-[#f3ead8] cursor-pointer"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteNode(selectedNode.id)}
                        title="Delete node"
                        className="p-1.5 rounded-md bg-[#261816] hover:bg-[#38201d] text-[#e07a6b] cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="col-span-2">
                      <label className="block text-[11px] text-[#9a8b74] mb-1">Title</label>
                      <input
                        type="text"
                        value={selectedNode.title}
                        onChange={(e) => updateSelectedNode({ title: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs text-[#f3ead8] focus:outline-none focus:border-[#dfb563]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#9a8b74] mb-1">Branch</label>
                      <select
                        value={selectedNode.branchId}
                        onChange={(e) => updateSelectedNode({ branchId: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs text-[#f3ead8] focus:outline-none focus:border-[#dfb563]"
                      >
                        {tree.branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#9a8b74] mb-1">Max Rank</label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={selectedNode.maxRank}
                        onChange={(e) =>
                          updateSelectedNode({
                            maxRank: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#9a8b74] mb-1">Tier (Row)</label>
                      <input
                        type="number"
                        min={0}
                        max={5}
                        value={selectedNode.tier}
                        onChange={(e) =>
                          updateSelectedNode({
                            tier: Math.max(0, Math.min(5, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#9a8b74] mb-1">Column</label>
                      <input
                        type="number"
                        min={0}
                        max={5}
                        value={selectedNode.column}
                        onChange={(e) =>
                          updateSelectedNode({
                            column: Math.max(0, Math.min(5, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[11px] text-[#9a8b74] mb-1">
                        Min Hero Level
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={selectedNode.minLevel || 1}
                        onChange={(e) =>
                          updateSelectedNode({
                            minLevel: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[11px] text-[#9a8b74] mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={selectedNode.description}
                        onChange={(e) => updateSelectedNode({ description: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs text-[#f3ead8] focus:outline-none focus:border-[#dfb563]"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[11px] text-[#9a8b74] mb-1.5">Icon</label>
                      <div className="grid grid-cols-8 gap-1.5">
                        {ICON_OPTIONS.map((iconKey) => (
                          <button
                            key={iconKey}
                            type="button"
                            onClick={() => updateSelectedNode({ icon: iconKey })}
                            title={iconKey}
                            className={`h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                              selectedNode.icon === iconKey
                                ? 'bg-[#2a2117] border-[#dfb563] text-[#dfb563]'
                                : 'bg-[#100d0b] border-[#e8ce9e]/10 text-[#9a8b74] hover:text-[#f3ead8]'
                            }`}
                          >
                            {renderSkillIcon(iconKey, 14)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Upgrade Cost & Consumption Builder */}
                <section className="pt-4 border-t border-[#e8ce9e]/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-[#dfb563]">
                      Upgrade Costs &amp; Consumption
                    </h2>
                  </div>

                  {/* Cost Rule Mode */}
                  <div className="grid grid-cols-2 gap-1.5 bg-[#100d0b] p-1 rounded-lg border border-[#e8ce9e]/10">
                    {(
                      [
                        {
                          value: 'ANY_ONE' as SkillTreeCostRule,
                          label: 'Any One (OR)',
                        },
                        {
                          value: 'ALL_REQUIRED' as SkillTreeCostRule,
                          label: 'Require All (AND)',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateSelectedNode({ upgradeRule: opt.value })}
                        className={`py-1.5 px-2 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                          selectedNode.upgradeRule === opt.value
                            ? 'bg-[#dfb563] text-[#100d0b]'
                            : 'text-[#a6967f] hover:text-[#f3ead8]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#9a8b74] leading-snug">
                    {selectedNode.upgradeRule === 'ANY_ONE'
                      ? 'Player can upgrade by paying Skill Points OR XP OR consuming the listed item(s).'
                      : 'Player must pay every non-zero cost listed below together. Set SP & XP to 0 for an item-only unlock.'}
                  </p>

                  {/* Skill Point + XP Cost inputs */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-[#9a8b74] mb-1">
                        Skill Points {!tree.allowSkillPointUpgrade && '(Off globally)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={selectedNode.skillPointCost || 0}
                        onChange={(e) =>
                          updateSelectedNode({
                            skillPointCost: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#9a8b74] mb-1">
                        Direct XP {!tree.allowXpUpgrade && '(Off globally)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={10}
                        value={selectedNode.xpCost || 0}
                        onChange={(e) =>
                          updateSelectedNode({
                            xpCost: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                      />
                    </div>
                  </div>

                  {/* Consumable Items by Item ID */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] text-[#c9ba9f] font-medium">
                        Consumed Items (by Item ID){' '}
                        {!tree.allowItemUpgrade && (
                          <span className="text-[#8d7e69]">(Off globally)</span>
                        )}
                      </label>
                      <button
                        type="button"
                        data-testid="skill-editor-add-item-cost"
                        onClick={() => handleAddItemCost()}
                        className="text-[11px] text-[#dfb563] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={12} />
                        <span>Add Item</span>
                      </button>
                    </div>

                    {/* Quick Relic Shortcuts */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'scroll_technique', label: '+ Technique Scroll' },
                        { id: 'tablet_ancients', label: '+ Mastery Tablet' },
                        { id: 'codex_arcane', label: '+ Arcane Codex' },
                      ].map((quick) => (
                        <button
                          key={quick.id}
                          type="button"
                          onClick={() => handleAddItemCost(quick.id)}
                          className="px-2 py-1 rounded-md bg-[#1e1915] hover:bg-[#2a231c] border border-[#e8ce9e]/10 text-[10px] text-[#c9ba9f] hover:text-[#dfb563] cursor-pointer"
                        >
                          {quick.label}
                        </button>
                      ))}
                    </div>

                    {(selectedNode.itemCosts || []).length === 0 ? (
                      <div className="text-[11px] text-[#7f715d] bg-[#100d0b] border border-[#e8ce9e]/8 rounded-lg px-3 py-2">
                        No consumable item required for this node.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(selectedNode.itemCosts || []).map((ic, idx) => (
                          <div
                            key={`${idx}_${ic.itemId}`}
                            className="p-2 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/12 space-y-1.5"
                          >
                            <div className="flex items-center gap-1.5">
                              <select
                                value={itemsById[ic.itemId] ? ic.itemId : '__custom__'}
                                onChange={(e) => {
                                  if (e.target.value === '__custom__') return;
                                  const next = [...(selectedNode.itemCosts || [])];
                                  next[idx] = { ...next[idx], itemId: e.target.value };
                                  updateSelectedNode({ itemCosts: next });
                                }}
                                className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[#191512] border border-[#e8ce9e]/12 text-xs text-[#f3ead8]"
                              >
                                {!itemsById[ic.itemId] && (
                                  <option value="__custom__">Custom ID: {ic.itemId}</option>
                                )}
                                {itemsList.map((item) => (
                                  <option key={item.id} value={item.id}>
                                    {item.name} ({item.id})
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                min={1}
                                max={99}
                                value={ic.quantity}
                                onChange={(e) => {
                                  const next = [...(selectedNode.itemCosts || [])];
                                  next[idx] = {
                                    ...next[idx],
                                    quantity: Math.max(1, Number(e.target.value) || 1),
                                  };
                                  updateSelectedNode({ itemCosts: next });
                                }}
                                title="Quantity consumed"
                                className="w-14 px-2 py-1 rounded-md bg-[#191512] border border-[#e8ce9e]/12 text-xs font-mono text-[#f3ead8] text-center"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = (selectedNode.itemCosts || []).filter(
                                    (_, i) => i !== idx
                                  );
                                  updateSelectedNode({ itemCosts: next });
                                }}
                                title="Remove item cost"
                                className="p-1 rounded-md text-[#e07a6b] hover:bg-[#2a1a18] cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                            <input
                              type="text"
                              value={ic.itemId}
                              onChange={(e) => {
                                const next = [...(selectedNode.itemCosts || [])];
                                next[idx] = { ...next[idx], itemId: e.target.value.trim() };
                                updateSelectedNode({ itemCosts: next });
                              }}
                              placeholder="Any item ID (e.g. tablet_ancients)"
                              className="w-full px-2 py-1 rounded-md bg-[#16120f] border border-[#e8ce9e]/10 text-[11px] font-mono text-[#b6a68d]"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                {/* Prerequisites */}
                <section className="pt-4 border-t border-[#e8ce9e]/10 space-y-2">
                  <h2 className="text-xs font-semibold text-[#dfb563]">Prerequisites</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {tree.nodes
                      .filter((n) => n.id !== selectedNode.id)
                      .map((candidate) => {
                        const isPrereq = (selectedNode.prerequisiteNodeIds || []).includes(
                          candidate.id
                        );
                        return (
                          <button
                            key={candidate.id}
                            type="button"
                            onClick={() => {
                              const current = selectedNode.prerequisiteNodeIds || [];
                              const next = isPrereq
                                ? current.filter((id) => id !== candidate.id)
                                : [...current, candidate.id];
                              updateSelectedNode({ prerequisiteNodeIds: next });
                            }}
                            className={`px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer ${
                              isPrereq
                                ? 'bg-[#2a2117] border-[#dfb563] text-[#dfb563]'
                                : 'bg-[#100d0b] border-[#e8ce9e]/10 text-[#9a8b74] hover:text-[#f3ead8]'
                            }`}
                          >
                            {candidate.title}
                          </button>
                        );
                      })}
                  </div>
                </section>

                {/* Rewards & Unlocks */}
                <section className="pt-4 border-t border-[#e8ce9e]/10 space-y-3">
                  <h2 className="text-xs font-semibold text-[#dfb563]">
                    Stat Bonuses &amp; Unlocks (Per Rank)
                  </h2>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { key: 'str', label: 'STR' },
                        { key: 'dex', label: 'DEX' },
                        { key: 'con', label: 'CON' },
                        { key: 'int', label: 'INT' },
                        { key: 'wis', label: 'WIS' },
                        { key: 'cha', label: 'CHA' },
                        { key: 'maxHp', label: 'Max HP' },
                        { key: 'maxMana', label: 'Max MP' },
                        { key: 'maxStamina', label: 'Max Sta' },
                        { key: 'ac', label: 'AC' },
                      ] as const
                    ).map((stat) => (
                      <div key={stat.key}>
                        <label className="block text-[10px] text-[#9a8b74] mb-0.5">
                          {stat.label}
                        </label>
                        <input
                          type="number"
                          value={selectedNode.bonuses?.[stat.key] || 0}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            const nextBonuses = { ...(selectedNode.bonuses || {}) };
                            if (val === 0) delete nextBonuses[stat.key];
                            else nextBonuses[stat.key] = val;
                            updateSelectedNode({ bonuses: nextBonuses });
                          }}
                          className="w-full px-2 py-1 rounded-md bg-[#100d0b] border border-[#e8ce9e]/12 text-xs font-mono text-[#f3ead8]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[11px] text-[#9a8b74] mb-1">
                        Unlock Combat Ability
                      </label>
                      <select
                        value={selectedNode.unlockAbilityId || ''}
                        onChange={(e) =>
                          updateSelectedNode({ unlockAbilityId: e.target.value || undefined })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs text-[#f3ead8]"
                      >
                        <option value="">None</option>
                        {abilitiesList.map((ab) => (
                          <option key={ab.id} value={ab.id}>
                            {ab.name} ({ab.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#9a8b74] mb-1">
                        Unlock Spell
                      </label>
                      <select
                        value={selectedNode.unlockSpellId || ''}
                        onChange={(e) =>
                          updateSelectedNode({ unlockSpellId: e.target.value || undefined })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs text-[#f3ead8]"
                      >
                        <option value="">None</option>
                        {spellsList.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {sp.name} ({sp.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-[#9a8b74] mb-1">Bonus Gold</label>
                        <input
                          type="number"
                          min={0}
                          value={selectedNode.bonusGold || 0}
                          onChange={(e) =>
                            updateSelectedNode({
                              bonusGold: Math.max(0, Number(e.target.value) || 0) || undefined,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#9a8b74] mb-1">
                          Grant Story Flag
                        </label>
                        <input
                          type="text"
                          value={selectedNode.storyFlagGranted || ''}
                          onChange={(e) =>
                            updateSelectedNode({
                              storyFlagGranted: e.target.value.trim() || undefined,
                            })
                          }
                          placeholder="e.g. mastery_vanguard"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                        />
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {inspectorTab === 'rules' && (
              <div className="space-y-5">
                <section className="space-y-2.5">
                  <h2 className="text-xs font-semibold text-[#dfb563]">Tree Presentation</h2>
                  <div>
                    <label className="block text-[11px] text-[#9a8b74] mb-1">Title</label>
                    <input
                      type="text"
                      value={tree.title}
                      onChange={(e) => updateTree((prev) => ({ ...prev, title: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs text-[#f3ead8]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#9a8b74] mb-1">Subtitle</label>
                    <textarea
                      rows={2}
                      value={tree.subtitle}
                      onChange={(e) =>
                        updateTree((prev) => ({ ...prev, subtitle: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs text-[#f3ead8]"
                    />
                  </div>
                </section>

                <section className="pt-4 border-t border-[#e8ce9e]/10 space-y-2.5">
                  <h2 className="text-xs font-semibold text-[#dfb563]">Quick Upgrade Presets</h2>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => applyPresetMode('ALL_FLEXIBLE')}
                      className="p-2.5 rounded-lg bg-[#191512] hover:bg-[#241e18] border border-[#e8ce9e]/14 text-left cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-[#f3ead8]">All Methods</div>
                      <div className="text-[10px] text-[#9a8b74] mt-0.5">
                        Level-Up SP, XP &amp; Items
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPresetMode('LEVEL_UP_ONLY')}
                      className="p-2.5 rounded-lg bg-[#191512] hover:bg-[#241e18] border border-[#e8ce9e]/14 text-left cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-[#f3ead8]">Level-Up Only</div>
                      <div className="text-[10px] text-[#9a8b74] mt-0.5">
                        Classic Skill Points per level
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPresetMode('XP_AND_LEVEL')}
                      className="p-2.5 rounded-lg bg-[#191512] hover:bg-[#241e18] border border-[#e8ce9e]/14 text-left cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-[#f3ead8]">XP + Level-Up</div>
                      <div className="text-[10px] text-[#9a8b74] mt-0.5">
                        Spend SP or direct XP
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPresetMode('ITEMS_ONLY')}
                      className="p-2.5 rounded-lg bg-[#191512] hover:bg-[#241e18] border border-[#e8ce9e]/14 text-left cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-[#f3ead8]">
                        Tablets &amp; Scrolls
                      </div>
                      <div className="text-[10px] text-[#9a8b74] mt-0.5">
                        Item consumption only
                      </div>
                    </button>
                  </div>
                </section>

                <section className="pt-4 border-t border-[#e8ce9e]/10 space-y-3">
                  <h2 className="text-xs font-semibold text-[#dfb563]">
                    Upgrade Method Controls
                  </h2>

                  <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/12 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tree.allowSkillPointUpgrade}
                      onChange={(e) =>
                        updateTree((prev) => ({
                          ...prev,
                          allowSkillPointUpgrade: e.target.checked,
                        }))
                      }
                      className="mt-0.5 accent-[#dfb563]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#f3ead8]">
                        Allow Level-Up Skill Points
                      </div>
                      <div className="text-[11px] text-[#9a8b74]">
                        Heroes earn Skill Points on level-up to spend on nodes.
                      </div>
                    </div>
                  </label>

                  {tree.allowSkillPointUpgrade && (
                    <div className="grid grid-cols-2 gap-2.5 pl-1">
                      <div>
                        <label className="block text-[11px] text-[#9a8b74] mb-1">
                          Points Per Level
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          value={tree.pointsPerLevel}
                          onChange={(e) =>
                            updateTree((prev) => ({
                              ...prev,
                              pointsPerLevel: Math.max(0, Math.min(10, Number(e.target.value) || 0)),
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#9a8b74] mb-1">
                          Starting Skill Points
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={tree.startingSkillPoints}
                          onChange={(e) =>
                            updateTree((prev) => ({
                              ...prev,
                              startingSkillPoints: Math.max(
                                0,
                                Math.min(20, Number(e.target.value) || 0)
                              ),
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/14 text-xs font-mono text-[#f3ead8]"
                        />
                      </div>
                    </div>
                  )}

                  <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/12 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tree.allowXpUpgrade}
                      onChange={(e) =>
                        updateTree((prev) => ({ ...prev, allowXpUpgrade: e.target.checked }))
                      }
                      className="mt-0.5 accent-[#dfb563]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#f3ead8]">
                        Allow Direct XP Spending
                      </div>
                      <div className="text-[11px] text-[#9a8b74]">
                        Players may trade accumulated XP directly to unlock skill ranks.
                      </div>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/12 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tree.allowItemUpgrade}
                      onChange={(e) =>
                        updateTree((prev) => ({ ...prev, allowItemUpgrade: e.target.checked }))
                      }
                      className="mt-0.5 accent-[#dfb563]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#f3ead8]">
                        Allow Consumable Item Upgrades
                      </div>
                      <div className="text-[11px] text-[#9a8b74]">
                        Players may consume specified Item IDs (tablets, scrolls, relics, or any item) to unlock skills.
                      </div>
                    </div>
                  </label>
                </section>
              </div>
            )}

            {inspectorTab === 'branches' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-[#dfb563]">Skill Branches</h2>
                  <button
                    type="button"
                    onClick={handleAddBranch}
                    className="text-xs text-[#dfb563] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Add Branch</span>
                  </button>
                </div>

                {tree.branches.map((branch, idx) => (
                  <div
                    key={branch.id}
                    className="p-3 rounded-xl bg-[#100d0b] border border-[#e8ce9e]/12 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: branch.accentColor }}
                        />
                        <span className="text-xs font-semibold text-[#f3ead8] truncate">
                          {branch.name}
                        </span>
                      </div>
                      {tree.branches.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteBranch(branch.id)}
                          className="p-1 rounded text-[#e07a6b] hover:bg-[#2a1a18] cursor-pointer"
                          title="Delete branch"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={branch.name}
                      onChange={(e) => {
                        const next = [...tree.branches];
                        next[idx] = { ...next[idx], name: e.target.value };
                        updateTree((prev) => ({ ...prev, branches: next }));
                      }}
                      placeholder="Branch name"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#16120f] border border-[#e8ce9e]/12 text-xs text-[#f3ead8]"
                    />

                    <input
                      type="text"
                      value={branch.tagline}
                      onChange={(e) => {
                        const next = [...tree.branches];
                        next[idx] = { ...next[idx], tagline: e.target.value };
                        updateTree((prev) => ({ ...prev, branches: next }));
                      }}
                      placeholder="Branch tagline"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#16120f] border border-[#e8ce9e]/12 text-xs text-[#b6a68d]"
                    />

                    <div className="flex items-center gap-1.5">
                      {BRANCH_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => {
                            const next = [...tree.branches];
                            next[idx] = { ...next[idx], accentColor: hex };
                            updateTree((prev) => ({ ...prev, branches: next }));
                          }}
                          style={{ backgroundColor: hex }}
                          className={`w-5 h-5 rounded-full cursor-pointer border-2 ${
                            branch.accentColor === hex ? 'border-white' : 'border-transparent'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Non-blocking Toast */}
        {toast && (
          <div className="fixed bottom-4 right-4 z-50 px-3.5 py-2 rounded-lg bg-[#221c16] border border-[#dfb563]/45 text-xs font-medium text-[#f3ead8] shadow-xl">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
};
