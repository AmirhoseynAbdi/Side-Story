import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  Flame,
  MapPin,
  Pause,
  Play,
  ScrollText,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  SceneTransitionKind,
  SceneTransitionPayload,
  SceneTransitionTone,
} from '../services/transitionService';
import { assetService } from '../services/assetService';
import { CharacterCutoutImg } from './CharacterCutoutImg';

interface SceneTransitionOverlayProps {
  transition: SceneTransitionPayload | null;
  onContinue: () => void;
}

const TONE_STYLES: Record<
  SceneTransitionTone,
  {
    accentText: string;
    hairline: string;
    barFill: string;
    moteColor: string;
    primaryBg: string;
    primaryHover: string;
    primaryText: string;
    glow: string;
  }
> = {
  gold: {
    accentText: 'text-[#e5bf6e]',
    hairline: 'via-[#dfb563]/45',
    barFill: 'bg-[#dfb563]',
    moteColor: 'bg-[#ecc981]',
    primaryBg: 'bg-[#dfb563]',
    primaryHover: 'hover:bg-[#ecd08e]',
    primaryText: 'text-[#120f0c]',
    glow: 'rgba(223, 181, 99, 0.18)',
  },
  crimson: {
    accentText: 'text-[#ef736b]',
    hairline: 'via-[#cf564e]/55',
    barFill: 'bg-[#d9534f]',
    moteColor: 'bg-[#ef736b]',
    primaryBg: 'bg-[#cf564e]',
    primaryHover: 'hover:bg-[#df6b64]',
    primaryText: 'text-[#fff7f5]',
    glow: 'rgba(207, 86, 78, 0.22)',
  },
  emerald: {
    accentText: 'text-[#6bd09a]',
    hairline: 'via-[#52b783]/45',
    barFill: 'bg-[#52b783]',
    moteColor: 'bg-[#7be0ab]',
    primaryBg: 'bg-[#52b783]',
    primaryHover: 'hover:bg-[#6bc998]',
    primaryText: 'text-[#0c1410]',
    glow: 'rgba(82, 183, 131, 0.18)',
  },
  ember: {
    accentText: 'text-[#f0a55a]',
    hairline: 'via-[#e08b3e]/48',
    barFill: 'bg-[#e59549]',
    moteColor: 'bg-[#f4b16a]',
    primaryBg: 'bg-[#e59549]',
    primaryHover: 'hover:bg-[#f0ab67]',
    primaryText: 'text-[#150e09]',
    glow: 'rgba(229, 149, 73, 0.2)',
  },
  slate: {
    accentText: 'text-[#c9bfa9]',
    hairline: 'via-[#a69880]/40',
    barFill: 'bg-[#c9b99c]',
    moteColor: 'bg-[#d6cbb6]',
    primaryBg: 'bg-[#d8c7a9]',
    primaryHover: 'hover:bg-[#e6d8be]',
    primaryText: 'text-[#120f0c]',
    glow: 'rgba(182, 166, 141, 0.15)',
  },
};

const CUE_LABEL_COLORS: Record<'normal' | 'warning' | 'quest' | 'positive', string> = {
  normal: 'text-[#d9cbb3]',
  warning: 'text-[#f07c74]',
  quest: 'text-[#e5bf6e]',
  positive: 'text-[#73d49f]',
};

// Deterministic pixel dust / ember particles animated strictly on GPU transform & opacity
const AMBIENT_MOTES: ReadonlyArray<{
  leftPct: number;
  startY: number;
  driftX: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  peakOpacity: number;
}> = [
  { leftPct: 8, startY: 82, driftX: 14, sizePx: 3, durationSec: 4.6, delaySec: 0.0, peakOpacity: 0.34 },
  { leftPct: 16, startY: 70, driftX: -12, sizePx: 2, durationSec: 5.2, delaySec: 0.7, peakOpacity: 0.28 },
  { leftPct: 24, startY: 88, driftX: 18, sizePx: 3, durationSec: 4.2, delaySec: 0.3, peakOpacity: 0.38 },
  { leftPct: 33, startY: 76, driftX: -10, sizePx: 2, durationSec: 5.8, delaySec: 1.1, peakOpacity: 0.24 },
  { leftPct: 44, startY: 92, driftX: 16, sizePx: 3, durationSec: 4.9, delaySec: 0.4, peakOpacity: 0.32 },
  { leftPct: 55, startY: 84, driftX: -14, sizePx: 2, durationSec: 5.4, delaySec: 1.4, peakOpacity: 0.26 },
  { leftPct: 66, startY: 89, driftX: 12, sizePx: 3, durationSec: 4.4, delaySec: 0.2, peakOpacity: 0.36 },
  { leftPct: 75, startY: 74, driftX: -16, sizePx: 2, durationSec: 5.0, delaySec: 0.9, peakOpacity: 0.28 },
  { leftPct: 84, startY: 86, driftX: 10, sizePx: 3, durationSec: 4.8, delaySec: 0.5, peakOpacity: 0.34 },
  { leftPct: 92, startY: 78, driftX: -12, sizePx: 2, durationSec: 5.5, delaySec: 1.2, peakOpacity: 0.26 },
];

const renderKindIcon = (kind: SceneTransitionKind, className: string) => {
  switch (kind) {
    case 'TRAVEL':
    case 'CAMPAIGN_ENTRY':
      return <Compass size={14} className={className} />;
    case 'QUEST_START':
      return <ScrollText size={14} className={className} />;
    case 'QUEST_CHAPTER':
      return <BookOpen size={14} className={className} />;
    case 'QUEST_COMPLETE':
      return <Sparkles size={14} className={className} />;
    case 'CAMP_REST':
      return <Flame size={14} className={className} />;
    case 'TURN_PASS':
      return <Clock size={14} className={className} />;
    case 'COMBAT_START':
      return <Swords size={14} className={className} />;
    case 'COMBAT_AFTERMATH':
      return <Shield size={14} className={className} />;
    case 'REALM_UNLOCK':
      return <ShieldAlert size={14} className={className} />;
    default:
      return <Compass size={14} className={className} />;
  }
};

export const SceneTransitionOverlay: React.FC<SceneTransitionOverlayProps> = ({
  transition,
  onContinue,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const onContinueRef = useRef(onContinue);
  onContinueRef.current = onContinue;

  const progressRef = useRef(0);
  const completedRef = useRef(false);

  // Reset progress and pause state whenever a new transition payload arrives
  useEffect(() => {
    setIsPaused(false);
    setProgress(0);
    progressRef.current = 0;
    completedRef.current = false;
  }, [transition?.id]);

  // Smooth GPU-friendly animation frame progress ticker that respects pause & autoAdvance
  useEffect(() => {
    if (!transition) return;
    if (isPaused || completedRef.current) return;

    const totalMs = Math.max(900, transition.durationMs);
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTs));
      lastTs = now;

      const next = Math.min(1, progressRef.current + dt / totalMs);
      progressRef.current = next;
      setProgress(next);

      if (next >= 1) {
        completedRef.current = true;
        if (transition.autoAdvance) {
          onContinueRef.current();
        }
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [transition?.id, transition?.durationMs, transition?.autoAdvance, isPaused]);

  // Keyboard shortcuts: Space / Enter / Escape to continue, P to pause/resume
  useEffect(() => {
    if (!transition) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onContinueRef.current();
      } else if (e.code === 'KeyP' && transition.autoAdvance) {
        e.preventDefault();
        e.stopPropagation();
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [transition]);

  const resolvedBg = useMemo(() => {
    if (!transition) return null;
    return assetService.resolveStageBackground(
      transition.backgroundImage || '',
      transition.locationName || transition.title,
      undefined,
      transition.environmentTheme
    );
  }, [transition]);

  const portraitUrl = useMemo(() => {
    if (!transition?.portraitIcon) return null;
    return assetService.getAvatarUrl(
      transition.portraitIcon,
      transition.portraitAlt || transition.title
    );
  }, [transition?.portraitIcon, transition?.portraitAlt, transition?.title]);

  const tone = transition ? TONE_STYLES[transition.tone] : TONE_STYLES.gold;
  const vitals = transition?.heroVitals;
  const isLowHp = vitals ? vitals.hp / Math.max(1, vitals.maxHp) <= 0.45 : false;

  return (
    <AnimatePresence>
      {transition && (
        <motion.div
          key={transition.id}
          role="dialog"
          aria-modal="true"
          aria-label={transition.title}
          data-testid="scene-transition-overlay"
          data-transition-kind={transition.kind}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[190] bg-[#090705] overflow-hidden select-none"
        >
          {/* Atmospheric pixel-art destination backdrop with crisp subtle settle */}
          {resolvedBg?.imageUrl && (
            <motion.img
              src={resolvedBg.imageUrl}
              alt=""
              aria-hidden="true"
              initial={prefersReducedMotion ? { opacity: 0.72 } : { opacity: 0, scale: 1.03 }}
              animate={prefersReducedMotion ? { opacity: 0.75 } : { opacity: 0.78, scale: 1.06 }}
              transition={{
                opacity: { duration: 0.45, ease: 'easeOut' },
                scale: { duration: 1.4, ease: [0.22, 1, 0.36, 1] },
              }}
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
              style={{ imageRendering: 'pixelated' }}
            />
          )}

          {/* Editorial dark scrim & radial tone aura for guaranteed WCAG AA legibility */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 50% 42%, rgba(12,9,6,0.52) 0%, rgba(9,7,5,0.72) 55%, rgba(7,5,4,0.92) 100%)`,
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(ellipse at 50% 25%, ${tone.glow} 0%, transparent 58%)`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#090705]/78 via-[#0e0b08]/36 to-[#090705]/92 pointer-events-none" />

          {/* Subtle drifting 16-bit pixel embers / atmospheric motes (CSS compositor-only) */}
          {!prefersReducedMotion && (
            <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
              {AMBIENT_MOTES.map((mote, i) => (
                <span
                  key={i}
                  className={`scene-mote absolute block ${tone.moteColor}`}
                  style={
                    {
                      left: `${mote.leftPct}%`,
                      top: `${mote.startY}%`,
                      width: `${mote.sizePx}px`,
                      height: `${mote.sizePx}px`,
                      animationPlayState: isPaused ? 'paused' : 'running',
                      '--mote-dx': `${mote.driftX}px`,
                      '--mote-dur': `${mote.durationSec}s`,
                      '--mote-delay': `${mote.delaySec}s`,
                      '--mote-opacity': String(mote.peakOpacity),
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          {/* Main scrollable safe-area layout */}
          <div className="relative z-10 h-full w-full overflow-y-auto overflow-x-hidden">
            <div className="min-h-full w-full max-w-2xl mx-auto px-5 sm:px-8 py-6 sm:py-10 flex flex-col justify-between gap-6">
              {/* Top subtle chapter / transition kicker + compact Hero Tactical Vitals Strip */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.05 }}
                className="flex flex-col gap-1.5 pt-1"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {renderKindIcon(transition.kind, `${tone.accentText} shrink-0`)}
                    <span
                      className={`text-[11px] font-mono uppercase tracking-[0.2em] font-semibold truncate ${tone.accentText}`}
                    >
                      {transition.kicker}
                    </span>
                  </div>
                  {transition.autoAdvance && (
                    <span className="text-[11px] font-mono tabular-nums text-[#a8987e] shrink-0">
                      {isPaused ? 'Paused' : `${Math.round(progress * 100)}%`}
                    </span>
                  )}
                </div>

                {vitals && (
                  <div
                    data-testid="scene-transition-vitals"
                    className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono tabular-nums text-[#b8a78c]"
                  >
                    <span>LV {vitals.level}</span>
                    <span aria-hidden="true" className="opacity-45">
                      ·
                    </span>
                    <span className={isLowHp ? 'text-[#f07c74] font-semibold' : 'text-[#e0d2b8]'}>
                      HP {vitals.hp}/{vitals.maxHp}
                      {isLowHp ? ' (LOW)' : ''}
                    </span>
                    {vitals.maxMana > 0 && (
                      <>
                        <span aria-hidden="true" className="opacity-45">
                          ·
                        </span>
                        <span>
                          MP {vitals.mana}/{vitals.maxMana}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true" className="opacity-45">
                      ·
                    </span>
                    <span className="text-[#e5bf6e]">{vitals.gold}g</span>
                    {vitals.skillPoints > 0 && (
                      <>
                        <span aria-hidden="true" className="opacity-45">
                          ·
                        </span>
                        <span className="text-[#73d49f]">{vitals.skillPoints} SP</span>
                      </>
                    )}
                  </div>
                )}
              </motion.div>

              {/* Center narrative & planning showcase */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="my-auto flex flex-col gap-5 sm:gap-6"
              >
                {/* Header + optional pixel-art portrait cutout */}
                <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6">
                  {portraitUrl && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.4, delay: 0.12 }}
                      className="relative shrink-0 w-24 h-24 sm:w-28 sm:h-28 flex items-end justify-center self-start sm:self-end"
                    >
                      <div
                        className="absolute inset-x-2 bottom-0 h-6 rounded-full blur-md pointer-events-none"
                        style={{ backgroundColor: tone.glow }}
                      />
                      <CharacterCutoutImg
                        src={portraitUrl}
                        alt={transition.portraitAlt || transition.title}
                        className="relative z-10 max-h-full max-w-full object-contain"
                      />
                    </motion.div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h1
                      className="font-serif font-semibold text-2xl sm:text-4xl text-[#f7eedb] leading-[1.12] tracking-tight"
                      style={{ textWrap: 'balance' }}
                    >
                      {transition.title}
                    </h1>
                    {transition.subtitle && (
                      <p className="text-sm text-[#c7b79c] leading-snug">{transition.subtitle}</p>
                    )}
                  </div>
                </div>

                {/* Animated travel route line for TRAVEL and cross-region QUEST_CHAPTER transitions */}
                {transition.route && (
                  <div
                    data-testid="scene-transition-route"
                    className="py-1 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span
                        className={`flex items-center gap-1.5 truncate ${
                          transition.route.fromDestroyed ? 'text-[#e07a73]' : 'text-[#b8a78c]'
                        }`}
                      >
                        <MapPin size={12} className="shrink-0 opacity-75" />
                        <span className="truncate">{transition.route.fromName}</span>
                      </span>
                      <span
                        className={`flex items-center gap-1.5 font-medium truncate text-right ${
                          transition.route.toDestroyed ? 'text-[#ef736b]' : 'text-[#f4ead5]'
                        }`}
                      >
                        {transition.route.toDestroyed ? (
                          <Flame size={12} className="shrink-0 text-[#ef736b]" />
                        ) : (
                          <Compass size={12} className={`shrink-0 ${tone.accentText}`} />
                        )}
                        <span className="truncate">{transition.route.toName}</span>
                      </span>
                    </div>

                    <div className="relative h-2 flex items-center">
                      <div className="w-full h-px bg-[#f4ead5]/20" />
                      <div
                        className={`absolute left-0 top-1/2 -translate-y-1/2 h-[2px] w-full origin-left ${tone.barFill}`}
                        style={{
                          transform: `translateY(-50%) scaleX(${Math.max(0.04, progress)})`,
                        }}
                      />
                      <div
                        className={`absolute top-1/2 w-2.5 h-2.5 ${tone.barFill} shadow-md`}
                        style={{
                          left: `${Math.min(100, Math.max(0, progress * 100))}%`,
                          transform: 'translate(-50%, -50%) rotate(45deg)',
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Animated unfolding hairline divider */}
                <motion.div
                  initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0.4 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  className={`h-px w-full origin-center bg-gradient-to-r from-transparent ${tone.hairline} to-transparent`}
                />

                {/* Recap text ("What Happened") */}
                <p className="text-sm sm:text-[15px] leading-relaxed text-[#e9dcc4]">
                  {transition.recapText}
                </p>

                {/* Tactical briefing ("Plan Ahead") */}
                {transition.planningCues.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#9f8f76]">
                      Plan Ahead
                    </div>
                    <div className="divide-y divide-[#f4ead5]/10 border-t border-b border-[#f4ead5]/10">
                      {transition.planningCues.map((cue, idx) => (
                        <motion.div
                          key={`${cue.label}_${idx}`}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.28, delay: 0.16 + idx * 0.07 }}
                          className="py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4"
                        >
                          <span
                            className={`text-xs font-semibold shrink-0 sm:w-40 ${
                              CUE_LABEL_COLORS[cue.emphasis || 'normal']
                            }`}
                          >
                            {cue.label}
                          </span>
                          <span className="text-xs sm:text-[13px] text-[#d5c6ad] leading-snug flex-1">
                            {cue.detail}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Bottom progress bar & breathing-room actions */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.14 }}
                className="space-y-3.5 pb-1"
              >
                {/* Thin GPU-composited progress meter */}
                <div className="w-full h-[4px] rounded-full bg-[#f4ead5]/12 overflow-hidden">
                  <div
                    className={`h-full w-full origin-left rounded-full ${tone.barFill}`}
                    style={{
                      transform: `scaleX(${Math.max(0.02, progress)})`,
                    }}
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    {transition.autoAdvance ? (
                      <button
                        type="button"
                        data-testid="scene-transition-pause"
                        onClick={() => setIsPaused((prev) => !prev)}
                        className="min-h-[44px] px-5 py-2 rounded-full bg-[#1c1611]/90 hover:bg-[#282018] border border-[#f4ead5]/20 text-[#e6d9c2] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                      >
                        {isPaused ? <Play size={14} /> : <Pause size={14} />}
                        <span>{isPaused ? 'Resume' : 'Hold to Plan'}</span>
                      </button>
                    ) : (
                      <span className="text-xs text-[#a8987e]">
                        Take a moment to review the consequences before moving on.
                      </span>
                    )}

                    {transition.autoAdvance && isPaused && (
                      <span className="text-xs text-[#c7b79c] truncate">
                        Paused while you plan
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid="scene-transition-continue"
                    onClick={onContinue}
                    className={`min-h-[44px] w-full sm:w-auto px-6 py-2.5 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer ${tone.primaryBg} ${tone.primaryHover} ${tone.primaryText}`}
                  >
                    <span>{transition.continueLabel}</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
