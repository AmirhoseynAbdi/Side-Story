import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Dices,
  Flag,
  MapPin,
  Maximize2,
  Plus,
  Swords,
  User,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { QuestDefinition, WorldNode } from '../../../types';
import { assetService } from '../../../services/assetService';
import {
  buildQuestGraphLayout,
  COMPLETE_NODE_ID,
  getStepNodeId,
  QuestGraphEdge,
  QuestGraphEdgeKind,
  QuestGraphNode,
  STARTER_NODE_ID,
} from '../../../services/questGraphService';

interface QuestChapterGraphProps {
  quest: QuestDefinition;
  worldNodes: Record<string, WorldNode>;
  selectedNodeId: string;
  onSelectStarter: () => void;
  onSelectStep: (stepIdx: number) => void;
  onSelectComplete: () => void;
  onAddStep: () => void;
}

const EDGE_COLORS: Record<QuestGraphEdgeKind, string> = {
  ACCEPT: '#59a976',
  NEXT: '#dfb563',
  BRANCH: '#a78bfa',
  FAIL: '#cf564e',
  COMBAT: '#e07a5f',
  COMPLETE: '#59a976',
};

function computeEdgePath(
  from: QuestGraphNode,
  to: QuestGraphNode,
  edge: QuestGraphEdge,
  siblingIndex: number,
  siblingCount: number
): string {
  const spread = siblingCount > 1 ? (siblingIndex - (siblingCount - 1) / 2) * 18 : 0;
  const startX = from.x + from.width;
  const startY = from.y + from.height / 2 + spread;
  const endX = to.x;
  const endY = to.y + to.height / 2 + spread * 0.4;

  if (edge.isBackEdge) {
    // Clean arc below both nodes for backward jumps/loops
    const dipY = Math.max(from.y + from.height, to.y + to.height) + 46 + Math.abs(spread);
    return `M ${startX} ${startY} C ${startX + 44} ${dipY}, ${endX - 44} ${dipY}, ${endX} ${endY}`;
  }

  const dx = Math.max(48, Math.abs(endX - startX) * 0.46);
  return `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`;
}

export const QuestChapterGraph: React.FC<QuestChapterGraphProps> = ({
  quest,
  worldNodes,
  selectedNodeId,
  onSelectStarter,
  onSelectStep,
  onSelectComplete,
  onAddStep,
}) => {
  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 16, y: 12 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const layout = useMemo(() => buildQuestGraphLayout(quest, worldNodes), [quest, worldNodes]);

  const nodesById = useMemo(() => {
    const map: Record<string, QuestGraphNode> = {};
    layout.nodes.forEach((n) => {
      map[n.id] = n;
    });
    return map;
  }, [layout.nodes]);

  const edgeGroups = useMemo(() => {
    const counts = new Map<string, number>();
    const indices = new Map<string, number>();
    layout.edges.forEach((e) => {
      const k = `${e.fromNodeId}__${e.toNodeId}`;
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    return layout.edges.map((e) => {
      const k = `${e.fromNodeId}__${e.toNodeId}`;
      const idx = indices.get(k) || 0;
      indices.set(k, idx + 1);
      return { edge: e, siblingIndex: idx, siblingCount: counts.get(k) || 1 };
    });
  }, [layout.edges]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleFitView = () => {
    setZoom(0.9);
    setPan({ x: 16, y: 12 });
  };

  const { diagnostics } = layout;

  return (
    <div
      data-testid="quest-chapter-graph"
      className="flex flex-col h-full min-h-[240px] bg-[#13100d] overflow-hidden"
    >
      {/* Compact Graph Toolbar */}
      <div className="px-3.5 py-2 border-b border-[#e8ce9e]/10 bg-[#171310] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#a6967f]">
          <span className="font-medium text-[#f3ead8]">Chapter Flow</span>
          <span className="text-[#5e5242]" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[11px]">
            {diagnostics.totalChapters} {diagnostics.totalChapters === 1 ? 'chapter' : 'chapters'}
          </span>
          <span className="text-[#5e5242]" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[11px]">
            {diagnostics.totalChoices} choices
          </span>
          <span className="text-[#5e5242]" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[11px]">
            {diagnostics.endingCount} {diagnostics.endingCount === 1 ? 'ending' : 'endings'}
          </span>
          {diagnostics.warnings.length > 0 && (
            <>
              <span className="text-[#5e5242]" aria-hidden="true">·</span>
              <span
                title={diagnostics.warnings.join(' | ')}
                className="inline-flex items-center gap-1 text-[11px] text-[#e09f5a] font-medium"
              >
                <AlertTriangle size={12} />
                <span>{diagnostics.warnings[0]}</span>
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-[#100d0b] border border-[#e8ce9e]/12 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.12).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1 rounded text-[#a6967f] hover:text-[#f3ead8] hover:bg-[#221c17] cursor-pointer"
            >
              <ZoomOut size={13} />
            </button>
            <span className="px-1.5 text-[11px] font-mono tabular-nums text-[#a6967f] min-w-[40px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.12).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1 rounded text-[#a6967f] hover:text-[#f3ead8] hover:bg-[#221c17] cursor-pointer"
            >
              <ZoomIn size={13} />
            </button>
            <button
              type="button"
              onClick={handleFitView}
              aria-label="Reset view"
              title="Reset Pan & Zoom"
              className="p-1 rounded text-[#a6967f] hover:text-[#f3ead8] hover:bg-[#221c17] cursor-pointer"
            >
              <Maximize2 size={12} />
            </button>
          </div>

          <button
            type="button"
            data-testid="quest-graph-add-chapter-btn"
            onClick={onAddStep}
            className="px-2.5 py-1.5 rounded-lg bg-[#251e18] hover:bg-[#31281f] border border-[#dfb563]/35 text-[#dfb563] text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus size={13} />
            <span>Add Chapter</span>
          </button>
        </div>
      </div>

      {/* Interactive Pannable Dot-Grid Canvas */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="flex-1 relative overflow-auto studio-dot-grid cursor-grab active:cursor-grabbing select-none"
      >
        <div
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="relative transition-transform duration-75 ease-out"
        >
          {/* SVG Bezier Edge Layer */}
          <svg
            width={layout.width}
            height={layout.height}
            className="absolute inset-0 pointer-events-none overflow-visible"
          >
            <defs>
              {(Object.keys(EDGE_COLORS) as QuestGraphEdgeKind[]).map((kind) => (
                <marker
                  key={kind}
                  id={`arrow_${kind}`}
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M 0 1 L 7 4 L 0 7 z" fill={EDGE_COLORS[kind]} />
                </marker>
              ))}
            </defs>

            {edgeGroups.map(({ edge, siblingIndex, siblingCount }) => {
              const from = nodesById[edge.fromNodeId];
              const to = nodesById[edge.toNodeId];
              if (!from || !to) return null;
              const isRelated =
                edge.fromNodeId === selectedNodeId || edge.toNodeId === selectedNodeId;
              const d = computeEdgePath(from, to, edge, siblingIndex, siblingCount);
              const color = EDGE_COLORS[edge.kind];
              return (
                <path
                  key={edge.id}
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={isRelated ? 2.4 : 1.6}
                  strokeOpacity={isRelated ? 0.95 : 0.42}
                  strokeDasharray={edge.isCheckFail ? '5 4' : undefined}
                  markerEnd={`url(#arrow_${edge.kind})`}
                />
              );
            })}
          </svg>

          {/* Interactive HTML Nodes */}
          {layout.nodes.map((node) => {
            const isSelected = node.id === selectedNodeId;

            if (node.kind === 'STARTER') {
              return (
                <button
                  key={node.id}
                  type="button"
                  data-testid="quest-graph-node-starter"
                  onClick={onSelectStarter}
                  style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
                  className={`absolute rounded-xl p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#251f18] border-2 border-[#dfb563] shadow-lg'
                      : 'bg-[#1a1612] border border-[#59a976]/45 hover:border-[#dfb563]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#59a976]">
                      <Flag size={11} />
                      <span>Starter Card</span>
                    </span>
                    <span className="text-[#8d7e69] truncate max-w-[110px]">
                      {node.locationLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={assetService.getAvatarUrl(node.icon)}
                      alt={node.title}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-lg object-cover bg-[#100d0b] border border-[#e8ce9e]/20 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-serif font-semibold text-[#f3ead8] truncate">
                        {node.title}
                      </div>
                      <div className="text-[11px] text-[#a6967f] truncate">{node.subtitle}</div>
                    </div>
                  </div>
                </button>
              );
            }

            if (node.kind === 'COMPLETE') {
              return (
                <button
                  key={node.id}
                  type="button"
                  data-testid="quest-graph-node-complete"
                  onClick={onSelectComplete}
                  style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
                  className={`absolute rounded-xl p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#1f261e] border-2 border-[#59a976] shadow-lg'
                      : 'bg-[#171b16] border border-[#59a976]/35 hover:border-[#59a976]/75'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#59a976]">
                    <CheckCircle2 size={14} />
                    <span>{node.title}</span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#c8b9a3]">
                    {node.subtitle}
                  </div>
                </button>
              );
            }

            const stepIdx = node.stepIndex ?? 0;
            return (
              <button
                key={node.id}
                type="button"
                data-testid={`quest-graph-node-step-${stepIdx}`}
                onClick={() => onSelectStep(stepIdx)}
                style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
                className={`absolute rounded-xl p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#261f18] border-2 border-[#dfb563] shadow-lg'
                    : node.isUnreachable
                      ? 'bg-[#1b1513] border border-[#cf564e]/55 hover:border-[#dfb563]/60'
                      : 'bg-[#1a1612] border border-[#e8ce9e]/16 hover:border-[#dfb563]/55'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-semibold text-[#dfb563] tabular-nums">
                    Ch. {stepIdx + 1}
                  </span>
                  <div className="flex items-center gap-2 text-[#a6967f] min-w-0">
                    <span className="truncate max-w-[100px]">{node.locationLabel}</span>
                    {node.warnings.length > 0 && (
                      <span title={node.warnings.join(' · ')} className="text-[#e09f5a] shrink-0">
                        <AlertTriangle size={12} />
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={assetService.getAvatarUrl(node.icon)}
                    alt={node.title}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-lg object-cover bg-[#100d0b] border border-[#e8ce9e]/18 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-serif font-semibold text-[#f3ead8] truncate">
                      {node.title}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#8d7e69] mt-0.5">
                      {node.interactionType === 'NPC' ? (
                        <User size={10} className="shrink-0" />
                      ) : (
                        <MapPin size={10} className="shrink-0" />
                      )}
                      <span className="truncate">{node.subtitle}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#8d7e69]">
                  <span>
                    {node.optionCount} {node.optionCount === 1 ? 'choice' : 'choices'}
                  </span>
                  <div className="flex items-center gap-2">
                    {node.hasSkillCheck && (
                      <span title="Has D20 Skill Check" className="text-[#6c9be8] inline-flex items-center gap-0.5">
                        <Dices size={11} />
                        <span>D20</span>
                      </span>
                    )}
                    {node.hasCombat && (
                      <span title="Triggers Combat" className="text-[#cf564e] inline-flex items-center gap-0.5">
                        <Swords size={11} />
                        <span>Fight</span>
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Legend Strip */}
      <div className="px-3.5 py-1.5 border-t border-[#e8ce9e]/8 bg-[#15120f] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#8d7e69] shrink-0">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#dfb563]" />
          <span>Linear Next</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#a78bfa]" />
          <span>Branch Jump</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t border-dashed border-[#cf564e]" />
          <span>Check Fail</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#e07a5f]" />
          <span>Combat Beat</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#59a976]" />
          <span>Complete</span>
        </span>
      </div>
    </div>
  );
};
