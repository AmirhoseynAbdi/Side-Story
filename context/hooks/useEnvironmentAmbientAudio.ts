import { useEffect, useMemo } from 'react';
import {
  EnvironmentTheme,
  EnvironmentThemeId,
  WorldNode,
} from '../../types';
import { audioService } from '../../services/audioService';
import {
  AmbientCuePresetId,
  ResolvedAmbientPlayback,
  resolveLocationAmbientPlayback,
} from '../../services/ambientAudioConfig';
import {
  AmbientGameState,
  AmbientSoundscapeLoopConfig,
  ambientAudioManager,
  getSoundscapeForState,
  resolveAmbientGameState,
} from '../../services/AmbientAudioManager';
import {
  MUSIC_THEMES,
  MusicThemeId,
  musicEngine,
  resolveMusicTheme,
} from '../../services/musicEngine';

interface UseEnvironmentAmbientAudioParams {
  currentLocation?: WorldNode | null;
  environmentThemes: Record<EnvironmentThemeId, EnvironmentTheme>;
  isMuted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  ambientVolume?: number;
  isMusicMuted?: boolean;
  isSfxMuted?: boolean;
  isAmbientMuted?: boolean;
  ambientEnvironmentsEnabled?: boolean;
  ambientCadence?: 'auto' | 'sparse' | 'natural' | 'lively';
  combatDucking?: boolean;
  isCombatOpen?: boolean;
}

export interface EnvironmentAmbientAudioResult {
  activeAmbientTheme: EnvironmentThemeId;
  activeAmbientCue: AmbientCuePresetId;
  activeAmbientProfile: ResolvedAmbientPlayback;
  activeAmbientState: AmbientGameState;
  activeAmbientLoop: AmbientSoundscapeLoopConfig;
  activeMusicTheme: MusicThemeId;
  activeMusicLabel: string;
}

/**
 * Resolves the active location's Environment Theme + optional per-location ambientConfig
 * and synchronizes episodic natural cues, AmbientAudioManager loops, and AdaptiveMusicEngine themes.
 */
export const useEnvironmentAmbientAudio = ({
  currentLocation,
  environmentThemes,
  isMuted,
  masterVolume = 85,
  musicVolume = 72,
  sfxVolume = 80,
  ambientVolume = 70,
  isMusicMuted = false,
  isSfxMuted = false,
  isAmbientMuted = false,
  ambientEnvironmentsEnabled = true,
  ambientCadence = 'auto',
  combatDucking = true,
  isCombatOpen = false,
}: UseEnvironmentAmbientAudioParams): EnvironmentAmbientAudioResult => {
  const activeAmbientProfile = useMemo(() => {
    const resolved = resolveLocationAmbientPlayback(currentLocation);
    const knownThemeId = environmentThemes[resolved.themeId]?.id || resolved.themeId;
    return {
      ...resolved,
      themeId: knownThemeId,
    };
  }, [
    currentLocation?.environmentTheme,
    currentLocation?.backgroundImage,
    currentLocation?.name,
    currentLocation?.type,
    currentLocation?.ambientConfig?.cueId,
    currentLocation?.ambientConfig?.cadence,
    currentLocation?.ambientConfig?.volume,
    environmentThemes,
  ]);

  const activeAmbientState = useMemo(
    () =>
      resolveAmbientGameState({
        isCombatOpen,
        environmentTheme: currentLocation?.isDestroyed ? 'dungeon' : activeAmbientProfile.themeId,
        backgroundImage: currentLocation?.backgroundImage,
        locationName: currentLocation?.name,
        locationType: currentLocation?.type,
      }),
    [
      isCombatOpen,
      currentLocation?.isDestroyed,
      activeAmbientProfile.themeId,
      currentLocation?.backgroundImage,
      currentLocation?.name,
      currentLocation?.type,
    ]
  );

  const activeAmbientLoop = useMemo(
    () => getSoundscapeForState(activeAmbientState),
    [activeAmbientState]
  );

  const activeMusicTheme = useMemo(
    () =>
      resolveMusicTheme({
        isCombatOpen,
        isLocationDestroyed: Boolean(currentLocation?.isDestroyed),
        environmentTheme: activeAmbientProfile.themeId,
        backgroundImage: currentLocation?.backgroundImage,
        locationName: currentLocation?.name,
        locationType: currentLocation?.type,
      }),
    [
      isCombatOpen,
      currentLocation?.isDestroyed,
      activeAmbientProfile.themeId,
      currentLocation?.backgroundImage,
      currentLocation?.name,
      currentLocation?.type,
    ]
  );

  const activeMusicLabel = MUSIC_THEMES[activeMusicTheme]?.title || 'Roads of Tymeria';

  // Sync full sound preferences with AudioService, AmbientAudioManager, and AdaptiveMusicEngine
  useEffect(() => {
    const effectiveAmbientMuted = isAmbientMuted || !ambientEnvironmentsEnabled;
    audioService.applySoundSettings({
      isMuted,
      masterVolume,
      sfxVolume,
      ambientVolume,
      isSfxMuted,
      isAmbientMuted: effectiveAmbientMuted,
      ambientCadence,
      combatDucking,
    });
    ambientAudioManager.syncAudioSettings({
      ambientEnvironmentsEnabled,
      isMuted,
      isAmbientMuted,
      masterVolume,
      ambientVolume,
      combatDucking,
      isCombatOpen,
    });
    musicEngine.syncSettings({
      isMuted,
      isMusicMuted,
      masterVolume,
      musicVolume,
    });
  }, [
    isMuted,
    masterVolume,
    musicVolume,
    sfxVolume,
    ambientVolume,
    isMusicMuted,
    isSfxMuted,
    isAmbientMuted,
    ambientEnvironmentsEnabled,
    ambientCadence,
    combatDucking,
    isCombatOpen,
  ]);

  // Trigger natural ambient soundscape playback whenever theme or location sound settings change
  useEffect(() => {
    audioService.setAmbientPlayback({
      themeId: activeAmbientProfile.themeId,
      cueId: activeAmbientProfile.cueId,
      cadence: activeAmbientProfile.cadence,
      volume: activeAmbientProfile.volume,
    });
  }, [
    activeAmbientProfile.themeId,
    activeAmbientProfile.cueId,
    activeAmbientProfile.cadence,
    activeAmbientProfile.volume,
  ]);

  // Map active game state (dungeon, forest, combat, etc.) to AmbientAudioManager soundscape loop
  useEffect(() => {
    ambientAudioManager.setGameState(activeAmbientState);
  }, [activeAmbientState]);

  // Crossfade adaptive dark-fantasy soundtrack to match current realm biome, ruins, or combat
  useEffect(() => {
    musicEngine.setTheme(activeMusicTheme);
  }, [activeMusicTheme]);

  // Gently duck ambient cue volume during combat so tactical SFX remain crisp
  useEffect(() => {
    audioService.setCombatDucking(isCombatOpen);
  }, [isCombatOpen]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      audioService.stopAllAmbient();
      ambientAudioManager.stopAll();
      musicEngine.stop();
    };
  }, []);

  return {
    activeAmbientTheme: activeAmbientProfile.themeId,
    activeAmbientCue: activeAmbientProfile.cueId,
    activeAmbientProfile,
    activeAmbientState,
    activeAmbientLoop,
    activeMusicTheme,
    activeMusicLabel,
  };
};
