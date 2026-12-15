/**
 * Pure deterministic PCM WAV synthesizer & binary/dataUrl codec.
 * Works identically in both browser (for Story Pack extraction/publishing) and Node (for unit tests).
 */

export interface BuiltinSoundDescriptor {
  key: string;
  label: string;
  kind: 'sfx' | 'ambient';
}

export const BUILTIN_SFX_DESCRIPTORS: ReadonlyArray<BuiltinSoundDescriptor> = [
  { key: 'click', label: 'UI Click', kind: 'sfx' },
  { key: 'success', label: 'Quest / Action Success', kind: 'sfx' },
  { key: 'error', label: 'Action Blocked', kind: 'sfx' },
  { key: 'reset', label: 'Card Shuffle', kind: 'sfx' },
  { key: 'equip', label: 'Gear Equip', kind: 'sfx' },
  { key: 'clash', label: 'Blade Clash', kind: 'sfx' },
  { key: 'hurt', label: 'Damage Impact', kind: 'sfx' },
  { key: 'miss', label: 'Blade Whoosh (Miss)', kind: 'sfx' },
  { key: 'card_swipe', label: 'Card Swipe Flick', kind: 'sfx' },
  { key: 'coin', label: 'Gold Coin Clink', kind: 'sfx' },
  { key: 'dice', label: 'Tabletop Dice Roll', kind: 'sfx' },
  { key: 'page_turn', label: 'Parchment Page Turn', kind: 'sfx' },
  { key: 'quest_accept', label: 'Stinger: Quest Accepted', kind: 'sfx' },
  { key: 'quest_complete', label: 'Stinger: Quest Completed', kind: 'sfx' },
  { key: 'level_up', label: 'Stinger: Level Up', kind: 'sfx' },
  { key: 'catastrophe', label: 'Stinger: Realm Catastrophe', kind: 'sfx' },
  { key: 'discovery', label: 'Stinger: Landmark Discovery', kind: 'sfx' },
  { key: 'victory', label: 'Stinger: Battle Victory', kind: 'sfx' },
  { key: 'defeat', label: 'Stinger: Defeat Elegy', kind: 'sfx' },
  { key: 'fire', label: 'Spell: Fire', kind: 'sfx' },
  { key: 'ice', label: 'Spell: Frost', kind: 'sfx' },
  { key: 'lightning', label: 'Spell: Lightning', kind: 'sfx' },
  { key: 'heal', label: 'Spell: Healing Chime', kind: 'sfx' },
  { key: 'shield', label: 'Spell: Ward Shield', kind: 'sfx' },
  { key: 'buff', label: 'Spell: Empower', kind: 'sfx' },
  { key: 'poison', label: 'Spell: Venom', kind: 'sfx' },
  { key: 'curse', label: 'Spell: Shadow Curse', kind: 'sfx' },
  { key: 'arcane', label: 'Spell: Arcane Pulse', kind: 'sfx' },
];

export const BUILTIN_AMBIENT_DESCRIPTORS: ReadonlyArray<BuiltinSoundDescriptor> = [
  { key: 'woodland_breeze', label: 'Ambient: Woodland Breeze', kind: 'ambient' },
  { key: 'cavern_drips', label: 'Ambient: Cavern Drips', kind: 'ambient' },
  { key: 'castle_echoes', label: 'Ambient: Castle Echoes', kind: 'ambient' },
  { key: 'hearth_fire', label: 'Ambient: Hearth Embers', kind: 'ambient' },
  { key: 'arid_wind', label: 'Ambient: Desert Wind', kind: 'ambient' },
  { key: 'alpine_gale', label: 'Ambient: Highland Wind', kind: 'ambient' },
  { key: 'marsh_night', label: 'Ambient: Misty Marsh', kind: 'ambient' },
  { key: 'arctic_wind', label: 'Ambient: Frost Wind', kind: 'ambient' },
];

export const ALL_BUILTIN_SOUND_DESCRIPTORS: ReadonlyArray<BuiltinSoundDescriptor> = [
  ...BUILTIN_SFX_DESCRIPTORS,
  ...BUILTIN_AMBIENT_DESCRIPTORS,
];

function createSeededRandom(seedInput: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedInput.length; i++) {
    h ^= seedInput.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addTone(
  buf: Float32Array,
  sampleRate: number,
  opts: {
    startSec: number;
    durationSec: number;
    startFreq: number;
    endFreq?: number;
    gain: number;
    wave?: 'sine' | 'triangle';
    attackSec?: number;
  }
): void {
  const startIdx = Math.max(0, Math.floor(opts.startSec * sampleRate));
  const length = Math.max(1, Math.floor(opts.durationSec * sampleRate));
  const endIdx = Math.min(buf.length, startIdx + length);
  const attack = Math.max(0.002, opts.attackSec ?? 0.008);
  const endFreq = opts.endFreq ?? opts.startFreq;
  const wave = opts.wave ?? 'sine';

  let phase = 0;
  for (let i = startIdx; i < endIdx; i++) {
    const tSec = (i - startIdx) / sampleRate;
    const progress = (i - startIdx) / Math.max(1, length - 1);
    const freq = opts.startFreq * Math.pow(endFreq / Math.max(20, opts.startFreq), progress);
    phase += (2 * Math.PI * freq) / sampleRate;

    const env =
      tSec < attack
        ? tSec / attack
        : Math.pow(Math.max(0.0001, 1 - (tSec - attack) / Math.max(0.005, opts.durationSec - attack)), 1.7);

    const raw =
      wave === 'triangle'
        ? (2 / Math.PI) * Math.asin(Math.sin(phase))
        : Math.sin(phase);
    buf[i] += raw * env * opts.gain;
  }
}

function addFilteredNoise(
  buf: Float32Array,
  sampleRate: number,
  opts: {
    startSec: number;
    durationSec: number;
    gain: number;
    smoothing?: number; // 0..0.98 higher = deeper lowpass
    attackSec?: number;
    rand: () => number;
    bellEnvelope?: boolean;
  }
): void {
  const startIdx = Math.max(0, Math.floor(opts.startSec * sampleRate));
  const length = Math.max(1, Math.floor(opts.durationSec * sampleRate));
  const endIdx = Math.min(buf.length, startIdx + length);
  const smooth = Math.max(0, Math.min(0.985, opts.smoothing ?? 0.7));
  const attack = Math.max(0.003, opts.attackSec ?? 0.01);

  let prev = 0;
  for (let i = startIdx; i < endIdx; i++) {
    const tSec = (i - startIdx) / sampleRate;
    const progress = (i - startIdx) / Math.max(1, length - 1);
    const white = opts.rand() * 2 - 1;
    prev = prev * smooth + white * (1 - smooth);

    const env = opts.bellEnvelope
      ? Math.sin(Math.PI * progress)
      : tSec < attack
      ? tSec / attack
      : Math.pow(Math.max(0.0001, 1 - progress), 1.6);

    buf[i] += prev * env * opts.gain;
  }
}

/**
 * Encodes a mono Float32Array [-1, 1] into a standard 16-bit PCM RIFF/WAVE Uint8Array.
 */
export function encodePcmToWav(samples: Float32Array, sampleRate = 22050): Uint8Array {
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const dataByteLength = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    view.setInt16(offset, int16, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

/**
 * Synthesizes any built-in UI SFX, spell SFX, or ambient soundscape cue into a real WAV file.
 */
export function synthesizeBuiltInSoundWav(
  key: string,
  sampleRate = 22050
): { bytes: Uint8Array; mimeType: 'audio/wav'; durationSec: number } {
  const rand = createSeededRandom(`dungeon_agent_sound_${key}`);
  const isAmbient = BUILTIN_AMBIENT_DESCRIPTORS.some((d) => d.key === key);
  const isLongStinger =
    key === 'catastrophe' ||
    key === 'level_up' ||
    key === 'quest_complete' ||
    key === 'victory' ||
    key === 'defeat';
  const durationSec = isAmbient
    ? 2.4
    : isLongStinger
    ? 1.35
    : key === 'click'
    ? 0.1
    : key === 'success' || key === 'heal' || key === 'quest_accept' || key === 'discovery'
    ? 0.72
    : 0.48;
  const buf = new Float32Array(Math.floor(sampleRate * durationSec));

  switch (key) {
    case 'click':
      // Warm carved-wood & parchment tap
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.022, gain: 0.34, smoothing: 0.42, rand });
      addTone(buf, sampleRate, { startSec: 0, durationSec: 0.042, startFreq: 620, endFreq: 290, gain: 0.28, wave: 'triangle', attackSec: 0.002 });
      addTone(buf, sampleRate, { startSec: 0.004, durationSec: 0.035, startFreq: 1240, endFreq: 860, gain: 0.11, attackSec: 0.002 });
      break;
    case 'success':
      // Warm harp + brass triad bloom (D major)
      [587.33, 739.99, 880.0, 1174.66].forEach((freq, i) => {
        addTone(buf, sampleRate, { startSec: i * 0.062, durationSec: 0.42, startFreq: freq, endFreq: freq * 1.003, gain: 0.24 - i * 0.02, wave: 'triangle', attackSec: 0.008 });
        addTone(buf, sampleRate, { startSec: i * 0.062, durationSec: 0.3, startFreq: freq * 2, gain: 0.06, attackSec: 0.006 });
      });
      break;
    case 'error':
      // Muted hollow wooden knock (two descending thuds, never harsh buzzer)
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.035, gain: 0.25, smoothing: 0.78, rand });
      addTone(buf, sampleRate, { startSec: 0, durationSec: 0.13, startFreq: 196, endFreq: 138, gain: 0.34, wave: 'triangle' });
      addTone(buf, sampleRate, { startSec: 0.095, durationSec: 0.18, startFreq: 146.83, endFreq: 98, gain: 0.32, wave: 'triangle' });
      break;
    case 'reset':
      // Crisp 4-card deck riffle shuffle
      [0, 0.042, 0.084, 0.128].forEach((t, idx) => {
        addFilteredNoise(buf, sampleRate, { startSec: t, durationSec: 0.055, gain: 0.34 + idx * 0.03, smoothing: 0.48, rand });
        addTone(buf, sampleRate, { startSec: t, durationSec: 0.03, startFreq: 380 + idx * 65, endFreq: 240, gain: 0.12, wave: 'triangle' });
      });
      break;
    case 'equip':
      // Leather strap cinch + forged iron clasp ring
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.075, gain: 0.42, smoothing: 0.82, rand });
      addTone(buf, sampleRate, { startSec: 0.025, durationSec: 0.14, startFreq: 980, endFreq: 840, gain: 0.22, wave: 'triangle' });
      addTone(buf, sampleRate, { startSec: 0.045, durationSec: 0.22, startFreq: 1480, endFreq: 1440, gain: 0.16 });
      addTone(buf, sampleRate, { startSec: 0.05, durationSec: 0.18, startFreq: 2210, gain: 0.09 });
      break;
    case 'clash':
      // Forged steel partials + weighty low impact thump
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.11, gain: 0.48, smoothing: 0.24, rand });
      addTone(buf, sampleRate, { startSec: 0, durationSec: 0.22, startFreq: 148, endFreq: 46, gain: 0.54 });
      addTone(buf, sampleRate, { startSec: 0.005, durationSec: 0.22, startFreq: 1180, endFreq: 1090, gain: 0.22, wave: 'triangle' });
      addTone(buf, sampleRate, { startSec: 0.005, durationSec: 0.26, startFreq: 1735, endFreq: 1690, gain: 0.16 });
      addTone(buf, sampleRate, { startSec: 0.008, durationSec: 0.19, startFreq: 2640, gain: 0.1 });
      break;
    case 'hurt':
      // Deep visceral body thud + leather/mail crunch
      addTone(buf, sampleRate, { startSec: 0, durationSec: 0.24, startFreq: 128, endFreq: 36, gain: 0.64 });
      addTone(buf, sampleRate, { startSec: 0.015, durationSec: 0.16, startFreq: 240, endFreq: 84, gain: 0.26, wave: 'triangle' });
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.19, gain: 0.48, smoothing: 0.84, rand });
      break;
    case 'miss':
      // Formant sweeping blade air whoosh
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.24, gain: 0.44, smoothing: 0.58, bellEnvelope: true, rand });
      addTone(buf, sampleRate, { startSec: 0.03, durationSec: 0.18, startFreq: 420, endFreq: 185, gain: 0.14 });
      break;
    case 'card_swipe':
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.13, gain: 0.36, smoothing: 0.44, bellEnvelope: true, rand });
      addTone(buf, sampleRate, { startSec: 0.01, durationSec: 0.09, startFreq: 460, endFreq: 280, gain: 0.14, wave: 'triangle' });
      break;
    case 'coin':
      [0, 0.065].forEach((t, i) => {
        addTone(buf, sampleRate, { startSec: t, durationSec: 0.22, startFreq: i === 0 ? 2349 : 2793, gain: 0.22 });
        addTone(buf, sampleRate, { startSec: t, durationSec: 0.18, startFreq: i === 0 ? 3520 : 4186, gain: 0.12 });
      });
      break;
    case 'dice':
      [0, 0.055, 0.115, 0.19, 0.28].forEach((t, i) => {
        const dec = 1 - i * 0.14;
        addFilteredNoise(buf, sampleRate, { startSec: t, durationSec: 0.03, gain: 0.34 * dec, smoothing: 0.38, rand });
        addTone(buf, sampleRate, { startSec: t, durationSec: 0.04, startFreq: 520 + (i % 3) * 110, endFreq: 260, gain: 0.22 * dec, wave: 'triangle' });
      });
      break;
    case 'page_turn':
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.18, gain: 0.32, smoothing: 0.52, bellEnvelope: true, rand });
      break;
    case 'quest_accept':
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.11, gain: 0.22, smoothing: 0.56, bellEnvelope: true, rand });
      [293.66, 440.0, 587.33].forEach((freq, i) =>
        addTone(buf, sampleRate, { startSec: 0.04 + i * 0.07, durationSec: 0.48, startFreq: freq, gain: 0.24, wave: 'triangle', attackSec: 0.025 })
      );
      break;
    case 'quest_complete':
      [293.66, 369.99, 440.0, 587.33, 739.99].forEach((freq, i) =>
        addTone(buf, sampleRate, { startSec: i * 0.075, durationSec: 0.78, startFreq: freq, gain: 0.22, wave: 'triangle', attackSec: 0.02 })
      );
      break;
    case 'level_up':
      [293.66, 369.99, 440.0, 587.33, 880.0, 1174.66].forEach((freq, i) => {
        addTone(buf, sampleRate, { startSec: i * 0.08, durationSec: 0.65, startFreq: freq, gain: 0.22, wave: 'triangle', attackSec: 0.015 });
        addTone(buf, sampleRate, { startSec: i * 0.08, durationSec: 0.45, startFreq: freq * 2, gain: 0.07 });
      });
      break;
    case 'catastrophe':
      // Deep funeral iron bell + low brass war-horn + ash rumble
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 1.25, gain: 0.42, smoothing: 0.94, bellEnvelope: true, rand });
      addTone(buf, sampleRate, { startSec: 0, durationSec: 1.2, startFreq: 98.0, endFreq: 73.42, gain: 0.42, wave: 'triangle', attackSec: 0.04 });
      addTone(buf, sampleRate, { startSec: 0.02, durationSec: 1.15, startFreq: 196.0, endFreq: 194.5, gain: 0.24, attackSec: 0.01 });
      addTone(buf, sampleRate, { startSec: 0.02, durationSec: 0.95, startFreq: 233.08, endFreq: 230.0, gain: 0.18, attackSec: 0.015 });
      break;
    case 'discovery':
      [440.0, 587.33, 659.25, 880.0].forEach((freq, i) =>
        addTone(buf, sampleRate, { startSec: i * 0.055, durationSec: 0.46, startFreq: freq, gain: 0.2, attackSec: 0.012 })
      );
      break;
    case 'victory':
      [293.66, 440.0, 587.33, 739.99, 880.0].forEach((freq, i) =>
        addTone(buf, sampleRate, { startSec: i * 0.09, durationSec: 0.85, startFreq: freq, gain: 0.23, wave: 'triangle', attackSec: 0.02 })
      );
      break;
    case 'defeat':
      [293.66, 261.63, 220.0, 174.61].forEach((freq, i) =>
        addTone(buf, sampleRate, { startSec: i * 0.18, durationSec: 0.65, startFreq: freq, endFreq: freq * 0.985, gain: 0.25, wave: 'triangle', attackSec: 0.03 })
      );
      break;
    case 'fire':
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.44, gain: 0.65, smoothing: 0.84, bellEnvelope: true, rand });
      addTone(buf, sampleRate, { startSec: 0, durationSec: 0.28, startFreq: 160, endFreq: 75, gain: 0.24 });
      break;
    case 'ice':
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.18, gain: 0.3, smoothing: 0.15, rand });
      [1567.98, 2093.0, 2637.02].forEach((freq, i) =>
        addTone(buf, sampleRate, { startSec: i * 0.035, durationSec: 0.3, startFreq: freq, endFreq: freq * 0.99, gain: 0.2 })
      );
      break;
    case 'lightning':
      [0, 0.04, 0.08].forEach((t) =>
        addFilteredNoise(buf, sampleRate, { startSec: t, durationSec: 0.055, gain: 0.65, smoothing: 0.2, rand })
      );
      addFilteredNoise(buf, sampleRate, { startSec: 0.06, durationSec: 0.4, gain: 0.55, smoothing: 0.92, rand });
      break;
    case 'heal':
      [392.0, 493.88, 587.33, 783.99].forEach((freq, i) =>
        addTone(buf, sampleRate, { startSec: i * 0.06, durationSec: 0.42, startFreq: freq, endFreq: freq * 1.008, gain: 0.22 })
      );
      break;
    case 'shield':
      addTone(buf, sampleRate, { startSec: 0, durationSec: 0.26, startFreq: 165, endFreq: 110, gain: 0.38 });
      [523.25, 783.99].forEach((freq) =>
        addTone(buf, sampleRate, { startSec: 0.02, durationSec: 0.34, startFreq: freq, gain: 0.2, wave: 'triangle' })
      );
      break;
    case 'buff':
      [293.66, 440.0, 587.33].forEach((freq, i) =>
        addTone(buf, sampleRate, { startSec: i * 0.045, durationSec: 0.35, startFreq: freq * 0.95, endFreq: freq, gain: 0.22, wave: 'triangle' })
      );
      break;
    case 'poison':
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.32, gain: 0.44, smoothing: 0.48, rand });
      addTone(buf, sampleRate, { startSec: 0.04, durationSec: 0.24, startFreq: 340, endFreq: 210, gain: 0.22 });
      break;
    case 'curse':
      addTone(buf, sampleRate, { startSec: 0, durationSec: 0.42, startFreq: 311.13, endFreq: 207.65, gain: 0.28 });
      addTone(buf, sampleRate, { startSec: 0.04, durationSec: 0.38, startFreq: 220.0, endFreq: 146.83, gain: 0.24, wave: 'triangle' });
      break;
    case 'woodland_breeze':
      addFilteredNoise(buf, sampleRate, { startSec: 0.05, durationSec: 2.2, gain: 0.38, smoothing: 0.84, bellEnvelope: true, rand });
      addTone(buf, sampleRate, { startSec: 0.65, durationSec: 0.11, startFreq: 1760, endFreq: 1980, gain: 0.12 });
      addTone(buf, sampleRate, { startSec: 0.82, durationSec: 0.11, startFreq: 2040, endFreq: 2250, gain: 0.1 });
      break;
    case 'cavern_drips':
      addFilteredNoise(buf, sampleRate, { startSec: 0.1, durationSec: 2.1, gain: 0.32, smoothing: 0.94, bellEnvelope: true, rand });
      [0.3, 0.48, 0.72, 1.45, 1.65].forEach((t, idx) =>
        addTone(buf, sampleRate, {
          startSec: t,
          durationSec: 0.11,
          startFreq: idx < 3 ? 740 : 880,
          endFreq: idx < 3 ? 1080 : 1240,
          gain: idx === 0 || idx === 3 ? 0.25 : 0.1,
        })
      );
      break;
    case 'castle_echoes':
      addFilteredNoise(buf, sampleRate, { startSec: 0.05, durationSec: 2.2, gain: 0.35, smoothing: 0.92, bellEnvelope: true, rand });
      addTone(buf, sampleRate, { startSec: 0.4, durationSec: 1.7, startFreq: 392.0, endFreq: 390.0, gain: 0.14, attackSec: 0.06 });
      break;
    case 'hearth_fire':
      addFilteredNoise(buf, sampleRate, { startSec: 0.05, durationSec: 2.2, gain: 0.42, smoothing: 0.9, bellEnvelope: true, rand });
      [0.25, 0.58, 0.92, 1.32, 1.68, 1.94].forEach((t) =>
        addFilteredNoise(buf, sampleRate, { startSec: t, durationSec: 0.032, gain: 0.35, smoothing: 0.25, rand })
      );
      break;
    case 'arid_wind':
    case 'alpine_gale':
      addFilteredNoise(buf, sampleRate, { startSec: 0.05, durationSec: 2.25, gain: 0.48, smoothing: key === 'alpine_gale' ? 0.78 : 0.85, bellEnvelope: true, rand });
      break;
    case 'marsh_night':
      addFilteredNoise(buf, sampleRate, { startSec: 0.05, durationSec: 2.2, gain: 0.28, smoothing: 0.88, bellEnvelope: true, rand });
      [0.35, 0.48, 0.61, 1.4, 1.53].forEach((t) =>
        addTone(buf, sampleRate, { startSec: t, durationSec: 0.06, startFreq: 3100, endFreq: 2850, gain: 0.09 })
      );
      break;
    case 'arctic_wind':
      addFilteredNoise(buf, sampleRate, { startSec: 0.05, durationSec: 2.25, gain: 0.36, smoothing: 0.72, bellEnvelope: true, rand });
      addTone(buf, sampleRate, { startSec: 0.55, durationSec: 1.2, startFreq: 1174.66, endFreq: 1170, gain: 0.08, attackSec: 0.08 });
      break;
    case 'arcane':
    default:
      addFilteredNoise(buf, sampleRate, { startSec: 0, durationSec: 0.24, gain: 0.36, smoothing: 0.6, bellEnvelope: true, rand });
      addTone(buf, sampleRate, { startSec: 0.02, durationSec: 0.28, startFreq: 659.25, endFreq: 987.77, gain: 0.24 });
      break;
  }

  // Soft-clip normalize so zero harsh digital clipping occurs
  let peak = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    if (a > peak) peak = a;
  }
  if (peak > 0.92) {
    const scale = 0.92 / peak;
    for (let i = 0; i < buf.length; i++) buf[i] *= scale;
  }

  return {
    bytes: encodePcmToWav(buf, sampleRate),
    mimeType: 'audio/wav',
    durationSec,
  };
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function bytesToDataUrl(bytes: Uint8Array, mimeType: string): string {
  return `data:${mimeType};base64,${bytesToBase64(bytes)}`;
}

export function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; mimeType: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return null;
  }
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return null;
  const header = dataUrl.slice(5, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const isBase64 = header.includes(';base64');
  const mimeType = header.split(';')[0] || 'application/octet-stream';

  try {
    if (isBase64) {
      return { bytes: base64ToBytes(body), mimeType };
    }
    const decoded = decodeURIComponent(body);
    const encoder = new TextEncoder();
    return { bytes: encoder.encode(decoded), mimeType };
  } catch {
    return null;
  }
}
