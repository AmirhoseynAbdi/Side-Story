import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Dices,
  Play,
  Swords,
} from 'lucide-react';
import { CustomBackgroundAsset, QuestDefinition, QuestStepCard, WorldNode } from '../../../types';
import { assetService } from '../../../services/assetService';
import { resolveOptionTarget } from '../../../services/questGraphService';

interface QuestLiveCardPreviewProps {
  quest: QuestDefinition;
  mode: 'starter' | 'step';
  step?: QuestStepCard;
  stepIndex: number;
  selectedOptionIdx: number;
  worldNodes: Record<string, WorldNode>;
  customBackgrounds: CustomBackgroundAsset[];
  onSelectOption: (optIdx: number) => void;
  onSimulateFollowOption: (optIdx: number) => void;
  onSimulateAcceptStarter: () => void;
}

const DIRECTION_META = [
  { key: 'right', arrow: '→', label: 'Swipe Right', tilt: 'rotate(2.2deg) translateX(6px)', icon: ArrowRight },
  { key: 'left', arrow: '←', label: 'Swipe Left', tilt: 'rotate(-2.2deg) translateX(-6px)', icon: ArrowLeft },
  { key: 'down', arrow: '↓', label: 'Swipe Down', tilt: 'translateY(5px)', icon: ArrowDown },
  { key: 'up', arrow: '↑', label: 'Swipe Up', tilt: 'translateY(-5px)', icon: ArrowUp },
];

export const QuestLiveCardPreview: React.FC<QuestLiveCardPreviewProps> = ({
  quest,
  mode,
  step,
  stepIndex,
  selectedOptionIdx,
  worldNodes,
  customBackgrounds,
  onSelectOption,
  onSimulateFollowOption,
  onSimulateAcceptStarter,
}) => {
  const [hoveredDirIdx, setHoveredDirIdx] = useState<number | null>(null);

  const isStarter = mode === 'starter' || !step;
  const activeTitle = isStarter
    ? quest.starterCard.title || 'Untitled Quest Starter'
    : step.title || `Chapter ${stepIndex + 1}`;
  const activeSpeaker = isStarter
    ? quest.starterCard.npcName || 'Quest Giver'
    : step.targetName || 'Encounter Target';
  const activeDesc = isStarter
    ? quest.starterCard.description || 'Write the starter pitch that draws players into this storyline.'
    : step.description || 'Write the encounter scene description players read on this card.';
  const activeIcon = isStarter
    ? quest.starterCard.icon || 'elder.png'
    : step.icon || quest.starterCard.icon || 'elder.png';

  const rawLocId = isStarter
    ? quest.starterCard.locationId
    : step.locationId || quest.starterCard.locationId;
  const locationName =
    rawLocId && rawLocId !== 'ANY'
      ? worldNodes[rawLocId]?.name || rawLocId
      : 'Any Location Deck';

  const bgResolution = assetService.resolveStageBackground(
    (!isStarter && step.backgroundImage) || '',
    `${activeTitle} ${activeSpeaker} ${locationName} ${activeDesc}`,
    customBackgrounds
  );

  const options = isStarter ? [] : step.options || [];
  const activeTiltIdx = hoveredDirIdx !== null ? hoveredDirIdx : !isStarter ? selectedOptionIdx : null;
  const cardTransform =
    activeTiltIdx !== null && DIRECTION_META[activeTiltIdx]
      ? DIRECTION_META[activeTiltIdx].tilt
      : 'none';

  const activeOpt = !isStarter ? options[selectedOptionIdx] : undefined;
  const activeOptDest = activeOpt
    ? resolveOptionTarget(quest, stepIndex, activeOpt, 'success')
    : null;

  return (
    <div
      data-testid="quest-live-card-preview"
      className="flex flex-col h-full bg-[#13100d] overflow-hidden"
    >
      {/* Preview Toolbar */}
      <div className="px-3.5 py-2 border-b border-[#e8ce9e]/10 bg-[#171310] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 text-xs min-w-0">
          <span className="font-medium text-[#f3ead8] whitespace-nowrap">Live Card Preview</span>
          <span className="text-[#5e5242]" aria-hidden="true">·</span>
          <span className="text-[#a6967f] truncate">{locationName}</span>
        </div>

        {isStarter ? (
          <button
            type="button"
            onClick={onSimulateAcceptStarter}
            className="px-2.5 py-1 rounded-md bg-[#221c17] hover:bg-[#2c241d] border border-[#59a976]/40 text-[#59a976] text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play size={11} />
            <span>Preview Accept</span>
          </button>
        ) : (
          activeOpt && (
            <button
              type="button"
              data-testid="quest-preview-follow-btn"
              onClick={() => onSimulateFollowOption(selectedOptionIdx)}
              className="px-2.5 py-1 rounded-md bg-[#221c17] hover:bg-[#2c241d] border border-[#dfb563]/40 text-[#dfb563] text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play size={11} />
              <span>
                {activeOptDest?.target === 'COMPLETE'
                  ? 'Simulate → Complete'
                  : typeof activeOptDest?.target === 'number'
                    ? `Simulate → Ch. ${activeOptDest.target + 1}`
                    : 'Simulate Choice'}
              </span>
            </button>
          )
        )}
      </div>

      {/* Interactive Card Stage */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-center gap-3">
        {/* Faithful 16-bit Pixel-Crisp In-Game Card Container */}
        <div className="pixel-preview-stage w-full max-w-[300px]">
          <div
            style={{ transform: cardTransform }}
            className="rpg-card-frame-active bg-[#1b1612] overflow-hidden transition-transform duration-150 ease-out"
          >
            {/* Scene Backdrop + Foreground Portrait */}
            <div className="relative h-36 bg-[#120f0c] overflow-hidden">
              <img
                src={bgResolution.imageUrl}
                alt={locationName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#120f0c] via-[#120f0c]/30 to-transparent" />

              {/* Chapter / Starter Header Strip */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2 text-[10px] font-mono text-[#f4ead5]">
                <span className="px-1.5 py-0.5 bg-[#120f0c]/85 border border-[#dfb563]/50 text-[#dfb563] truncate">
                  {isStarter
                    ? 'QUEST OFFER'
                    : `CH. ${stepIndex + 1} / ${Math.max(1, quest.steps.length)}`}
                </span>
                <span className="px-1.5 py-0.5 bg-[#120f0c]/80 text-[#b6a68d] truncate max-w-[130px]">
                  {locationName}
                </span>
              </div>

              {/* Character Portrait */}
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-28 w-28 flex items-end justify-center pointer-events-none">
                <img
                  src={assetService.getAvatarUrl(activeIcon)}
                  alt={activeSpeaker}
                  referrerPolicy="no-referrer"
                  className="max-h-28 max-w-28 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                />
              </div>
            </div>

            {/* Card Narrative Body */}
            <div className="p-3.5 space-y-2 border-t border-[#e8ce9e]/20 bg-[#18130f]">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#dfb563] truncate">
                  {quest.title}
                </div>
                <div className="text-sm font-bold text-[#f4ead5] leading-snug">
                  {activeTitle}
                </div>
                <div className="text-[11px] text-[#b6a68d]">{activeSpeaker}</div>
              </div>

              {!isStarter && step.objective && (
                <div className="px-2 py-1.5 bg-[#120f0c] border border-[#dfb563]/30 text-[11px] text-[#e8ce9e] leading-snug">
                  Objective: {step.objective}
                </div>
              )}

              <p className="text-xs text-[#d9cbb4] leading-relaxed line-clamp-4">
                {activeDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Directional Choice Strip Underneath Preview Card */}
        <div className="w-full max-w-[300px] space-y-1.5">
          {isStarter ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onMouseEnter={() => setHoveredDirIdx(1)}
                onMouseLeave={() => setHoveredDirIdx(null)}
                className="px-2.5 py-2 rounded-lg bg-[#1c1514] border border-[#cf564e]/35 text-xs text-[#e58b84] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft size={12} />
                <span className="truncate">{quest.starterCard.refuseLabel || 'Refuse'}</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setHoveredDirIdx(0)}
                onMouseLeave={() => setHoveredDirIdx(null)}
                onClick={onSimulateAcceptStarter}
                className="px-2.5 py-2 rounded-lg bg-[#161f18] border border-[#59a976]/45 text-xs font-medium text-[#79c996] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="truncate">{quest.starterCard.acceptLabel || 'Accept'}</span>
                <ArrowRight size={12} />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {options.map((opt, idx) => {
                const dir = DIRECTION_META[idx] || DIRECTION_META[0];
                const isSelected = idx === selectedOptionIdx;
                return (
                  <button
                    key={opt.id || idx}
                    type="button"
                    onMouseEnter={() => setHoveredDirIdx(idx)}
                    onMouseLeave={() => setHoveredDirIdx(null)}
                    onClick={() => onSelectOption(idx)}
                    className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer flex flex-col gap-0.5 ${
                      isSelected
                        ? 'bg-[#261f18] border-[#dfb563] text-[#f3ead8]'
                        : 'bg-[#181411] border-[#e8ce9e]/12 text-[#b6a68d] hover:border-[#dfb563]/45 hover:text-[#f3ead8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                      <span className={isSelected ? 'text-[#dfb563]' : 'text-[#8d7e69]'}>
                        {dir.arrow} {dir.label.replace('Swipe ', '')}
                      </span>
                      <span className="flex items-center gap-1">
                        {opt.isCheck && (
                          <Dices size={10} className="text-[#6c9be8]" />
                        )}
                        {opt.combatEnemyId && (
                          <Swords size={10} className="text-[#cf564e]" />
                        )}
                        {opt.nextStepIndex === 'COMPLETE' && (
                          <CheckCircle2 size={10} className="text-[#59a976]" />
                        )}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
