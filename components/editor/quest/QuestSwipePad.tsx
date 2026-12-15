import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Dices,
  Plus,
  Swords,
} from 'lucide-react';
import { QuestDefinition, QuestStepOption } from '../../../types';
import { resolveOptionTarget } from '../../../services/questGraphService';

interface QuestSwipePadProps {
  quest: QuestDefinition;
  stepIndex: number;
  options: QuestStepOption[];
  selectedOptionIdx: number;
  onSelectOption: (idx: number) => void;
  onAddOption: () => void;
}

const SLOTS = [
  { idx: 3, dir: 'Up', arrow: '↑', icon: ArrowUp, gridArea: 'col-start-2 row-start-1' },
  { idx: 1, dir: 'Left', arrow: '←', icon: ArrowLeft, gridArea: 'col-start-1 row-start-2' },
  { idx: 0, dir: 'Right', arrow: '→', icon: ArrowRight, gridArea: 'col-start-3 row-start-2' },
  { idx: 2, dir: 'Down', arrow: '↓', icon: ArrowDown, gridArea: 'col-start-2 row-start-3' },
];

export const QuestSwipePad: React.FC<QuestSwipePadProps> = ({
  quest,
  stepIndex,
  options,
  selectedOptionIdx,
  onSelectOption,
  onAddOption,
}) => {
  const describeTarget = (opt: QuestStepOption): string => {
    const res = resolveOptionTarget(quest, stepIndex, opt, 'success');
    if (res.target === 'COMPLETE') return 'Complete Quest';
    if (typeof res.target === 'number') return `Ch. ${res.target + 1}`;
    return 'Next';
  };

  return (
    <div data-testid="quest-swipe-pad" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold text-[#f3ead8]">4-Direction Swipe Pad</h4>
          <p className="text-[11px] text-[#8d7e69]">
            Select any swipe direction to edit its label, D20 check, combat trigger, or branch.
          </p>
        </div>
        <span className="text-[11px] font-mono tabular-nums text-[#a6967f]">
          {options.length} / 4 slots
        </span>
      </div>

      {/* Visual Compass Grid */}
      <div className="grid grid-cols-3 grid-rows-3 gap-2 p-2.5 rounded-xl bg-[#13100d] border border-[#e8ce9e]/10">
        {/* Center Card Anchor */}
        <div className="col-start-2 row-start-2 rounded-lg bg-[#1c1713] border border-[#e8ce9e]/12 flex flex-col items-center justify-center p-2 text-center">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#dfb563]">
            Ch. {stepIndex + 1}
          </span>
          <span className="text-[10px] text-[#8d7e69] mt-0.5">Card Center</span>
        </div>

        {SLOTS.map(({ idx, dir, icon: DirIcon, gridArea }) => {
          const opt = options[idx];
          const isSelected = idx === selectedOptionIdx && Boolean(opt);
          const isNextAddable = !opt && idx === options.length;

          if (!opt) {
            return (
              <button
                key={dir}
                type="button"
                disabled={!isNextAddable}
                onClick={isNextAddable ? onAddOption : undefined}
                className={`${gridArea} rounded-lg border border-dashed p-2 flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                  isNextAddable
                    ? 'border-[#dfb563]/35 text-[#dfb563] hover:bg-[#221c17] cursor-pointer'
                    : 'border-[#e8ce9e]/8 text-[#5e5242] opacity-60 cursor-not-allowed'
                }`}
              >
                <span className="flex items-center gap-1">
                  {isNextAddable ? <Plus size={12} /> : <DirIcon size={12} />}
                  <span>{isNextAddable ? `Add ${dir}` : `${dir} empty`}</span>
                </span>
              </button>
            );
          }

          return (
            <button
              key={dir}
              type="button"
              data-testid={`quest-swipe-slot-${idx}`}
              onClick={() => onSelectOption(idx)}
              className={`${gridArea} rounded-lg p-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 border ${
                isSelected
                  ? 'bg-[#282018] border-[#dfb563] text-[#f3ead8]'
                  : 'bg-[#1a1612] border-[#e8ce9e]/12 text-[#c8b9a3] hover:border-[#dfb563]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                <span className={`inline-flex items-center gap-1 ${isSelected ? 'text-[#dfb563]' : 'text-[#8d7e69]'}`}>
                  <DirIcon size={11} />
                  <span>{dir}</span>
                </span>
                <span className="flex items-center gap-1">
                  {opt.isCheck && (
                    <span title={`${(opt.checkAttribute || 'wis').toUpperCase()} DC ${opt.difficultyClass || 10}`}>
                      <Dices size={11} className="text-[#6c9be8]" />
                    </span>
                  )}
                  {opt.combatEnemyId && (
                    <span title="Triggers Combat">
                      <Swords size={11} className="text-[#cf564e]" />
                    </span>
                  )}
                  {opt.nextStepIndex === 'COMPLETE' && (
                    <span title="Completes Quest">
                      <CheckCircle2 size={11} className="text-[#59a976]" />
                    </span>
                  )}
                </span>
              </div>

              <div className="text-[11px] font-medium truncate leading-tight">
                {opt.label || `Choice ${idx + 1}`}
              </div>

              <div className="text-[10px] font-mono text-[#8d7e69] truncate">
                → {describeTarget(opt)}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
