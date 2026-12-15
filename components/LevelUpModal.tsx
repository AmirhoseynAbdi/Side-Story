import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpCircle, Sparkles, X, Plus } from 'lucide-react';
import { Agent, Attribute } from '../types';
import {
  STAT_ROLE_SUMMARIES,
  getAttributeMod,
  getStatUpgradePreview,
} from '../services/statRules';

interface LevelUpModalProps {
  isOpen: boolean;
  agent: Agent;
  onUpgradeStat: (attribute: Attribute) => void;
  onOpenSkillTree?: () => void;
  onClose: () => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  isOpen,
  agent,
  onUpgradeStat,
  onOpenSkillTree,
  onClose,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [upgradedKey, setUpgradedKey] = useState<Attribute | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { stats } = agent;
  const availablePoints = stats.unspentStatPoints || 0;
  const availableSkillPoints = agent.skillPoints || 0;

  const handleStatClick = (key: Attribute) => {
    onUpgradeStat(key);
    setUpgradedKey(key);
    window.setTimeout(() => {
      setUpgradedKey((prev) => (prev === key ? null : prev));
    }, 500);
  };

  return (
    <motion.div
      data-testid="level-up-modal"
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[220] flex items-center justify-center p-3 sm:p-4 bg-[#090705]/90"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-3xl max-h-[90vh] rpg-modal-frame flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 rpg-modal-header flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center text-[#dfb563] shrink-0">
              <ArrowUpCircle size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#f4ead5]">
                  Level Up · {agent.name}
                </h2>
                <span className="text-[11px] font-mono px-2 py-0.5 bg-[#120f0c] border border-[#dfb563]/40 text-[#dfb563]">
                  Lv.{agent.level}
                </span>
              </div>
              <p className="text-xs text-[#b6a68d] mt-0.5">
                Choose an attribute to upgrade. Each stat plaque shows what it governs and your immediate +1 gain.
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close Level Up Modal"
            onClick={onClose}
            className="p-2 rpg-btn-iron text-[#b6a68d] hover:text-[#f4ead5] transition-colors cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Points Banner */}
        <div className="px-5 py-2.5 bg-[#120f0c] border-b border-white/[0.07] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 text-xs flex-wrap">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className={availablePoints > 0 ? 'text-[#dfb563]' : 'text-emerald-400'} />
              <span
                data-testid="levelup-points-remaining"
                className={`font-semibold ${availablePoints > 0 ? 'text-[#dfb563]' : 'text-emerald-300'}`}
              >
                {availablePoints > 0
                  ? `${availablePoints} Stat ${availablePoints === 1 ? 'Point' : 'Points'} Available`
                  : 'All Stat Points Allocated'}
              </span>
            </div>
            {availableSkillPoints > 0 && (
              <span className="font-mono text-[#dfb563]">
                · {availableSkillPoints} Skill {availableSkillPoints === 1 ? 'Point' : 'Points'}
              </span>
            )}
          </div>
          <span className="text-[11px] font-mono text-stone-500 tabular-nums">
            XP {stats.xp}/{stats.maxXp}
          </span>
        </div>

        {/* Unfolding golden crest hairline */}
        <motion.div
          initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0.4 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="h-px w-full origin-center bg-gradient-to-r from-transparent via-[#dfb563]/60 to-transparent shrink-0"
        />

        {/* 6 Attribute Upgrade Cards */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-[#120f0c]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {STAT_ROLE_SUMMARIES.map((role, idx) => {
              const currentVal = stats[role.key];
              const mod = getAttributeMod(currentVal);
              const modText = mod >= 0 ? `+${mod}` : `${mod}`;
              const previewLines = getStatUpgradePreview(stats, role.key);
              const isJustUpgraded = upgradedKey === role.key;

              return (
                <motion.div
                  key={role.key}
                  data-testid={`levelup-card-${role.key}`}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={
                    isJustUpgraded && !prefersReducedMotion
                      ? { opacity: 1, y: 0, scale: [1, 1.02, 1] }
                      : { opacity: 1, y: 0, scale: 1 }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0 : isJustUpgraded ? 0.26 : 0.18,
                    delay: isJustUpgraded || prefersReducedMotion ? 0 : idx * 0.03,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`rpg-plaque p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                    isJustUpgraded ? 'border-[#dfb563]' : ''
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono font-bold text-[#f4ead5]">
                            {role.shortLabel}
                          </span>
                          <span className="text-sm font-serif font-semibold text-[#e6d7bd]">
                            {role.name}
                          </span>
                        </div>
                        <div className="text-[10px] font-medium uppercase tracking-wider text-[#dfb563] mt-0.5">
                          {role.primaryRole}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-base font-mono font-bold tabular-nums text-white">
                          {currentVal}
                          {availablePoints > 0 && (
                            <span className="text-emerald-400 text-xs ml-1">→ {currentVal + 1}</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-[#b6a68d]">
                          Mod {modText}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#d6c8b0] leading-relaxed">
                      {role.effectsSummary}
                    </p>

                    <div className="pt-1 border-t border-[#dfb563]/14 space-y-0.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9d8e77]">
                        Next +1 Gain
                      </div>
                      <div className="text-[11px] font-mono text-emerald-300">
                        {previewLines.join(' · ')}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid={`levelup-upgrade-${role.key}`}
                    disabled={availablePoints <= 0}
                    onClick={() => handleStatClick(role.key)}
                    className={`w-full py-2 px-3 text-xs font-serif font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-colors ${
                      availablePoints > 0
                        ? 'rpg-btn-gold cursor-pointer active:scale-[0.99]'
                        : 'bg-[#120f0c] text-stone-500 border border-[#e8ce9e]/10 cursor-not-allowed'
                    }`}
                  >
                    <Plus size={14} />
                    <span>Upgrade {role.shortLabel} (+1)</span>
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#dfb563]/25 bg-[#1b1510] flex items-center justify-between gap-2 shrink-0">
          {onOpenSkillTree ? (
            <button
              type="button"
              data-testid="levelup-open-skill-tree"
              onClick={onOpenSkillTree}
              className="px-4 py-2 rpg-btn-iron text-xs font-serif font-bold text-[#dfb563] transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Skill Tree{availableSkillPoints > 0 ? ` (${availableSkillPoints} SP)` : ''}
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            data-testid="levelup-close"
            onClick={onClose}
            className="px-4 py-2 rpg-btn-iron text-xs font-serif font-bold text-[#f4ead5] transition-colors cursor-pointer"
          >
            {availablePoints > 0 ? 'Save Points for Later' : 'Done'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
