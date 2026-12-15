import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AdaptiveMusicEngine,
  MUSIC_THEMES,
  MUSIC_THEME_LIST,
  MusicThemeId,
  resolveMusicTheme,
} from './musicEngine';
import { synthesizeBuiltInSoundWav } from './wavSynthService';
import { UiSoundKey } from './audioService';

test('all 6 adaptive dark-fantasy music themes have valid composition metadata', () => {
  const expectedIds: MusicThemeId[] = [
    'menu_chronicles',
    'explore_wilds',
    'settlement_hearth',
    'citadel_intrigue',
    'shadow_ruins',
    'combat_war',
  ];

  assert.equal(MUSIC_THEME_LIST.length, expectedIds.length);
  expectedIds.forEach((id) => {
    const meta = MUSIC_THEMES[id];
    assert.ok(meta, `Missing theme metadata for ${id}`);
    assert.equal(meta.id, id);
    assert.ok(meta.title.trim().length > 0);
    assert.ok(meta.shortLabel.trim().length > 0);
    assert.ok(meta.bpm >= 55 && meta.bpm <= 140, `Unexpected BPM ${meta.bpm} for ${id}`);
    assert.ok(meta.bars >= 4 && meta.bars <= 16, `Unexpected bars ${meta.bars} for ${id}`);
  });
});

test('resolveMusicTheme maps menu, combat, scorched ruins, and biomes accurately', () => {
  assert.equal(resolveMusicTheme({ isMenu: true, isCombatOpen: true }), 'menu_chronicles');
  assert.equal(resolveMusicTheme({ isCombatOpen: true, environmentTheme: 'town' }), 'combat_war');
  assert.equal(
    resolveMusicTheme({ isLocationDestroyed: true, environmentTheme: 'castle', locationName: 'Valenhold' }),
    'shadow_ruins'
  );
  assert.equal(resolveMusicTheme({ environmentTheme: 'castle' }), 'citadel_intrigue');
  assert.equal(resolveMusicTheme({ environmentTheme: 'town' }), 'settlement_hearth');
  assert.equal(resolveMusicTheme({ environmentTheme: 'dungeon' }), 'shadow_ruins');
  assert.equal(resolveMusicTheme({ environmentTheme: 'swamp' }), 'shadow_ruins');
  assert.equal(resolveMusicTheme({ environmentTheme: 'forest' }), 'explore_wilds');
  assert.equal(resolveMusicTheme({ environmentTheme: 'mountain' }), 'explore_wilds');
  assert.equal(resolveMusicTheme({ locationName: 'Ashveil Crypt' }), 'shadow_ruins');
});

test('AdaptiveMusicEngine manages volume, mute, theme selection, and suppression safely without AudioContext', () => {
  const engine = new AdaptiveMusicEngine();
  engine.syncSettings({
    isMuted: false,
    isMusicMuted: false,
    masterVolume: 80,
    musicVolume: 75,
  });

  const before = engine.getSnapshot();
  assert.equal(before.isMuted, false);
  assert.ok(Math.abs(before.effectiveVolume - 0.444) < 0.001);

  engine.setTheme('citadel_intrigue');
  assert.equal(engine.getSnapshot().activeTheme, 'citadel_intrigue');
  assert.equal(engine.getSnapshot().activeThemeMeta?.title, 'Crown & Conspiracy');

  engine.setSuppressed(true);
  assert.equal(engine.getSnapshot().isSuppressed, true);

  engine.syncSettings({ isMusicMuted: true });
  assert.equal(engine.getSnapshot().isMuted, true);

  engine.stop();
  assert.equal(engine.getSnapshot().isPlaying, false);
});

test('upgraded RPG foley and musical stingers synthesize valid RIFF/WAVE buffers', () => {
  const keys: UiSoundKey[] = [
    'click',
    'success',
    'error',
    'reset',
    'equip',
    'clash',
    'hurt',
    'miss',
    'card_swipe',
    'coin',
    'dice',
    'page_turn',
    'quest_accept',
    'quest_complete',
    'level_up',
    'catastrophe',
    'discovery',
    'victory',
    'defeat',
  ];

  keys.forEach((key) => {
    const result = synthesizeBuiltInSoundWav(key, 22050);
    const wav = result.bytes;
    assert.ok(wav.byteLength > 1000, `Expected ${key} WAV > 1000 bytes, got ${wav.byteLength}`);
    const header = String.fromCharCode(wav[0], wav[1], wav[2], wav[3]);
    const wave = String.fromCharCode(wav[8], wav[9], wav[10], wav[11]);
    assert.equal(header, 'RIFF', `Invalid RIFF header for ${key}`);
    assert.equal(wave, 'WAVE', `Invalid WAVE header for ${key}`);
  });
});
