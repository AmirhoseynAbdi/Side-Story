import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Volume2,
  VolumeX,
  Music,
  Sparkles,
  Trees,
  Smartphone,
  ShieldAlert,
  Play,
  Dices,
  Type,
  LogOut,
  X,
  Image as ImageIcon,
  Upload,
  Palette,
  Check,
} from 'lucide-react';
import { audioService } from '../services/audioService';
import {
  AmbientGameState,
  ambientAudioManager,
  getSoundscapeForState,
} from '../services/AmbientAudioManager';
import {
  MUSIC_THEMES,
  MusicThemeId,
  musicEngine,
} from '../services/musicEngine';
import {
  RETRO_MENU_TRACKS,
  retroMenuMusicEngine,
} from '../services/retroMenuMusicEngine';
import { hapticService } from '../services/hapticService';
import { FONT_PRESETS, resolveFontPreset } from '../services/fontService';
import { SCREEN_BACKDROP_PRESETS, resolveScreenBackdrop } from '../services/cardVisualService';
import { COLOR_THEMES, resolveColorTheme } from '../services/themeService';
import {
  AmbientCadence,
  ColorThemeId,
  EnvironmentThemeId,
  FontPresetId,
  GameSettings,
  ScreenBackdropId,
} from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onExitToMenu: () => void;
  activeProfileLabel?: string;
  activeAmbientLabel?: string;
  activeAmbientTheme?: EnvironmentThemeId;
  activeAmbientState?: AmbientGameState;
  activeAmbientLoopLabel?: string;
  activeMusicTheme?: MusicThemeId;
  activeMusicLabel?: string;
  isMenuMusicActive?: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onExitToMenu,
  activeProfileLabel,
  activeAmbientLabel,
  activeAmbientTheme = 'forest' as EnvironmentThemeId,
  activeAmbientState,
  activeAmbientLoopLabel,
  activeMusicTheme = 'explore_wilds' as MusicThemeId,
  activeMusicLabel,
  isMenuMusicActive = false,
}) => {
  const prefersReducedMotion = useReducedMotion();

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

  const masterVolume = settings.masterVolume ?? 85;
  const musicVolume = settings.musicVolume ?? 72;
  const sfxVolume = settings.sfxVolume ?? 80;
  const ambientVolume = settings.ambientVolume ?? 70;
  const isMusicMuted = Boolean(settings.isMusicMuted);
  const isSfxMuted = Boolean(settings.isSfxMuted);
  const isAmbientMuted = Boolean(settings.isAmbientMuted);
  const ambientEnvironmentsEnabled = settings.ambientEnvironmentsEnabled ?? true;
  const ambientCadence = settings.ambientCadence ?? 'auto';
  const combatDucking = settings.combatDucking ?? true;
  const diceSpeed = settings.diceSpeed ?? 'normal';
  const resolvedAmbientState: AmbientGameState = activeAmbientState || activeAmbientTheme || 'forest';
  const resolvedLoop = getSoundscapeForState(resolvedAmbientState);
  const displayedLoopLabel = activeAmbientLoopLabel || resolvedLoop.label;
  const activeTrackMeta = MUSIC_THEMES[activeMusicTheme] || MUSIC_THEMES.explore_wilds;
  const displayedMusicTrack = isMenuMusicActive
    ? RETRO_MENU_TRACKS.sneaky_tavern.label
    : `${activeMusicLabel || activeTrackMeta.title} (${activeTrackMeta.shortLabel})`;

  const applyAndPersist = (patch: Partial<GameSettings>) => {
    const merged = { ...settings, ...patch };
    const nextEnvironmentsEnabled = merged.ambientEnvironmentsEnabled ?? true;
    void audioService.unlockAudio();
    audioService.applySoundSettings({
      ...merged,
      isAmbientMuted: Boolean(merged.isAmbientMuted) || !nextEnvironmentsEnabled,
    });
    ambientAudioManager.syncAudioSettings({
      ambientEnvironmentsEnabled: nextEnvironmentsEnabled,
      isMuted: merged.isMuted,
      isAmbientMuted: merged.isAmbientMuted,
      masterVolume: merged.masterVolume,
      ambientVolume: merged.ambientVolume,
      combatDucking: merged.combatDucking,
    });
    musicEngine.syncSettings({
      isMuted: merged.isMuted,
      isMusicMuted: merged.isMusicMuted,
      masterVolume: merged.masterVolume,
      musicVolume: merged.musicVolume ?? 72,
    });
    retroMenuMusicEngine.syncSettings({
      ambientEnvironmentsEnabled: nextEnvironmentsEnabled,
      isMuted: merged.isMuted,
      isMusicMuted: merged.isMusicMuted,
      isAmbientMuted: merged.isAmbientMuted,
      masterVolume: merged.masterVolume,
      musicVolume: merged.musicVolume ?? 72,
      ambientVolume: merged.ambientVolume,
    });
    onUpdateSettings(patch);
  };

  const handleToggleMasterMute = () => {
    const nextMuted = !settings.isMuted;
    applyAndPersist({ isMuted: nextMuted });
    if (!nextMuted) {
      retroMenuMusicEngine.unlockFromUserGesture();
      audioService.playUiSound('click');
    }
  };

  const handleMasterVolumeChange = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    applyAndPersist({
      masterVolume: clamped,
      isMuted: clamped === 0,
    });
    if (clamped > 0) {
      retroMenuMusicEngine.unlockFromUserGesture();
    }
  };

  const handleToggleMusicMute = () => {
    const nextMuted = !isMusicMuted;
    applyAndPersist({ isMusicMuted: nextMuted });
    if (!nextMuted && !settings.isMuted) {
      retroMenuMusicEngine.unlockFromUserGesture();
    }
    audioService.playUiSound('click');
  };

  const handleMusicVolumeChange = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    applyAndPersist({
      musicVolume: clamped,
      isMusicMuted: clamped === 0,
    });
    if (clamped > 0 && !settings.isMuted) {
      retroMenuMusicEngine.unlockFromUserGesture();
    }
  };

  const handlePreviewMusic = () => {
    if (settings.isMuted || isMusicMuted) {
      applyAndPersist({ isMuted: false, isMusicMuted: false });
    } else {
      void audioService.unlockAudio();
    }
    const targetTheme: MusicThemeId = isMenuMusicActive ? 'menu_chronicles' : activeMusicTheme;
    musicEngine.previewTheme(targetTheme);
  };

  const handleToggleSfxMute = () => {
    const nextMuted = !isSfxMuted;
    applyAndPersist({ isSfxMuted: nextMuted });
    if (!nextMuted && !settings.isMuted) {
      audioService.playUiSound('click');
    }
  };

  const handleSfxVolumeChange = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    applyAndPersist({
      sfxVolume: clamped,
      isSfxMuted: clamped === 0,
    });
  };

  const handleToggleAmbientMute = () => {
    const nextMuted = !isAmbientMuted;
    applyAndPersist({ isAmbientMuted: nextMuted });
    audioService.playUiSound('click');
  };

  const handleToggleAmbientEnvironments = () => {
    const nextEnabled = !ambientEnvironmentsEnabled;
    applyAndPersist({ ambientEnvironmentsEnabled: nextEnabled });
    audioService.playUiSound('click');
  };

  const handleAmbientVolumeChange = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    applyAndPersist({
      ambientVolume: clamped,
      isAmbientMuted: clamped === 0,
    });
  };

  const handleAmbientCadenceChange = (cadence: 'auto' | AmbientCadence) => {
    applyAndPersist({ ambientCadence: cadence });
    audioService.playUiSound('click');
  };

  const handleToggleCombatDucking = () => {
    applyAndPersist({ combatDucking: !combatDucking });
    audioService.playUiSound('click');
  };

  const handleTestSfx = () => {
    if (settings.isMuted || isSfxMuted) {
      applyAndPersist({ isMuted: false, isSfxMuted: false });
    } else {
      void audioService.unlockAudio();
    }
    audioService.playUiSound('quest_complete');
  };

  const handleTestAmbient = () => {
    if (settings.isMuted || isAmbientMuted || !ambientEnvironmentsEnabled) {
      applyAndPersist({
        isMuted: false,
        isAmbientMuted: false,
        ambientEnvironmentsEnabled: true,
      });
    } else {
      void audioService.unlockAudio();
    }
    audioService.previewAmbientCue('auto', activeAmbientTheme, (ambientVolume || 70) / 100);
  };

  const handleToggleVibration = () => {
    const newState = !settings.isVibrationEnabled;
    onUpdateSettings({ isVibrationEnabled: newState });
    hapticService.setEnabled(newState);
    if (newState) hapticService.impactMedium();
    audioService.playUiSound('click');
  };

  const handleControlChange = (mode: 'swipe' | 'button' | 'hunter') => {
    onUpdateSettings({ controlMode: mode });
    audioService.playUiSound('click');
    hapticService.impactLight();
  };

  const handleEventModeChange = (mode: 'manual' | 'auto') => {
    onUpdateSettings({ eventMode: mode });
    audioService.playUiSound('click');
  };

  const handleDiceSpeedChange = (speed: 'normal' | 'quick') => {
    onUpdateSettings({ diceSpeed: speed });
    audioService.playUiSound('click');
  };

  const handleFontSizeChange = (size: 'normal' | 'large' | 'huge') => {
    onUpdateSettings({ fontSize: size });
    audioService.playUiSound('click');
  };

  const handleFontFamilyChange = (fontFamily: FontPresetId) => {
    onUpdateSettings({ fontFamily });
    audioService.playUiSound('click');
  };

  const handleColorThemeChange = (colorTheme: ColorThemeId) => {
    onUpdateSettings({
      colorTheme,
      screenBackdrop: settings.screenBackdrop === 'custom' ? 'custom' : 'theme_match',
    });
    audioService.playUiSound('click');
  };

  const handleScreenBackdropChange = (screenBackdrop: ScreenBackdropId) => {
    onUpdateSettings({ screenBackdrop });
    audioService.playUiSound('click');
  };

  const handleCustomBackdropUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSettings({
          screenBackdrop: 'custom',
          customScreenBackdropUrl: reader.result,
        });
        audioService.playUiSound('success');
      }
    };
    reader.readAsDataURL(file);
  };

  const activeColorTheme = resolveColorTheme(settings.colorTheme);
  const activeFontPreset = resolveFontPreset(settings.fontFamily);
  const activeScreenBackdrop = resolveScreenBackdrop(
    settings.screenBackdrop,
    settings.customScreenBackdropUrl,
    settings.colorTheme
  );

  const handleExitToMenu = () => {
    audioService.playUiSound('click');
    onClose();
    onExitToMenu();
  };

  return (
    <motion.div
      data-testid="settings-modal"
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[115] flex items-center justify-center p-3 sm:p-4 bg-[#090705]/90 select-none"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.975, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md rpg-modal-frame flex flex-col overflow-hidden max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex justify-between items-center px-5 py-3.5 rpg-modal-header">
          <div>
            <h2 className="text-lg font-serif text-[#f4ead5] font-semibold tracking-tight">
              Sound &amp; Game Settings
            </h2>
            <p className="text-[11px] text-[#b6a68d]">
              Configure color palette, soundtrack, foley SFX, and controls
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              audioService.playUiSound('click');
              onClose();
            }}
            aria-label="Close Settings"
            className="text-[#b6a68d] hover:text-[#f4ead5] p-1.5 rpg-btn-iron transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto no-scrollbar bg-[#120f0c]">
          {/* COLOR THEME GALLERY */}
          <div className="space-y-3 rounded-2xl bg-[#1b1612] border border-[#e8ce9e]/14 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold text-[#dfb563] uppercase tracking-widest flex items-center gap-1.5">
                <Palette size={13} />
                <span>Color Theme</span>
              </h3>
              <span
                data-testid="active-color-theme-label"
                className="font-mono text-[10px] text-[#b6a68d]"
              >
                {activeColorTheme.name}
              </span>
            </div>
            <p className="text-[11px] text-[#b6a68d] leading-snug">
              Game-inspired palettes, gradient studies, and Matte Slate.
            </p>
            <div className="space-y-3" data-testid="settings-color-theme-grid">
              {[
                {
                  key: 'game',
                  title: 'Game Palettes',
                  items: COLOR_THEMES.filter((t) => t.category === 'game'),
                },
                {
                  key: 'classic_study',
                  title: 'Classic & Studies',
                  items: COLOR_THEMES.filter((t) => t.category !== 'game'),
                },
              ].map((group) => (
                <div key={group.key} className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#9d8e77]">
                      {group.title}
                    </span>
                    <span className="font-mono text-[10px] text-[#7a6b58]">
                      {group.items.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {group.items.map((theme) => {
                      const isSelected = activeColorTheme.id === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          data-testid={`color-theme-${theme.id}`}
                          aria-pressed={isSelected}
                          title={theme.subtitle}
                          onClick={() => handleColorThemeChange(theme.id)}
                          className={`group overflow-hidden rounded-2xl border text-left transition-colors cursor-pointer flex flex-col ${
                            isSelected
                              ? 'bg-[#241d17] border-[#dfb563] text-[#f4ead5]'
                              : 'bg-[#120f0c] border-[#e8ce9e]/12 text-[#d6c7ae] hover:border-[#e8ce9e]/30 hover:text-[#f4ead5]'
                          }`}
                        >
                          <div
                            className="h-3.5 w-full shrink-0 border-b border-black/35"
                            style={{ background: theme.previewGradientCss }}
                          />
                          <div className="p-2.5 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-semibold leading-tight truncate">
                                {theme.name}
                              </span>
                              {isSelected ? (
                                <Check size={12} className="text-[#dfb563] shrink-0" />
                              ) : (
                                <span className="font-mono text-[10px] text-[#877762] shrink-0">
                                  {theme.badge || theme.studyIndex || '00'}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1">
                                {theme.stops.map((stop, idx) => (
                                  <span
                                    key={`${theme.id}-stop-${idx}`}
                                    className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
                                    style={{ backgroundColor: stop.hex }}
                                    title={stop.hex}
                                  />
                                ))}
                              </div>
                              <span className="font-mono text-[9px] uppercase tracking-wider text-[#877762]">
                                {theme.mode === 'light' ? 'Light' : 'Dark'}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SOUND MIXER SECTION */}
          <div className="space-y-3 rounded-2xl bg-[#1b1612] border border-[#e8ce9e]/14 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold text-[#dfb563] uppercase tracking-widest flex items-center gap-1.5">
                <Volume2 size={13} />
                <span>Audio Mixer</span>
              </h3>
              <button
                type="button"
                data-testid="toggle-master-mute-btn"
                onClick={handleToggleMasterMute}
                className={`px-3 py-1 rounded-full border text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  settings.isMuted
                    ? 'bg-rose-950/40 border-rose-500/45 text-rose-300'
                    : 'bg-[#241d17] border-[#dfb563]/45 text-[#f4ead5]'
                }`}
              >
                {settings.isMuted ? <VolumeX size={13} /> : <Volume2 size={13} className="text-[#dfb563]" />}
                <span>{settings.isMuted ? 'Master Muted' : 'Master On'}</span>
              </button>
            </div>

            {/* Master Volume Slider */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#f4ead5] font-medium">Master Volume</span>
                <span className="font-mono text-[11px] text-[#dfb563] tabular-nums">
                  {settings.isMuted ? '0%' : `${masterVolume}%`}
                </span>
              </div>
              <input
                type="range"
                aria-label="Master Volume"
                data-testid="slider-master-volume"
                min={0}
                max={100}
                step={5}
                value={settings.isMuted ? 0 : masterVolume}
                onChange={(e) => handleMasterVolumeChange(Number(e.target.value))}
                className="w-full h-1.5 appearance-none bg-[#2a221b] accent-[#dfb563] cursor-pointer"
              />
            </div>

            {/* Adaptive Music Soundtrack Channel */}
            <div className="space-y-1.5 pt-2.5 border-t border-[#e8ce9e]/10">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="toggle-music-mute-btn"
                    onClick={handleToggleMusicMute}
                    className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono uppercase transition-colors cursor-pointer ${
                      isMusicMuted || settings.isMuted
                        ? 'bg-rose-950/35 border-rose-500/35 text-rose-300'
                        : 'bg-[#241d17] border-[#e8ce9e]/15 text-emerald-300'
                    }`}
                  >
                    {isMusicMuted || settings.isMuted ? 'Off' : 'On'}
                  </button>
                  <span className="text-xs text-[#f4ead5] font-medium flex items-center gap-1">
                    <Music size={12} className="text-[#dfb563]" />
                    Music Soundtrack
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#b6a68d] tabular-nums">
                    {isMusicMuted || settings.isMuted ? '0%' : `${musicVolume}%`}
                  </span>
                  <button
                    type="button"
                    data-testid="test-music-btn"
                    onClick={handlePreviewMusic}
                    className="px-2.5 py-0.5 rounded-full bg-[#241d17] hover:bg-[#2e251d] border border-[#e8ce9e]/15 text-[10px] font-medium text-[#dfb563] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Play size={9} />
                    Preview
                  </button>
                </div>
              </div>
              <input
                type="range"
                aria-label="Music Soundtrack Volume"
                data-testid="slider-music-volume"
                min={0}
                max={100}
                step={5}
                value={isMusicMuted || settings.isMuted ? 0 : musicVolume}
                onChange={(e) => handleMusicVolumeChange(Number(e.target.value))}
                className="w-full h-1.5 rounded-full appearance-none bg-[#2a221b] accent-[#dfb563] cursor-pointer"
              />
              <div
                data-testid="active-music-track-label"
                className="text-[10px] font-mono text-[#b6a68d] truncate"
              >
                Now Scoring · <span className="text-[#f4ead5]">{displayedMusicTrack}</span>
              </div>
            </div>

            {/* Sound Effects (SFX & Foley) Channel */}
            <div className="space-y-1.5 pt-2.5 border-t border-[#e8ce9e]/10">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="toggle-sfx-mute-btn"
                    onClick={handleToggleSfxMute}
                    className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono uppercase transition-colors cursor-pointer ${
                      isSfxMuted || settings.isMuted
                        ? 'bg-rose-950/35 border-rose-500/35 text-rose-300'
                        : 'bg-[#241d17] border-[#e8ce9e]/15 text-emerald-300'
                    }`}
                  >
                    {isSfxMuted || settings.isMuted ? 'Off' : 'On'}
                  </button>
                  <span className="text-xs text-[#f4ead5] font-medium flex items-center gap-1">
                    <Sparkles size={12} className="text-[#dfb563]" />
                    SFX, Foley &amp; Stingers
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#b6a68d] tabular-nums">
                    {isSfxMuted || settings.isMuted ? '0%' : `${sfxVolume}%`}
                  </span>
                  <button
                    type="button"
                    data-testid="test-sfx-btn"
                    onClick={handleTestSfx}
                    className="px-2.5 py-0.5 rounded-full bg-[#241d17] hover:bg-[#2e251d] border border-[#e8ce9e]/15 text-[10px] font-medium text-[#dfb563] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Play size={9} />
                    Test
                  </button>
                </div>
              </div>
              <input
                type="range"
                aria-label="SFX Volume"
                data-testid="slider-sfx-volume"
                min={0}
                max={100}
                step={5}
                value={isSfxMuted || settings.isMuted ? 0 : sfxVolume}
                onChange={(e) => handleSfxVolumeChange(Number(e.target.value))}
                className="w-full h-1.5 rounded-full appearance-none bg-[#2a221b] accent-[#dfb563] cursor-pointer"
              />
            </div>

            {/* Audio Environments Loop Toggle */}
            <div className="pt-2.5 border-t border-[#e8ce9e]/10">
              <button
                type="button"
                role="switch"
                aria-checked={ambientEnvironmentsEnabled}
                aria-label="Toggle Audio Environments"
                data-testid="toggle-ambient-environments-btn"
                onClick={handleToggleAmbientEnvironments}
                className={`w-full px-3.5 py-2.5 rounded-2xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                  ambientEnvironmentsEnabled
                    ? 'bg-[#241d17] border-[#dfb563]/45 text-[#f4ead5]'
                    : 'bg-[#120f0c] border-[#e8ce9e]/12 text-[#b6a68d]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium flex items-center gap-1.5 text-[#f4ead5]">
                    <Trees
                      size={13}
                      className={ambientEnvironmentsEnabled ? 'text-[#dfb563]' : 'text-[#877762]'}
                    />
                    <span>Environment Ambience</span>
                  </div>
                  <div
                    data-testid="active-ambient-loop-label"
                    className="text-[10px] font-mono text-[#b6a68d] truncate mt-0.5"
                  >
                    {ambientEnvironmentsEnabled
                      ? isMenuMusicActive
                        ? `Menu · ${RETRO_MENU_TRACKS.sneaky_tavern.label}`
                        : `${resolvedLoop.shortLabel} · ${displayedLoopLabel}`
                      : 'Environment ambience disabled'}
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full border text-[10px] font-mono uppercase shrink-0 ${
                    ambientEnvironmentsEnabled
                      ? 'bg-[#dfb563]/15 border-[#dfb563]/50 text-[#dfb563] font-semibold'
                      : 'bg-rose-950/35 border-rose-500/35 text-rose-300'
                  }`}
                >
                  {ambientEnvironmentsEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </button>
            </div>

            {/* Ambient Soundscape Channel */}
            <div className={`space-y-1.5 pt-2 border-t border-[#e8ce9e]/10 ${!ambientEnvironmentsEnabled ? 'opacity-55' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="toggle-ambient-mute-btn"
                    onClick={handleToggleAmbientMute}
                    className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono uppercase transition-colors cursor-pointer ${
                      !ambientEnvironmentsEnabled || isAmbientMuted || settings.isMuted
                        ? 'bg-rose-950/35 border-rose-500/35 text-rose-300'
                        : 'bg-[#241d17] border-[#e8ce9e]/15 text-emerald-300'
                    }`}
                  >
                    {!ambientEnvironmentsEnabled || isAmbientMuted || settings.isMuted ? 'Off' : 'On'}
                  </button>
                  <span className="text-xs text-[#f4ead5] font-medium flex items-center gap-1">
                    <Trees size={12} className="text-[#dfb563]" />
                    Ambience Volume
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#b6a68d] tabular-nums">
                    {!ambientEnvironmentsEnabled || isAmbientMuted || settings.isMuted ? '0%' : `${ambientVolume}%`}
                  </span>
                  <button
                    type="button"
                    data-testid="test-ambient-btn"
                    onClick={handleTestAmbient}
                    className="px-2.5 py-0.5 rounded-full bg-[#241d17] hover:bg-[#2e251d] border border-[#e8ce9e]/15 text-[10px] font-medium text-[#dfb563] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Play size={9} />
                    Test
                  </button>
                </div>
              </div>
              <input
                type="range"
                aria-label="Ambient Soundscape Volume"
                data-testid="slider-ambient-volume"
                min={0}
                max={100}
                step={5}
                value={!ambientEnvironmentsEnabled || isAmbientMuted || settings.isMuted ? 0 : ambientVolume}
                onChange={(e) => handleAmbientVolumeChange(Number(e.target.value))}
                className="w-full h-1.5 rounded-full appearance-none bg-[#2a221b] accent-[#dfb563] cursor-pointer"
              />
              {activeAmbientLabel && (
                <div className="text-[10px] font-mono text-[#b6a68d]">
                  Active Realm Cue · <span className="text-[#f4ead5]">{activeAmbientLabel}</span>
                </div>
              )}
            </div>

            {/* Ambient Frequency / Cadence */}
            <div className="space-y-1.5 pt-2 border-t border-[#e8ce9e]/10">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#d6c7ae] font-medium">Ambient Cue Frequency</span>
                <span className="font-mono text-[10px] text-[#b6a68d] capitalize">
                  {ambientCadence}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['auto', 'sparse', 'natural', 'lively'] as const).map((cadence) => (
                  <button
                    key={cadence}
                    type="button"
                    onClick={() => handleAmbientCadenceChange(cadence)}
                    className={`py-1.5 rounded-full border text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                      ambientCadence === cadence
                        ? 'bg-[#dfb563] text-[#120f0c] border-[#dfb563] font-semibold'
                        : 'bg-[#241d17] text-[#b6a68d] border-[#e8ce9e]/12 hover:text-[#f4ead5]'
                    }`}
                  >
                    {cadence}
                  </button>
                ))}
              </div>
            </div>

            {/* Combat Ducking & Haptics */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#e8ce9e]/10">
              <button
                type="button"
                onClick={handleToggleCombatDucking}
                className={`px-3 py-2 rounded-full border text-left transition-colors cursor-pointer flex items-center justify-between ${
                  combatDucking
                    ? 'bg-[#241d17] border-[#e8ce9e]/18 text-[#f4ead5]'
                    : 'bg-[#120f0c] border-[#e8ce9e]/10 text-[#b6a68d]'
                }`}
              >
                <span className="text-[11px] font-medium flex items-center gap-1.5">
                  <ShieldAlert size={13} className={combatDucking ? 'text-[#dfb563]' : 'text-[#877762]'} />
                  <span>Combat Ducking</span>
                </span>
                <span className="font-mono text-[10px] text-[#dfb563]">
                  {combatDucking ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleVibration}
                className={`px-3 py-2 rounded-full border text-left transition-colors cursor-pointer flex items-center justify-between ${
                  settings.isVibrationEnabled
                    ? 'bg-[#241d17] border-[#e8ce9e]/18 text-[#f4ead5]'
                    : 'bg-[#120f0c] border-[#e8ce9e]/10 text-[#b6a68d]'
                }`}
              >
                <span className="text-[11px] font-medium flex items-center gap-1.5">
                  <Smartphone
                    size={13}
                    className={settings.isVibrationEnabled ? 'text-[#dfb563]' : 'text-[#877762]'}
                  />
                  <span>Haptics</span>
                </span>
                <span className="font-mono text-[10px] text-[#dfb563]">
                  {settings.isVibrationEnabled ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          {/* Gameplay Pacing Settings */}
          <div className="space-y-3">
            <div className="space-y-2">
              <h3 className="text-[10px] font-semibold text-[#b6a68d] uppercase tracking-widest">
                Gameplay Pacing
              </h3>
              <div className="flex gap-1 rounded-full bg-[#1b1612] p-1 border border-[#e8ce9e]/12">
                <button
                  type="button"
                  onClick={() => handleEventModeChange('manual')}
                  className={`flex-1 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    settings.eventMode === 'manual'
                      ? 'bg-[#241d17] text-[#f4ead5] border border-[#e8ce9e]/18'
                      : 'text-[#877762] hover:text-[#d6c7ae]'
                  }`}
                >
                  Manual
                </button>
                <button
                  type="button"
                  onClick={() => handleEventModeChange('auto')}
                  className={`flex-1 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    settings.eventMode === 'auto'
                      ? 'bg-[#241d17] text-[#dfb563] border border-[#dfb563]/45'
                      : 'text-[#877762] hover:text-[#d6c7ae]'
                  }`}
                >
                  Auto Narrative
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#b6a68d] uppercase tracking-widest">
                <span className="flex items-center gap-1.5">
                  <Dices size={11} className="text-[#dfb563]" />
                  Dice Roll Speed
                </span>
                <span className="font-mono text-[#b6a68d]">
                  {diceSpeed === 'quick' ? '0.45s' : '1.05s'}
                </span>
              </div>
              <div className="flex gap-1 rounded-full bg-[#1b1612] p-1 border border-[#e8ce9e]/12">
                <button
                  type="button"
                  data-testid="dice-speed-normal"
                  onClick={() => handleDiceSpeedChange('normal')}
                  className={`flex-1 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    diceSpeed === 'normal'
                      ? 'bg-[#241d17] text-[#f4ead5] border border-[#e8ce9e]/18'
                      : 'text-[#877762] hover:text-[#d6c7ae]'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  data-testid="dice-speed-quick"
                  onClick={() => handleDiceSpeedChange('quick')}
                  className={`flex-1 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    diceSpeed === 'quick'
                      ? 'bg-[#241d17] text-[#dfb563] border border-[#dfb563]/45'
                      : 'text-[#877762] hover:text-[#d6c7ae]'
                  }`}
                >
                  Quick
                </button>
              </div>
            </div>
          </div>

          {/* Font Family & Size Settings */}
          <div className="space-y-3 rounded-2xl bg-[#1b1612] border border-[#e8ce9e]/14 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold text-[#dfb563] uppercase tracking-widest flex items-center gap-1.5">
                <Type size={13} />
                <span>Typography</span>
              </h3>
              <span className="font-mono text-[10px] text-[#b6a68d]">
                {activeFontPreset.name}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold text-[#b6a68d] uppercase tracking-widest">
                Font Style
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {FONT_PRESETS.map((preset) => {
                  const isSelected = activeFontPreset.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`font-preset-${preset.id}`}
                      onClick={() => handleFontFamilyChange(preset.id)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#241d17] border-[#dfb563] text-[#f4ead5]'
                          : 'bg-[#120f0c] border-[#e8ce9e]/12 text-[#d6c7ae] hover:border-[#e8ce9e]/25 hover:text-[#f4ead5]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className="text-xs font-semibold leading-tight truncate"
                          style={{ fontFamily: preset.serifStack }}
                        >
                          {preset.name}
                        </div>
                        <div
                          className="text-[11px] text-[#b6a68d] truncate mt-0.5"
                          style={{ fontFamily: preset.sansStack }}
                        >
                          {preset.description}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-mono uppercase shrink-0 ${
                          isSelected ? 'text-[#dfb563] font-bold' : 'text-[#877762]'
                        }`}
                      >
                        {isSelected ? 'Active' : 'Select'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-[#e8ce9e]/10">
              <div className="text-[10px] font-semibold text-[#b6a68d] uppercase tracking-widest">
                Font Size
              </div>
              <div className="flex gap-1.5">
                {(['normal', 'large', 'huge'] as const).map((size) => (
                  <button
                    key={size}
                    type="button"
                    data-testid={`font-size-${size}`}
                    onClick={() => handleFontSizeChange(size)}
                    className={`flex-1 py-2 rounded-full border text-xs font-medium capitalize transition-colors cursor-pointer ${
                      settings.fontSize === size
                        ? 'bg-[#dfb563] text-[#120f0c] border-[#dfb563] font-semibold'
                        : 'bg-[#120f0c] text-[#b6a68d] border-[#e8ce9e]/12 hover:text-[#f4ead5]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Independent Whole-Screen Backdrop Settings */}
          <div className="space-y-3 rounded-2xl bg-[#1b1612] border border-[#e8ce9e]/14 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold text-[#dfb563] uppercase tracking-widest flex items-center gap-1.5">
                <ImageIcon size={13} />
                <span>Screen Backdrop</span>
              </h3>
              <span className="font-mono text-[10px] text-[#b6a68d]">
                {activeScreenBackdrop.name}
              </span>
            </div>
            <p className="text-[11px] text-[#b6a68d] leading-snug">
              Independent background behind the encounter card (separate from each card&apos;s location scene).
            </p>

            <div className="grid grid-cols-2 gap-1.5">
              {SCREEN_BACKDROP_PRESETS.map((preset) => {
                const isSelected = activeScreenBackdrop.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`screen-backdrop-${preset.id}`}
                    onClick={() => handleScreenBackdropChange(preset.id)}
                    className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? 'bg-[#241d17] border-[#dfb563] text-[#f4ead5]'
                        : 'bg-[#120f0c] border-[#e8ce9e]/12 text-[#d6c7ae] hover:border-[#e8ce9e]/25'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-[#e8ce9e]/25 shrink-0"
                      style={{
                        background:
                          preset.id === 'theme_match'
                            ? activeColorTheme.previewGradientCss
                            : preset.swatchCss,
                      }}
                    />
                    <span className="text-[11px] font-medium truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#e8ce9e]/10 space-y-1.5">
              <div className="text-[10px] font-semibold text-[#b6a68d] uppercase tracking-widest">
                Custom Screen Image (Optional)
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  data-testid="custom-screen-backdrop-url"
                  value={settings.customScreenBackdropUrl || ''}
                  onChange={(e) => {
                    const url = e.target.value;
                    onUpdateSettings({
                      customScreenBackdropUrl: url,
                      screenBackdrop: url.trim() ? 'custom' : 'obsidian_sanctuary',
                    });
                  }}
                  placeholder="Paste image URL or upload..."
                  className="flex-1 min-w-0 rounded-full bg-[#120f0c] border border-[#e8ce9e]/15 px-3.5 py-1.5 text-xs text-[#f4ead5] placeholder:text-[#7a6b57] focus:border-[#dfb563] outline-none"
                />
                <label className="px-3.5 py-1.5 rounded-full bg-[#241d17] hover:bg-[#2e251d] border border-[#e8ce9e]/15 text-xs text-[#dfb563] font-medium flex items-center gap-1 cursor-pointer shrink-0">
                  <Upload size={12} />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCustomBackdropUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Control Settings */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-semibold text-[#b6a68d] uppercase tracking-widest">
              Interaction Mode
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleControlChange('swipe')}
                className={`p-2.5 rounded-full border text-xs font-medium flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  settings.controlMode === 'swipe'
                    ? 'bg-[#dfb563] text-[#120f0c] border-[#dfb563] font-semibold'
                    : 'bg-[#1b1612] text-[#b6a68d] border-[#e8ce9e]/12 hover:text-[#f4ead5]'
                }`}
              >
                <span>Swipe</span>
              </button>
              <button
                type="button"
                onClick={() => handleControlChange('button')}
                className={`p-2.5 rounded-full border text-xs font-medium flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  settings.controlMode === 'button'
                    ? 'bg-[#dfb563] text-[#120f0c] border-[#dfb563] font-semibold'
                    : 'bg-[#1b1612] text-[#b6a68d] border-[#e8ce9e]/12 hover:text-[#f4ead5]'
                }`}
              >
                <span>Buttons</span>
              </button>
              <button
                type="button"
                onClick={() => handleControlChange('hunter')}
                className={`p-2.5 rounded-full border text-xs font-medium flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  settings.controlMode === 'hunter'
                    ? 'bg-[#dfb563] text-[#120f0c] border-[#dfb563] font-semibold'
                    : 'bg-[#1b1612] text-[#b6a68d] border-[#e8ce9e]/12 hover:text-[#f4ead5]'
                }`}
              >
                <span>Hunter</span>
              </button>
            </div>
            <p className="text-[11px] text-[#877762] text-center pt-0.5">
              {settings.controlMode === 'swipe' && 'Swipe cards left, right, up, or down.'}
              {settings.controlMode === 'button' && 'Use standard action buttons.'}
              {settings.controlMode === 'hunter' && 'Use WASD keys or on-screen D-Pad.'}
            </p>
          </div>

          {/* Session Navigation */}
          <div className="pt-3 border-t border-[#e8ce9e]/12 space-y-2">
            {activeProfileLabel && (
              <div className="text-[11px] text-[#b6a68d] text-center">
                Active Slot · <span className="text-[#f4ead5] font-medium">{activeProfileLabel}</span>{' '}
                <span className="text-[#877762]">(Progress Saved)</span>
              </div>
            )}
            <button
              type="button"
              data-testid="exit-to-menu-btn"
              onClick={handleExitToMenu}
              className="w-full rounded-full bg-[#241d17] hover:bg-[#2e251d] text-[#f4ead5] border border-[#e8ce9e]/18 hover:border-[#dfb563]/55 py-2.5 font-semibold uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut size={14} className="text-[#dfb563]" />
              <span>Exit to Menu</span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
