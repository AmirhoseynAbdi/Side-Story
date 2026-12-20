import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLOR_THEMES,
  DEFAULT_COLOR_THEME,
  computeContrastRatio,
  resolveColorTheme,
} from './themeService';

const EXPECTED_STUDY_STOPS: Record<string, string[]> = {
  horizon: ['#D9D9D9', '#EF8A6C', '#1E92FF', '#B8DCFE'],
  sorbet: ['#CF7C95', '#F6B86F', '#EA587F', '#957EF3'],
  aurora: ['#EB84F8', '#8558D7', '#59D07F', '#A5FAD6'],
  blossom: ['#FF9B9A', '#FFDECC', '#FEF597', '#D898CA'],
  opal: ['#FF9B9A', '#F6C46B', '#B88DEB', '#8CB2F8'],
  synthwave: ['#9A9AFF', '#DF0FFF', '#FF3EA8', '#EBF88C'],
  afterglow: ['#1653B8', '#4A70C1', '#7289C6', '#E26C29'],
  ember: ['#34317B', '#D64406', '#E79A6B', '#FD9950'],
  supernova: ['#FFCA7C', '#8381FF', '#F90021', '#000B21'],
  riviera: ['#FFF2DF', '#FBFF81', '#3EFFF9', '#0008ED'],
};

const EXPECTED_GAME_IDS = [
  'hyrule',
  'midgar',
  'bonfire',
  'phantom',
  'hollow',
  'underworld',
  'cybercity',
  'pipboy',
  'gameboy',
  'stardew',
];

test('COLOR_THEMES includes Classic, 10 game-inspired palettes, and all 10 gradient study palettes with exact reference hex stops', () => {
  assert.equal(COLOR_THEMES.length, 21);
  assert.equal(resolveColorTheme(undefined).id, DEFAULT_COLOR_THEME);
  assert.equal(resolveColorTheme('unknown-id').id, DEFAULT_COLOR_THEME);

  const gameThemes = COLOR_THEMES.filter((t) => t.category === 'game');
  assert.deepEqual(
    gameThemes.map((t) => t.id),
    EXPECTED_GAME_IDS
  );
  for (const theme of gameThemes) {
    assert.equal(theme.stops.length, 4);
    assert.ok(theme.badge && theme.badge.length > 0, `Game theme "${theme.id}" should have a badge`);
    assert.ok(theme.mode === 'light' || theme.mode === 'dark');
    assert.ok(theme.previewGradientCss.length > 20);
    assert.ok(theme.stageBackdropCss.length > 20);
  }

  for (const [id, expectedHexes] of Object.entries(EXPECTED_STUDY_STOPS)) {
    const theme = resolveColorTheme(id);
    assert.equal(theme.id, id);
    assert.deepEqual(
      theme.stops.map((s) => s.hex.toUpperCase()),
      expectedHexes,
      `Theme "${id}" must match all 4 reference hex stops`
    );
    assert.ok(theme.previewGradientCss.includes(expectedHexes[0]));
    assert.ok(theme.stageBackdropCss.length > 20);
  }
});

test('every color theme satisfies WCAG AA contrast (>= 4.5:1) for primary ink, secondary ink, accent on surfaces, and on-accent CTA text', () => {
  for (const theme of COLOR_THEMES) {
    const t = theme.tokens;
    const inkOnCanvas = computeContrastRatio(t.ink, t.canvas);
    const inkOnSurface = computeContrastRatio(t.ink, t.surface);
    const inkOnElevated = computeContrastRatio(t.ink, t.elevated);
    const secondaryOnSurface = computeContrastRatio(t.inkSecondary, t.surface);
    const accentOnSurface = computeContrastRatio(t.accent, t.surface);
    const onAccentOnAccent = computeContrastRatio(t.onAccent, t.accent);

    assert.ok(
      inkOnCanvas >= 7,
      `${theme.id}: ink on canvas contrast ${inkOnCanvas.toFixed(2)} < 7`
    );
    assert.ok(
      inkOnSurface >= 7,
      `${theme.id}: ink on surface contrast ${inkOnSurface.toFixed(2)} < 7`
    );
    assert.ok(
      inkOnElevated >= 6,
      `${theme.id}: ink on elevated contrast ${inkOnElevated.toFixed(2)} < 6`
    );
    assert.ok(
      secondaryOnSurface >= 4.5,
      `${theme.id}: secondary ink on surface contrast ${secondaryOnSurface.toFixed(2)} < 4.5`
    );
    assert.ok(
      accentOnSurface >= 4.5,
      `${theme.id}: accent on surface contrast ${accentOnSurface.toFixed(2)} < 4.5`
    );
    assert.ok(
      onAccentOnAccent >= 4.5,
      `${theme.id}: onAccent on accent contrast ${onAccentOnAccent.toFixed(2)} < 4.5`
    );
  }
});
