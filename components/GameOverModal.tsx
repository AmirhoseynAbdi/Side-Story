
import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Skull, RefreshCw, LogIn } from 'lucide-react';
import { Agent } from '../types';
import { audioService } from '../services/audioService';

interface GameOverModalProps {
  player?: Agent;
  onRevive: () => void;
  onNewGame: () => void;
}

const MotionDiv = motion.div as any;

export const GameOverModal: React.FC<GameOverModalProps> = ({ player, onRevive, onNewGame }) => {
  const prefersReducedMotion = useReducedMotion();

  if (!player || player.stats.hp > 0) return null;

  const canAffordRevive = player.gold >= 10;

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#090705]/92 p-6"
    >
      <MotionDiv
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rpg-modal-frame p-8 flex flex-col items-center text-center"
      >
        <div className="w-16 h-16 bg-[#261212] rpg-slot border-[#cf564e]/55 flex items-center justify-center mb-5">
          <Skull size={30} className="text-[#ef6a63]" />
        </div>

        <h2 className="text-3xl font-serif font-semibold text-[#f4ead5] tracking-tight mb-2 pixel-title-shadow">
          You Have Fallen
        </h2>
        <p className="text-[#b6a68d] text-xs sm:text-sm mb-7 leading-relaxed">
          Your journey was cut short, yet your ember still lingers.
        </p>

        <div className="w-full space-y-2.5">
          <button
            onClick={() => {
              if (canAffordRevive) {
                audioService.playUiSound('success');
                onRevive();
              } else {
                audioService.playUiSound('error');
              }
            }}
            disabled={!canAffordRevive}
            className={`w-full py-3.5 font-serif font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2.5 transition-colors ${
              canAffordRevive
                ? 'rpg-btn-gold cursor-pointer'
                : 'bg-[#1a1410] text-stone-600 border border-[#e8ce9e]/10 cursor-not-allowed'
            }`}
          >
            <RefreshCw size={15} /> Revive Full (10 Gold)
          </button>

          <button
            onClick={() => {
              audioService.playUiSound('click');
              onNewGame();
            }}
            className="w-full py-3.5 rpg-btn-iron font-serif font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            <LogIn size={15} /> Relinquish Soul
          </button>
        </div>

        {!canAffordRevive && (
          <p className="mt-5 text-[11px] text-[#ef6a63] font-medium">
            Not enough gold to revive.
          </p>
        )}
      </MotionDiv>
    </motion.div>
  );
};
