import { EnvironmentThemeId } from '../types';
import { resolveEnvironmentThemeId } from './backgroundService';
import { audioService } from './audioService';

export type MusicThemeId =
  | 'menu_chronicles'
  | 'explore_wilds'
  | 'settlement_hearth'
  | 'citadel_intrigue'
  | 'shadow_ruins'
  | 'combat_war';

export interface MusicThemeMeta {
  id: MusicThemeId;
  title: string;
  shortLabel: string;
  mood: string;
  bpm: number;
  bars: number;
}

export interface MusicContextInput {
  isMenu?: boolean;
  isCombatOpen?: boolean;
  isLocationDestroyed?: boolean;
  environmentTheme?: EnvironmentThemeId | string | null;
  backgroundImage?: string | null;
  locationType?: string | null;
  locationName?: string | null;
}

export interface MusicEngineSettings {
  isMuted?: boolean;
  isMusicMuted?: boolean;
  masterVolume?: number; // 0..100
  musicVolume?: number; // 0..100
}

export interface MusicEngineSnapshot {
  isPlaying: boolean;
  isSuppressed: boolean;
  activeTheme: MusicThemeId | null;
  activeThemeMeta: MusicThemeMeta | null;
  effectiveVolume: number;
  isMuted: boolean;
}

export const MUSIC_THEMES: Record<MusicThemeId, MusicThemeMeta> = {
  menu_chronicles: {
    id: 'menu_chronicles',
    title: 'Hearth & Crown',
    shortLabel: 'Title Overture',
    mood: 'Melancholic noble felt piano, harp, and bowed cello',
    bpm: 68,
    bars: 8,
  },
  explore_wilds: {
    id: 'explore_wilds',
    title: 'Roads of Tymeria',
    shortLabel: 'Wilds & Roads',
    mood: 'Wandering lute arpeggios, wooden flute, and warm frontier strings',
    bpm: 84,
    bars: 8,
  },
  settlement_hearth: {
    id: 'settlement_hearth',
    title: 'Lanterns of Oakhaven',
    shortLabel: 'Town & Hearth',
    mood: 'Acoustic medieval lute, felt chords, and gentle hearth bodhrán',
    bpm: 90,
    bars: 8,
  },
  citadel_intrigue: {
    id: 'citadel_intrigue',
    title: 'Crown & Conspiracy',
    shortLabel: 'Citadel & Court',
    mood: 'Courtly minor strings, harpsichord lute, and solemn brass fifths',
    bpm: 78,
    bars: 8,
  },
  shadow_ruins: {
    id: 'shadow_ruins',
    title: 'Ashes of the Fallen',
    shortLabel: 'Ruins & Shadows',
    mood: 'Solemn bowed cello elegy, distant iron chimes, and hollow wind pads',
    bpm: 62,
    bars: 8,
  },
  combat_war: {
    id: 'combat_war',
    title: 'Steel & Banners',
    shortLabel: 'Battle & Siege',
    mood: 'Driving war-drums, staccato cello ostinato, and brass war-horns',
    bpm: 118,
    bars: 4,
  },
};

export const MUSIC_THEME_LIST: MusicThemeMeta[] = Object.values(MUSIC_THEMES);

export function resolveMusicTheme(input: MusicContextInput = {}): MusicThemeId {
  if (input.isMenu) return 'menu_chronicles';
  if (input.isCombatOpen) return 'combat_war';
  if (input.isLocationDestroyed) return 'shadow_ruins';

  const typeHint = `${input.locationType || ''} ${input.locationName || ''}`.toLowerCase();
  if (/ruin|scorch|ash|blight|crypt|catacomb|tomb|barrow|mire|swamp|marsh|dungeon|cavern/.test(typeHint)) {
    return 'shadow_ruins';
  }

  const envTheme = resolveEnvironmentThemeId(
    input.environmentTheme as EnvironmentThemeId | undefined,
    input.backgroundImage || '',
    typeHint
  );

  switch (envTheme) {
    case 'castle':
      return 'citadel_intrigue';
    case 'town':
      return 'settlement_hearth';
    case 'dungeon':
    case 'swamp':
      return 'shadow_ruins';
    case 'forest':
    case 'mountain':
    case 'desert':
    case 'tundra':
    default:
      if (/city|citadel|keep|palace|capital|spire|fortress|hold/.test(typeHint)) {
        return 'citadel_intrigue';
      }
      if (/town|village|hamlet|tavern|inn|market|harbor|port|crossing|haven/.test(typeHint)) {
        return 'settlement_hearth';
      }
      return 'explore_wilds';
  }
}

const SEMITONES: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

function noteFreq(note: string): number {
  const m = /^([A-G][#b]?)(-?\d)$/.exec(note.trim());
  if (!m) return 220;
  const semi = SEMITONES[m[1]] ?? 0;
  const oct = Number(m[2]);
  const midi = (oct + 1) * 12 + semi;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

type VoiceType = 'cello' | 'pad' | 'lute' | 'piano' | 'flute' | 'horn' | 'bell' | 'drum' | 'rim';

interface ThemeStepNote {
  step: number; // 8th-note index within the loop
  note: string;
  durSteps: number;
  voice: VoiceType;
  gain: number;
}

interface ThemeScore {
  bpm: number;
  totalSteps: number; // 8th notes per loop
  events: ThemeStepNote[];
}

function buildScores(): Record<MusicThemeId, ThemeScore> {
  // 1. Roads of Tymeria (E-Dorian wandering wilds, 8 bars = 64 eighth notes)
  const wildsEvents: ThemeStepNote[] = [];
  const wildsChords: Array<{ root: string; pad: string[]; lute: string[] }> = [
    { root: 'E2', pad: ['E3', 'B3', 'G4'], lute: ['E3', 'B3', 'F#4', 'G4', 'B4', 'G4', 'F#4', 'B3'] },
    { root: 'D2', pad: ['D3', 'A3', 'F#4'], lute: ['D3', 'A3', 'E4', 'F#4', 'A4', 'F#4', 'E4', 'A3'] },
    { root: 'C2', pad: ['C3', 'G3', 'E4'], lute: ['C3', 'G3', 'D4', 'E4', 'G4', 'E4', 'D4', 'G3'] },
    { root: 'B1', pad: ['B2', 'F#3', 'D4'], lute: ['B2', 'F#3', 'A3', 'D4', 'F#4', 'D4', 'A3', 'F#3'] },
    { root: 'E2', pad: ['E3', 'B3', 'G4'], lute: ['E3', 'B3', 'G4', 'A4', 'B4', 'A4', 'G4', 'B3'] },
    { root: 'G2', pad: ['G3', 'D4', 'B4'], lute: ['G3', 'D4', 'F#4', 'A4', 'B4', 'A4', 'F#4', 'D4'] },
    { root: 'A2', pad: ['A3', 'E4', 'C#5'], lute: ['A2', 'E3', 'A3', 'C#4', 'E4', 'C#4', 'A3', 'E3'] },
    { root: 'B1', pad: ['B2', 'F#3', 'D4'], lute: ['B2', 'F#3', 'D4', 'F#4', 'A4', 'F#4', 'D4', 'B3'] },
  ];
  wildsChords.forEach((bar, bi) => {
    const s = bi * 8;
    wildsEvents.push({ step: s, note: bar.root, durSteps: 8, voice: 'cello', gain: 0.2 });
    bar.pad.forEach((n, idx) =>
      wildsEvents.push({ step: s, note: n, durSteps: 8.5, voice: 'pad', gain: idx === 0 ? 0.06 : 0.045 })
    );
    bar.lute.forEach((n, li) =>
      wildsEvents.push({ step: s + li, note: n, durSteps: 2.2, voice: 'lute', gain: li % 4 === 0 ? 0.14 : 0.095 })
    );
    wildsEvents.push({ step: s, note: 'E2', durSteps: 1, voice: 'drum', gain: 0.11 });
    wildsEvents.push({ step: s + 6, note: 'G2', durSteps: 1, voice: 'drum', gain: 0.07 });
  });
  const wildsFlute: Array<[number, string, number, number]> = [
    [2, 'B4', 3, 0.13],
    [5, 'A4', 2, 0.11],
    [8, 'F#4', 4, 0.12],
    [13, 'E4', 3, 0.11],
    [18, 'G4', 3, 0.13],
    [21, 'B4', 3, 0.13],
    [24, 'A4', 5, 0.12],
    [34, 'E5', 3, 0.13],
    [37, 'D5', 2, 0.12],
    [40, 'B4', 4, 0.13],
    [48, 'C#5', 3, 0.12],
    [51, 'A4', 3, 0.11],
    [56, 'B4', 6, 0.12],
  ];
  wildsFlute.forEach(([step, note, durSteps, gain]) =>
    wildsEvents.push({ step, note, durSteps, voice: 'flute', gain })
  );

  // 2. Lanterns of Oakhaven (Warm G-major / E-minor hearth, 8 bars = 64 eighth notes)
  const hearthEvents: ThemeStepNote[] = [];
  const hearthChords: Array<{ root: string; pad: string[]; lute: string[] }> = [
    { root: 'G2', pad: ['G3', 'D4', 'B4'], lute: ['G3', 'D4', 'B4', 'D4', 'A4', 'D4', 'B4', 'D4'] },
    { root: 'D2', pad: ['D3', 'A3', 'F#4'], lute: ['D3', 'A3', 'F#4', 'A3', 'G4', 'A3', 'F#4', 'A3'] },
    { root: 'E2', pad: ['E3', 'B3', 'G4'], lute: ['E3', 'B3', 'G4', 'B3', 'F#4', 'B3', 'E4', 'B3'] },
    { root: 'C2', pad: ['C3', 'G3', 'E4'], lute: ['C3', 'G3', 'E4', 'G3', 'D4', 'G3', 'E4', 'G3'] },
    { root: 'G2', pad: ['G3', 'D4', 'B4'], lute: ['G3', 'D4', 'B4', 'A4', 'G4', 'D4', 'B3', 'D4'] },
    { root: 'B1', pad: ['B2', 'F#3', 'D4'], lute: ['B2', 'F#3', 'D4', 'F#4', 'E4', 'D4', 'B3', 'F#3'] },
    { root: 'C2', pad: ['C3', 'G3', 'E4'], lute: ['C3', 'G3', 'E4', 'G4', 'F#4', 'E4', 'D4', 'G3'] },
    { root: 'D2', pad: ['D3', 'A3', 'F#4'], lute: ['D3', 'A3', 'F#4', 'E4', 'D4', 'A3', 'C4', 'A3'] },
  ];
  hearthChords.forEach((bar, bi) => {
    const s = bi * 8;
    hearthEvents.push({ step: s, note: bar.root, durSteps: 7.5, voice: 'cello', gain: 0.19 });
    bar.pad.forEach((n, idx) =>
      hearthEvents.push({ step: s, note: n, durSteps: 8, voice: 'pad', gain: idx === 0 ? 0.055 : 0.04 })
    );
    bar.lute.forEach((n, li) =>
      hearthEvents.push({ step: s + li, note: n, durSteps: 2.1, voice: 'lute', gain: li % 2 === 0 ? 0.145 : 0.095 })
    );
    hearthEvents.push({ step: s, note: 'G2', durSteps: 1, voice: 'drum', gain: 0.13 });
    hearthEvents.push({ step: s + 3, note: 'D3', durSteps: 0.6, voice: 'rim', gain: 0.07 });
    hearthEvents.push({ step: s + 4, note: 'G2', durSteps: 1, voice: 'drum', gain: 0.09 });
  });
  const hearthMelody: Array<[number, string, number, number]> = [
    [0, 'D5', 3, 0.15],
    [3, 'B4', 2, 0.13],
    [6, 'A4', 2, 0.13],
    [8, 'A4', 3, 0.14],
    [12, 'F#4', 3, 0.13],
    [16, 'G4', 3, 0.15],
    [19, 'B4', 2, 0.14],
    [22, 'D5', 2, 0.15],
    [24, 'E5', 4, 0.15],
    [29, 'D5', 3, 0.13],
    [32, 'B4', 3, 0.15],
    [36, 'G4', 3, 0.13],
    [40, 'F#4', 3, 0.14],
    [44, 'B4', 3, 0.14],
    [48, 'C5', 3, 0.15],
    [52, 'B4', 2, 0.14],
    [56, 'A4', 6, 0.14],
  ];
  hearthMelody.forEach(([step, note, durSteps, gain]) =>
    hearthEvents.push({ step, note, durSteps, voice: 'piano', gain })
  );

  // 3. Crown & Conspiracy (D-minor courtly intrigue, 8 bars = 64 eighth notes)
  const citadelEvents: ThemeStepNote[] = [];
  const citadelBars: Array<{ root: string; pad: string[]; lute: string[]; horn?: string }> = [
    { root: 'D2', pad: ['D3', 'A3', 'F4'], lute: ['D3', 'A3', 'F4', 'E4', 'D4', 'A3', 'F3', 'A3'], horn: 'A3' },
    { root: 'Bb1', pad: ['Bb2', 'F3', 'D4'], lute: ['Bb2', 'F3', 'D4', 'C4', 'Bb3', 'F3', 'D3', 'F3'] },
    { root: 'G2', pad: ['G3', 'D4', 'Bb4'], lute: ['G3', 'D4', 'Bb4', 'A4', 'G4', 'D4', 'Bb3', 'D4'] },
    { root: 'A1', pad: ['A2', 'E3', 'C#4'], lute: ['A2', 'E3', 'C#4', 'E4', 'A4', 'E4', 'C#4', 'E3'], horn: 'E4' },
    { root: 'D2', pad: ['D3', 'A3', 'F4'], lute: ['D3', 'F4', 'A4', 'G4', 'F4', 'E4', 'D4', 'A3'] },
    { root: 'C2', pad: ['C3', 'G3', 'E4'], lute: ['C3', 'G3', 'E4', 'D4', 'C4', 'G3', 'E3', 'G3'] },
    { root: 'Bb1', pad: ['Bb2', 'F3', 'D4'], lute: ['Bb2', 'F3', 'D4', 'F4', 'A4', 'F4', 'D4', 'F3'], horn: 'F3' },
    { root: 'A1', pad: ['A2', 'E3', 'C#4'], lute: ['A2', 'E3', 'A3', 'C#4', 'E4', 'C#4', 'A3', 'E3'] },
  ];
  citadelBars.forEach((bar, bi) => {
    const s = bi * 8;
    citadelEvents.push({ step: s, note: bar.root, durSteps: 8, voice: 'cello', gain: 0.24 });
    bar.pad.forEach((n, idx) =>
      citadelEvents.push({ step: s, note: n, durSteps: 8.5, voice: 'pad', gain: idx === 0 ? 0.075 : 0.055 })
    );
    bar.lute.forEach((n, li) =>
      citadelEvents.push({ step: s + li, note: n, durSteps: 1.7, voice: 'lute', gain: li % 4 === 0 ? 0.13 : 0.085 })
    );
    if (bar.horn) {
      citadelEvents.push({ step: s + 2, note: bar.horn, durSteps: 5, voice: 'horn', gain: 0.12 });
    }
    citadelEvents.push({ step: s, note: 'D2', durSteps: 1.2, voice: 'drum', gain: 0.12 });
  });
  const citadelLead: Array<[number, string, number, number]> = [
    [0, 'A4', 4, 0.15],
    [4, 'Bb4', 2, 0.14],
    [6, 'A4', 2, 0.13],
    [8, 'F4', 4, 0.14],
    [16, 'G4', 3, 0.14],
    [19, 'A4', 2, 0.14],
    [21, 'Bb4', 3, 0.15],
    [24, 'A4', 6, 0.15],
    [32, 'D5', 4, 0.16],
    [36, 'C5', 2, 0.14],
    [38, 'Bb4', 2, 0.14],
    [40, 'C5', 4, 0.14],
    [48, 'A4', 3, 0.15],
    [51, 'G4', 2, 0.13],
    [53, 'F4', 3, 0.13],
    [56, 'E4', 6, 0.14],
  ];
  citadelLead.forEach(([step, note, durSteps, gain]) =>
    citadelEvents.push({ step, note, durSteps, voice: 'piano', gain })
  );

  // 4. Ashes of the Fallen (C-minor / Phrygian ruins & dungeons, 8 bars = 64 eighth notes)
  const ruinsEvents: ThemeStepNote[] = [];
  const ruinsBars: Array<{ root: string; pad: string[]; bell?: string }> = [
    { root: 'C2', pad: ['C3', 'G3', 'Eb4'], bell: 'G4' },
    { root: 'Db2', pad: ['Db3', 'Ab3', 'F4'] },
    { root: 'C2', pad: ['C3', 'G3', 'Eb4'], bell: 'Eb5' },
    { root: 'G1', pad: ['G2', 'D3', 'Bb3'] },
    { root: 'Ab1', pad: ['Ab2', 'Eb3', 'C4'], bell: 'C5' },
    { root: 'F1', pad: ['F2', 'C3', 'Ab3'] },
    { root: 'Db2', pad: ['Db3', 'Ab3', 'F4'], bell: 'Ab4' },
    { root: 'G1', pad: ['G2', 'D3', 'B3'] },
  ];
  ruinsBars.forEach((bar, bi) => {
    const s = bi * 8;
    ruinsEvents.push({ step: s, note: bar.root, durSteps: 8.5, voice: 'cello', gain: 0.25 });
    bar.pad.forEach((n, idx) =>
      ruinsEvents.push({ step: s, note: n, durSteps: 9, voice: 'pad', gain: idx === 0 ? 0.08 : 0.06 })
    );
    if (bar.bell) {
      ruinsEvents.push({ step: s + 4, note: bar.bell, durSteps: 6, voice: 'bell', gain: 0.11 });
    }
  });
  const ruinsElegy: Array<[number, string, number, number]> = [
    [0, 'G4', 5, 0.13],
    [6, 'Ab4', 2, 0.12],
    [8, 'F4', 6, 0.12],
    [16, 'Eb4', 5, 0.12],
    [22, 'D4', 4, 0.11],
    [32, 'C5', 4, 0.13],
    [36, 'Ab4', 4, 0.12],
    [40, 'G4', 5, 0.12],
    [48, 'F4', 4, 0.11],
    [52, 'Eb4', 3, 0.11],
    [56, 'D4', 6, 0.12],
  ];
  ruinsElegy.forEach(([step, note, durSteps, gain]) =>
    ruinsEvents.push({ step, note, durSteps, voice: 'flute', gain })
  );

  // 5. Steel & Banners (118 BPM D-minor war combat, 4 bars = 32 eighth notes)
  const combatEvents: ThemeStepNote[] = [];
  const combatRoots = ['D2', 'Bb1', 'C2', 'A1'];
  const ostinatoPatterns: string[][] = [
    ['D3', 'A3', 'D3', 'F3', 'D3', 'A3', 'G3', 'F3'],
    ['Bb2', 'F3', 'Bb2', 'D3', 'Bb2', 'F3', 'E3', 'D3'],
    ['C3', 'G3', 'C3', 'E3', 'C3', 'G3', 'F3', 'E3'],
    ['A2', 'E3', 'A2', 'C#3', 'A2', 'E3', 'G3', 'E3'],
  ];
  combatRoots.forEach((root, bi) => {
    const s = bi * 8;
    combatEvents.push({ step: s, note: root, durSteps: 4, voice: 'cello', gain: 0.27 });
    combatEvents.push({ step: s + 4, note: root, durSteps: 4, voice: 'cello', gain: 0.24 });
    ostinatoPatterns[bi].forEach((n, li) =>
      combatEvents.push({ step: s + li, note: n, durSteps: 1.1, voice: 'lute', gain: li % 2 === 0 ? 0.16 : 0.11 })
    );
    // Driving war-drum pattern
    combatEvents.push({ step: s, note: 'D2', durSteps: 1.2, voice: 'drum', gain: 0.3 });
    combatEvents.push({ step: s + 2, note: 'A2', durSteps: 0.6, voice: 'rim', gain: 0.14 });
    combatEvents.push({ step: s + 3, note: 'D2', durSteps: 1, voice: 'drum', gain: 0.22 });
    combatEvents.push({ step: s + 4, note: 'D2', durSteps: 1.2, voice: 'drum', gain: 0.28 });
    combatEvents.push({ step: s + 6, note: 'A2', durSteps: 0.6, voice: 'rim', gain: 0.16 });
    combatEvents.push({ step: s + 7, note: 'D2', durSteps: 0.8, voice: 'drum', gain: 0.18 });
  });
  const combatHorns: Array<[number, string, number, number]> = [
    [0, 'D4', 3, 0.2],
    [3, 'F4', 2, 0.18],
    [5, 'A4', 3, 0.22],
    [8, 'Bb4', 4, 0.2],
    [12, 'A4', 2, 0.18],
    [14, 'G4', 2, 0.17],
    [16, 'G4', 3, 0.2],
    [19, 'E4', 2, 0.17],
    [21, 'C4', 3, 0.18],
    [24, 'A4', 4, 0.21],
    [28, 'G4', 2, 0.18],
    [30, 'E4', 2, 0.18],
  ];
  combatHorns.forEach(([step, note, durSteps, gain]) =>
    combatEvents.push({ step, note, durSteps, voice: 'horn', gain })
  );

  // 6. Hearth & Crown (D-Dorian / B-minor Title Overture, 8 bars = 64 eighth notes)
  const menuEvents: ThemeStepNote[] = [];
  const menuBars: Array<{ root: string; pad: string[]; harp: string[] }> = [
    { root: 'D2', pad: ['D3', 'A3', 'F4'], harp: ['D3', 'A3', 'E4', 'F4', 'A4', 'F4', 'E4', 'A3'] },
    { root: 'Bb1', pad: ['Bb2', 'F3', 'D4'], harp: ['Bb2', 'F3', 'C4', 'D4', 'F4', 'D4', 'C4', 'F3'] },
    { root: 'C2', pad: ['C3', 'G3', 'E4'], harp: ['C3', 'G3', 'D4', 'E4', 'G4', 'E4', 'D4', 'G3'] },
    { root: 'A1', pad: ['A2', 'E3', 'C#4'], harp: ['A2', 'E3', 'B3', 'C#4', 'E4', 'C#4', 'B3', 'E3'] },
    { root: 'D2', pad: ['D3', 'A3', 'F4'], harp: ['D3', 'A3', 'F4', 'G4', 'A4', 'G4', 'F4', 'A3'] },
    { root: 'G2', pad: ['G3', 'D4', 'Bb4'], harp: ['G2', 'D3', 'A3', 'Bb3', 'D4', 'F4', 'D4', 'Bb3'] },
    { root: 'C2', pad: ['C3', 'G3', 'E4'], harp: ['C3', 'G3', 'E4', 'F4', 'G4', 'E4', 'D4', 'G3'] },
    { root: 'A1', pad: ['A2', 'E3', 'C#4'], harp: ['A2', 'E3', 'G3', 'B3', 'C#4', 'A3', 'E3', 'A2'] },
  ];
  menuBars.forEach((bar, bi) => {
    const s = bi * 8;
    menuEvents.push({ step: s, note: bar.root, durSteps: 8.5, voice: 'cello', gain: 0.2 });
    bar.pad.forEach((n, idx) =>
      menuEvents.push({ step: s, note: n, durSteps: 9, voice: 'pad', gain: idx === 0 ? 0.065 : 0.05 })
    );
    bar.harp.forEach((n, li) =>
      menuEvents.push({ step: s + li, note: n, durSteps: 2.8, voice: 'lute', gain: li % 4 === 0 ? 0.13 : 0.09 })
    );
  });
  const menuPiano: Array<[number, string, number, number]> = [
    [0, 'A4', 4, 0.16],
    [5, 'G4', 3, 0.14],
    [8, 'F4', 5, 0.15],
    [16, 'G4', 3, 0.15],
    [20, 'A4', 2, 0.14],
    [22, 'C5', 2, 0.15],
    [24, 'A4', 6, 0.15],
    [32, 'D5', 4, 0.16],
    [36, 'C5', 2, 0.15],
    [38, 'A4', 2, 0.14],
    [40, 'Bb4', 5, 0.15],
    [48, 'G4', 4, 0.14],
    [52, 'F4', 3, 0.13],
    [56, 'E4', 6, 0.14],
  ];
  menuPiano.forEach(([step, note, durSteps, gain]) =>
    menuEvents.push({ step, note, durSteps, voice: 'piano', gain })
  );

  return {
    menu_chronicles: { bpm: MUSIC_THEMES.menu_chronicles.bpm, totalSteps: 64, events: menuEvents },
    explore_wilds: { bpm: MUSIC_THEMES.explore_wilds.bpm, totalSteps: 64, events: wildsEvents },
    settlement_hearth: { bpm: MUSIC_THEMES.settlement_hearth.bpm, totalSteps: 64, events: hearthEvents },
    citadel_intrigue: { bpm: MUSIC_THEMES.citadel_intrigue.bpm, totalSteps: 64, events: citadelEvents },
    shadow_ruins: { bpm: MUSIC_THEMES.shadow_ruins.bpm, totalSteps: 64, events: ruinsEvents },
    combat_war: { bpm: MUSIC_THEMES.combat_war.bpm, totalSteps: 32, events: combatEvents },
  };
}

const THEME_SCORES: Record<MusicThemeId, ThemeScore> = buildScores();

interface ActiveThemeChannel {
  themeId: MusicThemeId;
  gainNode: GainNode;
  stepIndex: number;
  nextStepTime: number;
}

/**
 * Adaptive Real-Time Dark-Fantasy Soundtrack Engine.
 * Schedules warm multi-harmonic chamber & orchestral instruments (cello, lute, felt piano,
 * wooden flute, war-horn, chimes, bodhrán/war-drums) through a shared warm hall reverb bus
 * with smooth crossfading between world locations, scorched ruins, and combat.
 */
export class AdaptiveMusicEngine {
  private isMuted: boolean = false;
  private isMusicMuted: boolean = false;
  private isSuppressed: boolean = false;
  private masterVolume: number = 0.85;
  private musicVolume: number = 0.72;

  private activeTheme: MusicThemeId | null = null;
  private audioContext: AudioContext | null = null;
  private busGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private warmthFilter: BiquadFilterNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeChannel: ActiveThemeChannel | null = null;
  private schedulerId: ReturnType<typeof setInterval> | null = null;
  private unlockBound: boolean = false;
  private listeners: Set<(snapshot: MusicEngineSnapshot) => void> = new Set();

  private computeEffectiveVolume(): number {
    if (this.isMuted || this.isMusicMuted || this.isSuppressed) return 0;
    const raw = this.masterVolume * this.musicVolume * 0.74;
    return Math.max(0, Math.min(1, Number(raw.toFixed(4))));
  }

  private notify(): void {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dataset.musicTheme = this.activeTheme || 'none';
      document.documentElement.dataset.musicPlaying =
        this.activeChannel && this.computeEffectiveVolume() > 0 ? 'true' : 'false';
    }
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => {
      try {
        cb(snap);
      } catch {
        // Ignore subscriber error
      }
    });
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const ctx = audioService.getSharedAudioContext();
    if (!ctx) return null;

    if (this.audioContext !== ctx || !this.busGain || !this.duckGain || !this.warmthFilter) {
      this.audioContext = ctx;

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.setValueAtTime(3800, ctx.currentTime);
      warmth.Q.setValueAtTime(0.6, ctx.currentTime);

      const duck = ctx.createGain();
      duck.gain.setValueAtTime(1, ctx.currentTime);

      const bus = ctx.createGain();
      bus.gain.setValueAtTime(this.computeEffectiveVolume(), ctx.currentTime);

      // Lightweight warm stereo hall feedback delay network (zero external impulse needed)
      const revIn = ctx.createGain();
      revIn.gain.setValueAtTime(0.32, ctx.currentTime);
      const revFilter = ctx.createBiquadFilter();
      revFilter.type = 'lowpass';
      revFilter.frequency.setValueAtTime(1750, ctx.currentTime);

      const delayA = ctx.createDelay(1.0);
      delayA.delayTime.setValueAtTime(0.137, ctx.currentTime);
      const delayB = ctx.createDelay(1.0);
      delayB.delayTime.setValueAtTime(0.241, ctx.currentTime);
      const fbA = ctx.createGain();
      fbA.gain.setValueAtTime(0.34, ctx.currentTime);
      const fbB = ctx.createGain();
      fbB.gain.setValueAtTime(0.3, ctx.currentTime);

      revIn.connect(revFilter);
      revFilter.connect(delayA);
      revFilter.connect(delayB);
      delayA.connect(fbA);
      fbA.connect(delayB);
      delayB.connect(fbB);
      fbB.connect(delayA);
      delayA.connect(duck);
      delayB.connect(duck);

      warmth.connect(duck);
      warmth.connect(revIn);
      duck.connect(bus);
      bus.connect(ctx.destination);

      this.warmthFilter = warmth;
      this.duckGain = duck;
      this.busGain = bus;
      this.reverbSend = revIn;
    }

    return ctx;
  }

  private getBreathNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.94 * b0 + 0.06 * w;
      data[i] = b0 * 2.5;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private bindUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const kick = () => {
      if (!this.activeTheme || this.computeEffectiveVolume() <= 0) return;
      const ctx = this.ensureAudioGraph();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            if (this.activeTheme && !this.activeChannel && this.computeEffectiveVolume() > 0) {
              this.startThemeChannel(this.activeTheme, 0.8);
            }
          })
          .catch(() => {});
      } else if (!this.activeChannel) {
        this.startThemeChannel(this.activeTheme, 0.8);
      }
    };
    audioService.onContextUnlocked(kick);
    (['pointerdown', 'click', 'keydown', 'touchend'] as const).forEach((evt) => {
      window.addEventListener(evt, kick, { capture: true, passive: true });
    });
  }

  private scheduleNote(
    ctx: AudioContext,
    dest: AudioNode,
    ev: ThemeStepNote,
    startTime: number,
    stepSec: number
  ): void {
    const dur = Math.max(0.08, ev.durSteps * stepSec);
    const freq = noteFreq(ev.note);
    const vol = ev.gain;

    if (ev.voice === 'drum') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(118, startTime);
      osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.19);
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol * 0.95, startTime + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.34);
      osc.connect(g);
      g.connect(dest);
      osc.start(startTime);
      osc.stop(startTime + 0.36);

      // Subtle leather beater transient
      const n = ctx.createBufferSource();
      n.buffer = this.getBreathNoiseBuffer(ctx);
      const nf = ctx.createBiquadFilter();
      nf.type = 'lowpass';
      nf.frequency.setValueAtTime(420, startTime);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, startTime);
      ng.gain.linearRampToValueAtTime(vol * 0.35, startTime + 0.004);
      ng.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.06);
      n.connect(nf);
      nf.connect(ng);
      ng.connect(dest);
      n.start(startTime);
      n.stop(startTime + 0.08);
      return;
    }

    if (ev.voice === 'rim') {
      const n = ctx.createBufferSource();
      n.buffer = this.getBreathNoiseBuffer(ctx);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1450, startTime);
      f.Q.setValueAtTime(3.2, startTime);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol, startTime + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);
      n.connect(f);
      f.connect(g);
      g.connect(dest);
      n.start(startTime);
      n.stop(startTime + 0.07);
      return;
    }

    if (ev.voice === 'lute') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(Math.min(3600, freq * 5.2), startTime);
      f.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), startTime + dur);

      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, startTime);
      g1.gain.linearRampToValueAtTime(vol, startTime + 0.008);
      g1.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      g2.gain.setValueAtTime(0.0001, startTime);
      g2.gain.linearRampToValueAtTime(vol * 0.25, startTime + 0.006);
      g2.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 0.45);

      osc1.connect(g1);
      osc2.connect(g2);
      g1.connect(f);
      g2.connect(f);
      f.connect(dest);
      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + dur + 0.04);
      osc2.stop(startTime + dur + 0.04);
      return;
    }

    if (ev.voice === 'piano') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 1.0018, startTime);

      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(2200, startTime);
      f.frequency.exponentialRampToValueAtTime(780, startTime + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol, startTime + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.18);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.32, startTime);

      osc1.connect(f);
      osc2.connect(g2);
      g2.connect(f);
      f.connect(g);
      g.connect(dest);
      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + dur + 0.22);
      osc2.stop(startTime + dur + 0.22);
      return;
    }

    if (ev.voice === 'flute') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      // Gentle vibrato
      const vib = ctx.createOscillator();
      const vibG = ctx.createGain();
      vib.frequency.setValueAtTime(4.8, startTime);
      vibG.gain.setValueAtTime(0.0001, startTime);
      vibG.gain.linearRampToValueAtTime(freq * 0.007, startTime + Math.min(0.35, dur * 0.45));
      vib.connect(vibG);
      vibG.connect(osc.frequency);

      const g = ctx.createGain();
      const atk = Math.min(0.14, dur * 0.3);
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol, startTime + atk);
      g.gain.setValueAtTime(vol * 0.88, startTime + Math.max(atk, dur * 0.72));
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.08);

      // Soft airy chiff on attack
      const breath = ctx.createBufferSource();
      breath.buffer = this.getBreathNoiseBuffer(ctx);
      const bf = ctx.createBiquadFilter();
      bf.type = 'bandpass';
      bf.frequency.setValueAtTime(freq * 2.1, startTime);
      bf.Q.setValueAtTime(4.0, startTime);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, startTime);
      bg.gain.linearRampToValueAtTime(vol * 0.14, startTime + 0.04);
      bg.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(0.24, dur));
      breath.connect(bf);
      bf.connect(bg);
      bg.connect(dest);

      osc.connect(g);
      g.connect(dest);
      osc.start(startTime);
      vib.start(startTime);
      breath.start(startTime);
      osc.stop(startTime + dur + 0.12);
      vib.stop(startTime + dur + 0.12);
      breath.stop(startTime + Math.min(0.3, dur + 0.05));
      return;
    }

    if (ev.voice === 'horn') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 0.997, startTime);

      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.setValueAtTime(1.4, startTime);
      f.frequency.setValueAtTime(320, startTime);
      f.frequency.exponentialRampToValueAtTime(1250, startTime + Math.min(0.25, dur * 0.4));
      f.frequency.exponentialRampToValueAtTime(520, startTime + dur);

      const g = ctx.createGain();
      const atk = Math.min(0.12, dur * 0.28);
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol * 0.72, startTime + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.14);

      osc1.connect(f);
      osc2.connect(f);
      f.connect(g);
      g.connect(dest);
      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + dur + 0.18);
      osc2.stop(startTime + dur + 0.18);
      return;
    }

    if (ev.voice === 'bell') {
      [1, 2.01, 2.98].forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * ratio, startTime);
        const g = ctx.createGain();
        const peak = vol * (idx === 0 ? 0.75 : idx === 1 ? 0.28 : 0.11);
        g.gain.setValueAtTime(0.0001, startTime);
        g.gain.linearRampToValueAtTime(peak, startTime + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * (idx === 0 ? 1.2 : 0.65));
        osc.connect(g);
        g.connect(dest);
        osc.start(startTime);
        osc.stop(startTime + dur * 1.25);
      });
      return;
    }

    // Warm bowed cello or breathing string pad
    const isPad = ev.voice === 'pad';
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = isPad ? 'sine' : 'triangle';
    oscB.type = isPad ? 'triangle' : 'sawtooth';
    oscA.frequency.setValueAtTime(freq * 0.9985, startTime);
    oscB.frequency.setValueAtTime(freq * 1.0015, startTime);

    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(isPad ? 980 : 620, startTime);
    f.Q.setValueAtTime(0.7, startTime);

    const gB = ctx.createGain();
    gB.gain.setValueAtTime(isPad ? 0.25 : 0.28, startTime);

    const g = ctx.createGain();
    const atk = isPad ? Math.min(0.65, dur * 0.35) : Math.min(0.16, dur * 0.25);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + atk);
    g.gain.setValueAtTime(vol * 0.92, startTime + Math.max(atk, dur * 0.7));
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.22);

    oscA.connect(f);
    oscB.connect(gB);
    gB.connect(f);
    f.connect(g);
    g.connect(dest);
    oscA.start(startTime);
    oscB.start(startTime);
    oscA.stop(startTime + dur + 0.26);
    oscB.stop(startTime + dur + 0.26);
  }

  private runSchedulerTick(): void {
    const ch = this.activeChannel;
    const ctx = this.audioContext;
    if (!ch || !ctx || ctx.state !== 'running') return;

    const score = THEME_SCORES[ch.themeId];
    if (!score) return;
    const stepSec = 60 / score.bpm / 2; // 8th-note grid
    const horizon = ctx.currentTime + 0.24;

    while (ch.nextStepTime < horizon) {
      const currentStep = ch.stepIndex;
      for (let i = 0; i < score.events.length; i++) {
        const ev = score.events[i];
        if (ev.step === currentStep) {
          this.scheduleNote(ctx, ch.gainNode, ev, ch.nextStepTime, stepSec);
        }
      }
      ch.stepIndex = (ch.stepIndex + 1) % score.totalSteps;
      ch.nextStepTime += stepSec;
    }
  }

  private fadeOutChannel(channel: ActiveThemeChannel | null, fadeSec = 0.75): void {
    if (!channel) return;
    const ctx = this.audioContext;
    if (ctx && ctx.state === 'running' && fadeSec > 0) {
      const now = ctx.currentTime;
      try {
        channel.gainNode.gain.cancelScheduledValues(now);
        channel.gainNode.gain.setValueAtTime(Math.max(0.0001, channel.gainNode.gain.value), now);
        channel.gainNode.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      } catch {
        // Ignore ramp error
      }
      setTimeout(() => {
        try {
          channel.gainNode.disconnect();
        } catch {
          // Already disconnected
        }
      }, Math.ceil(fadeSec * 1000) + 60);
    } else {
      try {
        channel.gainNode.disconnect();
      } catch {
        // Ignore
      }
    }
  }

  private startThemeChannel(themeId: MusicThemeId, fadeInSec = 0.85): void {
    if (this.computeEffectiveVolume() <= 0) return;
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.warmthFilter) return;
    if (ctx.state !== 'running') {
      this.bindUnlock();
      return;
    }

    if (this.activeChannel) {
      this.fadeOutChannel(this.activeChannel, Math.min(0.75, fadeInSec));
      this.activeChannel = null;
    }

    const now = ctx.currentTime;
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(1, now + fadeInSec);
    gainNode.connect(this.warmthFilter);

    this.activeChannel = {
      themeId,
      gainNode,
      stepIndex: 0,
      nextStepTime: now + 0.05,
    };

    if (!this.schedulerId) {
      this.schedulerId = setInterval(() => this.runSchedulerTick(), 75);
    }
    this.runSchedulerTick();
    this.notify();
  }

  private stopSchedulerIfIdle(): void {
    if (!this.activeChannel && this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  // --- PUBLIC API ---

  public setTheme(themeId: MusicThemeId | null): void {
    if (!themeId) {
      this.stop(0.5);
      return;
    }
    const changed = this.activeTheme !== themeId;
    this.activeTheme = themeId;

    if (this.computeEffectiveVolume() <= 0) {
      if (this.activeChannel) {
        this.fadeOutChannel(this.activeChannel, 0.3);
        this.activeChannel = null;
        this.stopSchedulerIfIdle();
      }
      this.notify();
      return;
    }

    if (changed || !this.activeChannel || this.activeChannel.themeId !== themeId) {
      this.bindUnlock();
      this.startThemeChannel(themeId, themeId === 'combat_war' ? 0.45 : 0.9);
    } else {
      this.notify();
    }
  }

  public setSuppressed(suppressed: boolean): void {
    const next = Boolean(suppressed);
    if (this.isSuppressed === next) return;
    this.isSuppressed = next;

    if (next) {
      if (this.activeChannel) {
        this.fadeOutChannel(this.activeChannel, 0.4);
        this.activeChannel = null;
        this.stopSchedulerIfIdle();
      }
      this.applyBusGain(0.15);
      this.notify();
      return;
    }

    this.applyBusGain(0.25);
    if (this.activeTheme && this.computeEffectiveVolume() > 0) {
      this.bindUnlock();
      this.startThemeChannel(this.activeTheme, 0.85);
    } else {
      this.notify();
    }
  }

  public syncSettings(settings: MusicEngineSettings): void {
    if (typeof settings.isMuted === 'boolean') this.isMuted = settings.isMuted;
    if (typeof settings.isMusicMuted === 'boolean') this.isMusicMuted = settings.isMusicMuted;
    if (typeof settings.masterVolume === 'number') {
      this.masterVolume = Math.max(0, Math.min(100, settings.masterVolume)) / 100;
    }
    if (typeof settings.musicVolume === 'number') {
      this.musicVolume = Math.max(0, Math.min(100, settings.musicVolume)) / 100;
    }

    const vol = this.computeEffectiveVolume();
    this.applyBusGain(0.12);

    if (vol <= 0) {
      if (this.activeChannel) {
        this.fadeOutChannel(this.activeChannel, 0.25);
        this.activeChannel = null;
        this.stopSchedulerIfIdle();
      }
    } else if (this.activeTheme && !this.activeChannel) {
      this.bindUnlock();
      this.startThemeChannel(this.activeTheme, 0.65);
    }

    this.notify();
  }

  private applyBusGain(rampSec = 0.12): void {
    if (!this.audioContext || !this.busGain) return;
    const now = this.audioContext.currentTime;
    const target = this.computeEffectiveVolume();
    try {
      this.busGain.gain.cancelScheduledValues(now);
      this.busGain.gain.setTargetAtTime(target, now, Math.max(0.02, rampSec));
    } catch {
      // Ignore Web Audio ramp exceptions
    }
  }

  /**
   * Temporarily ducks the soundtrack during dramatic musical stingers (catastrophe, level up, victory).
   */
  public duckForStinger(durationSec = 1.6): void {
    if (!this.audioContext || !this.duckGain || this.audioContext.state !== 'running') return;
    const now = this.audioContext.currentTime;
    try {
      this.duckGain.gain.cancelScheduledValues(now);
      this.duckGain.gain.setValueAtTime(this.duckGain.gain.value, now);
      this.duckGain.gain.linearRampToValueAtTime(0.32, now + 0.08);
      this.duckGain.gain.setValueAtTime(0.32, now + Math.max(0.25, durationSec * 0.65));
      this.duckGain.gain.linearRampToValueAtTime(1.0, now + durationSec);
    } catch {
      // Ignore
    }
  }

  /**
   * Plays a brief warm preview phrase of the active or requested music theme (for Settings modal).
   */
  public previewTheme(themeId?: MusicThemeId): void {
    const target = themeId || this.activeTheme || 'explore_wilds';
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.warmthFilter) return;

    const trigger = () => {
      const score = THEME_SCORES[target];
      if (!score) return;
      const now = ctx.currentTime + 0.03;
      const stepSec = 60 / score.bpm / 2;
      const previewGain = ctx.createGain();
      previewGain.gain.setValueAtTime(0.95, now);
      previewGain.connect(this.warmthFilter!);

      // Play first 8 eighth-notes (1 full bar) as a crisp musical audition
      score.events.forEach((ev) => {
        if (ev.step < 8) {
          this.scheduleNote(ctx, previewGain, ev, now + ev.step * stepSec, stepSec);
        }
      });

      setTimeout(() => {
        try {
          previewGain.disconnect();
        } catch {
          // Ignore
        }
      }, Math.ceil(stepSec * 12 * 1000) + 500);
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  public stop(fadeSec = 0.4): void {
    this.activeTheme = null;
    if (this.activeChannel) {
      this.fadeOutChannel(this.activeChannel, fadeSec);
      this.activeChannel = null;
    }
    this.stopSchedulerIfIdle();
    this.notify();
  }

  public getSnapshot(): MusicEngineSnapshot {
    const vol = this.computeEffectiveVolume();
    return {
      isPlaying: Boolean(this.activeTheme && !this.isSuppressed && vol > 0),
      isSuppressed: this.isSuppressed,
      activeTheme: this.activeTheme,
      activeThemeMeta: this.activeTheme ? MUSIC_THEMES[this.activeTheme] : null,
      effectiveVolume: vol,
      isMuted: this.isMuted || this.isMusicMuted,
    };
  }

  public subscribe(listener: (snapshot: MusicEngineSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const musicEngine = new AdaptiveMusicEngine();

audioService.onStingerDuck((durationSec) => {
  musicEngine.duckForStinger(durationSec);
});
