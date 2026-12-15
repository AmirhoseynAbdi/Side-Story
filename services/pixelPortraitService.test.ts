import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildPixelPortraitSvgRaw,
  makePixelPortraitSvg,
  PixelBeard,
  PixelEmblem,
  PixelExpression,
  PixelHeadgear,
  PixelProp,
} from './pixelPortraitService';
import { assetService, GENERATED_ASSETS } from './assetService';
import { INITIAL_AGENTS } from '../static/agentData';

const BASE_PALETTE = {
  title: 'TEST HERO',
  skinLit: '#e8c49e',
  skinMid: '#c79e76',
  skinDark: '#8f6948',
  hairLit: '#785a3a',
  hairDark: '#3f2c1b',
  eyeColor: '#60a5fa',
  cloakLit: '#4338ca',
  cloakMid: '#312e81',
  cloakDark: '#1e1b4b',
  accentLit: '#dfb563',
  accentDark: '#8c6626',
};

test('buildPixelPortraitSvgRaw emits strictly integer-grid crispEdges rects with dark silhouette outline across all variants', () => {
  const headgears: PixelHeadgear[] = [
    'hood',
    'helm',
    'coif',
    'hat',
    'tricorn',
    'turban',
    'circlet',
    'cowl',
    'wraith',
    'none',
  ];
  const beards: PixelBeard[] = ['short', 'long', 'mask', 'none'];
  const emblems: PixelEmblem[] = ['sun', 'clasp', 'scarf', 'rune', 'pauldron', 'ember', 'sash'];
  const props: PixelProp[] = [
    'scroll',
    'book',
    'potion',
    'sword',
    'torch',
    'cutlass',
    'hammer',
    'staff',
    'lantern',
    'dagger',
    'none',
  ];
  const expressions: PixelExpression[] = ['stern', 'calm', 'smirk', 'grim'];

  const maxVariants = Math.max(headgears.length, props.length);
  for (let i = 0; i < maxVariants; i++) {
    const svg = buildPixelPortraitSvgRaw({
      ...BASE_PALETTE,
      headgear: headgears[i % headgears.length],
      beard: beards[i % beards.length],
      emblem: emblems[i % emblems.length],
      prop: props[i % props.length],
      expression: expressions[i % expressions.length],
      scar: i % 2 === 0,
    });

    assert.ok(svg.includes('shape-rendering="crispEdges"'), 'Expected crispEdges rendering');
    assert.ok(svg.includes('<rect '), 'Expected integer pixel <rect> elements');
    assert.ok(svg.includes('#0c0806'), 'Expected dark 1px silhouette outline');
    assert.ok(!svg.includes('<polygon'), 'Must not contain non-pixel <polygon> geometry');
    assert.ok(!svg.includes('<path'), 'Must not contain vector <path> geometry');
    assert.ok(!svg.includes('<circle'), 'Must not contain smooth <circle> geometry');
    assert.ok(!svg.includes('<ellipse'), 'Must not contain smooth <ellipse> geometry');
  }

  const dataUri = makePixelPortraitSvg({ ...BASE_PALETTE, headgear: 'tricorn', prop: 'cutlass' });
  assert.ok(dataUri.startsWith('data:image/svg+xml;utf8,'));
});

test('all preset portraits, GENERATED_ASSETS, and INITIAL_AGENTS resolve to consistent pixel-art PNGs or grid-locked pixel SVGs', () => {
  assetService.setPackAssetTheme('default');
  const publicRoot = path.resolve(process.cwd(), 'public');

  // 1. Verify no stale tymeria_*.jpg assets remain in GENERATED_ASSETS
  for (const [key, url] of Object.entries(GENERATED_ASSETS)) {
    assert.ok(
      !url.endsWith('.jpg') && !url.includes('tymeria_'),
      `GENERATED_ASSETS.${key} should not reference legacy .jpg asset: "${url}"`
    );
    if (url.startsWith('/assets/')) {
      const diskPath = path.join(publicRoot, url.replace(/^\//, ''));
      assert.ok(
        fs.existsSync(diskPath),
        `Expected pixel-art PNG for GENERATED_ASSETS.${key} to exist on disk at ${diskPath}`
      );
      assert.ok(url.endsWith('.png'), `Expected PNG sprite for GENERATED_ASSETS.${key}, got "${url}"`);
    }
  }

  // 2. Verify every preset portrait and every character in INITIAL_AGENTS resolves cleanly
  const iconKeys = new Set<string>([
    ...assetService.getPresetPortraits().map((p) => p.value),
    ...Object.values(INITIAL_AGENTS).map((a) => a.icon),
    'prologue_renn.png',
    'prologue_linnea.png',
    'prologue_moss.png',
    'prologue_refugee.png',
    'prologue_orin.png',
    'prologue_outrider.png',
    'default.png',
  ]);

  for (const iconKey of iconKeys) {
    const resolved = assetService.getAvatarUrl(iconKey);
    assert.ok(resolved.length > 0, `Portrait "${iconKey}" resolved to empty string`);

    if (resolved.startsWith('/assets/')) {
      assert.ok(resolved.endsWith('.png'), `Raster portrait "${iconKey}" should be .png, got "${resolved}"`);
      const diskPath = path.join(publicRoot, resolved.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `Raster portrait "${iconKey}" missing on disk: ${diskPath}`);
    } else if (resolved.startsWith('data:image/svg+xml')) {
      const decoded = decodeURIComponent(resolved);
      assert.ok(
        decoded.includes('shape-rendering="crispEdges"'),
        `SVG portrait "${iconKey}" must declare shape-rendering="crispEdges"`
      );
      assert.ok(
        decoded.includes('<rect '),
        `SVG portrait "${iconKey}" must render pixels with <rect>`
      );
      assert.ok(
        !decoded.includes('<polygon') && !decoded.includes('<path') && !decoded.includes('<circle'),
        `SVG portrait "${iconKey}" must not contain low-poly polygons or smooth vector primitives`
      );
    } else {
      assert.fail(`Unexpected avatar URL format for "${iconKey}": ${resolved}`);
    }
  }
});
