/**
 * True 16-Bit Dark-Fantasy Pixel Art Character Portrait Sprite Engine.
 *
 * Renders waist-up RPG character portraits on a crisp 40x40 integer pixel grid
 * using ONLY integer-aligned `<rect>` pixels (`shape-rendering="crispEdges"`),
 * automatic 1px dark silhouette outlines (#0c0806), 4-tone warm/shadow ramps,
 * checkerboard dithering, and iconic held RPG props so every secondary NPC,
 * prologue character, and ruins encounter matches the exact 16-bit pixel art
 * aesthetic of the main cast (Eldric, Elara, Vane, Voss, Veyra, Cassian, Dagna).
 */

export type PixelHeadgear =
  | 'hood'
  | 'helm'
  | 'coif'
  | 'hat'
  | 'tricorn'
  | 'turban'
  | 'circlet'
  | 'cowl'
  | 'wraith'
  | 'none';

export type PixelBeard = 'short' | 'long' | 'mask' | 'none';

export type PixelEmblem =
  | 'sun'
  | 'clasp'
  | 'scarf'
  | 'rune'
  | 'pauldron'
  | 'ember'
  | 'sash';

export type PixelProp =
  | 'scroll'
  | 'book'
  | 'potion'
  | 'sword'
  | 'torch'
  | 'cutlass'
  | 'hammer'
  | 'staff'
  | 'lantern'
  | 'dagger'
  | 'none';

export type PixelExpression = 'stern' | 'calm' | 'smirk' | 'grim';

export interface PixelPortraitSpec {
  title: string;
  skinLit: string;
  skinMid: string;
  skinDark: string;
  hairLit: string;
  hairDark: string;
  eyeColor: string;
  cloakLit: string;
  cloakMid: string;
  cloakDark: string;
  accentLit: string;
  accentDark: string;
  headgear?: PixelHeadgear;
  beard?: PixelBeard;
  emblem?: PixelEmblem;
  prop?: PixelProp;
  expression?: PixelExpression;
  scar?: boolean;
}

const GRID_W = 40;
const GRID_H = 40;
const OUTLINE_COLOR = '#0c0806';

class PixelGrid {
  private cells: Array<Array<string | null>>;

  constructor(
    public readonly width = GRID_W,
    public readonly height = GRID_H
  ) {
    this.cells = Array.from({ length: height }, () =>
      Array.from({ length: width }, () => null)
    );
  }

  public px(x: number, y: number, color: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return;
    this.cells[iy][ix] = color;
  }

  public get(x: number, y: number): string | null {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return null;
    return this.cells[y][x];
  }

  public rect(x: number, y: number, w: number, h: number, color: string): void {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.px(x + dx, y + dy, color);
      }
    }
  }

  public ditherRect(
    x: number,
    y: number,
    w: number,
    h: number,
    colorA: string,
    colorB: string
  ): void {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.px(x + dx, y + dy, (dx + dy) % 2 === 0 ? colorA : colorB);
      }
    }
  }

  public hline(x: number, y: number, len: number, color: string): void {
    for (let i = 0; i < len; i++) this.px(x + i, y, color);
  }

  public vline(x: number, y: number, len: number, color: string): void {
    for (let i = 0; i < len; i++) this.px(x, y + i, color);
  }

  /**
   * Traces a crisp 1px dark silhouette outline around every opaque pixel touching transparency.
   * Leaves the very bottom row open so waist-up portraits sit cleanly flush on the card bottom.
   */
  public applySilhouetteOutline(outlineColor = OUTLINE_COLOR): void {
    const toOutline: Array<[number, number]> = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.cells[y][x] !== null) continue;
        const touchesOpaque =
          this.get(x - 1, y) !== null ||
          this.get(x + 1, y) !== null ||
          this.get(x, y - 1) !== null ||
          this.get(x, y + 1) !== null;
        if (touchesOpaque) {
          toOutline.push([x, y]);
        }
      }
    }
    for (const [x, y] of toOutline) {
      this.cells[y][x] = outlineColor;
    }
  }

  /**
   * Run-length encodes horizontal pixel runs into crisp integer `<rect>` elements.
   */
  public toSvgRects(): string {
    const rects: string[] = [];
    for (let y = 0; y < this.height; y++) {
      let x = 0;
      while (x < this.width) {
        const color = this.cells[y][x];
        if (!color) {
          x++;
          continue;
        }
        let run = 1;
        while (x + run < this.width && this.cells[y][x + run] === color) {
          run++;
        }
        rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${color}"/>`);
        x += run;
      }
    }
    return rects.join('');
  }
}

const svgDataUri = (svgContent: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svgContent.trim())}`;

/**
 * Generates a raw SVG string (integer-grid pixel art, zero polygons) for a character portrait.
 */
export function buildPixelPortraitSvgRaw(spec: PixelPortraitSpec): string {
  const {
    title,
    skinLit,
    skinMid,
    skinDark,
    hairLit,
    hairDark,
    eyeColor,
    cloakLit,
    cloakMid,
    cloakDark,
    accentLit,
    accentDark,
    headgear = 'none',
    beard = 'none',
    emblem = 'clasp',
    prop = 'none',
    expression = 'stern',
    scar = false,
  } = spec;

  const g = new PixelGrid(GRID_W, GRID_H);
  const cx = 20; // center X
  const isWraith = headgear === 'wraith';

  // --- 1. BACK HOOD / HAIR / CLOAK DRAPE ---
  if (headgear === 'hood' || headgear === 'cowl' || headgear === 'wraith') {
    g.hline(cx - 5, 5, 10, cloakLit);
    g.hline(cx - 6, 6, 12, cloakLit);
    g.rect(cx - 7, 7, 14, 4, cloakMid);
    g.rect(cx - 8, 11, 16, 11, cloakDark);
    // Lit left hood rim & top fold
    g.rect(cx - 7, 7, 4, 13, cloakLit);
    g.vline(cx - 8, 11, 10, cloakMid);
    g.rect(cx + 3, 7, 4, 13, cloakDark);
    g.vline(cx + 7, 11, 10, cloakDark);
    // Deep shadow cavity inside hood
    g.rect(cx - 5, 8, 10, 14, '#130c09');
  } else if (headgear === 'coif') {
    g.hline(cx - 5, 6, 10, cloakLit);
    g.rect(cx - 6, 7, 12, 16, cloakLit);
    g.rect(cx + 2, 7, 4, 16, cloakMid);
    g.vline(cx + 6, 10, 12, cloakDark);
    g.vline(cx - 7, 10, 12, cloakMid);
    g.rect(cx - 5, 9, 10, 12, '#1c1512');
  } else {
    // Hair volume behind head
    g.rect(cx - 6, 8, 12, 12, hairDark);
    g.rect(cx - 5, 7, 10, 11, hairLit);
    g.rect(cx + 2, 8, 4, 11, hairDark);
  }

  // --- 2. BROAD WAIST-UP TORSO, CLOAK & SHOULDERS (rows 22..39) ---
  // Outer shoulder/cloak cape
  g.hline(cx - 10, 23, 20, cloakMid);
  g.hline(cx - 12, 24, 24, cloakMid);
  g.hline(cx - 13, 25, 26, cloakMid);
  g.rect(cx - 14, 26, 28, 14, cloakDark);

  // Left lit cloak shoulder & drape folds
  g.rect(cx - 13, 25, 8, 15, cloakLit);
  g.ditherRect(cx - 14, 29, 4, 11, cloakLit, cloakMid);
  g.vline(cx - 14, 26, 14, cloakMid);
  g.rect(cx - 9, 25, 4, 15, cloakMid);

  // Right shaded cloak shoulder & drape folds
  g.rect(cx + 5, 25, 8, 15, cloakDark);
  g.ditherRect(cx + 9, 27, 4, 13, cloakMid, cloakDark);
  g.vline(cx + 13, 26, 14, '#120b09');

  // Inner tunic / doublet center chest
  g.rect(cx - 6, 24, 12, 16, cloakMid);
  g.rect(cx - 5, 25, 5, 15, cloakLit);
  g.rect(cx, 25, 6, 15, cloakDark);
  // Subtle tunic vertical folds
  g.vline(cx - 6, 25, 15, '#120b09');
  g.vline(cx + 6, 25, 15, '#120b09');

  // Waist belt & brass buckle (rows 35..37)
  g.rect(cx - 7, 35, 14, 3, '#2d1c12');
  g.hline(cx - 7, 35, 14, '#472c1c');
  g.rect(cx - 2, 35, 4, 3, accentLit);
  g.rect(cx - 1, 36, 2, 1, '#1a110c');

  // Collar / neckline trim
  g.hline(cx - 5, 23, 10, accentDark);
  g.hline(cx - 4, 24, 8, accentLit);
  g.hline(cx - 2, 25, 4, accentDark);

  // --- 3. NECK & FACE (rows 9..23) ---
  if (isWraith) {
    // Hollow spectral skull face inside hood
    g.rect(cx - 4, 11, 8, 10, '#140c0a');
    g.rect(cx - 3, 12, 6, 8, '#1f130f');
    // Glowing ember eyes
    g.rect(cx - 3, 14, 2, 2, eyeColor);
    g.rect(cx + 1, 14, 2, 2, eyeColor);
    g.px(cx - 3, 14, '#fff7ed');
    g.px(cx + 1, 14, '#fff7ed');
    // Hollow nose & grin
    g.px(cx, 17, '#0c0806');
    g.hline(cx - 2, 19, 5, accentLit);
    g.px(cx - 1, 19, '#0c0806');
    g.px(cx + 1, 19, '#0c0806');
  } else {
    // Neck with chin cast shadow
    g.rect(cx - 2, 21, 5, 4, skinDark);
    g.rect(cx - 2, 22, 3, 2, skinMid);

    // Ears
    if (headgear !== 'hood' && headgear !== 'cowl' && headgear !== 'coif') {
      g.rect(cx - 6, 14, 1, 3, skinMid);
      g.rect(cx + 5, 14, 1, 3, skinDark);
    }

    // Main head silhouette (10px wide, sculpted jaw)
    g.rect(cx - 5, 10, 10, 9, skinMid);
    g.rect(cx - 4, 19, 8, 2, skinMid);
    g.hline(cx - 2, 21, 4, skinDark);

    // Left-lit skin highlight planes & right cheek shadow (matching Eldric/Elara warm side-light)
    g.rect(cx - 4, 10, 5, 8, skinLit);
    g.rect(cx - 3, 18, 4, 2, skinLit);
    g.rect(cx + 2, 11, 3, 8, skinDark);
    g.px(cx + 3, 19, skinDark);
    g.px(cx - 4, 19, skinDark);

    // Subtle brow shadow & cheekbone depth
    g.hline(cx - 4, 13, 8, skinDark);
    g.px(cx - 4, 16, skinMid);
    g.px(cx + 3, 16, skinDark);

    // Crisp 16-bit eyes (row 14..15)
    g.hline(cx - 4, 13, 3, hairDark); // left brow
    g.hline(cx + 1, 13, 3, hairDark); // right brow
    g.rect(cx - 4, 14, 3, 2, '#140c09'); // left eye socket
    g.rect(cx + 1, 14, 3, 2, '#140c09'); // right eye socket
    g.px(cx - 4, 15, '#f5efe6'); // sclera
    g.px(cx + 1, 15, '#f5efe6');
    g.px(cx - 3, 15, eyeColor); // iris
    g.px(cx + 2, 15, eyeColor);
    g.px(cx - 3, 14, '#fef3c7'); // tiny catchlight

    // Nose bridge & tip shadow
    g.vline(cx - 1, 14, 3, skinLit);
    g.vline(cx, 15, 2, skinDark);
    g.px(cx - 1, 17, skinDark);

    // Mouth expression
    if (expression === 'smirk') {
      g.hline(cx - 2, 19, 3, skinDark);
      g.px(cx + 1, 18, skinDark);
    } else if (expression === 'grim') {
      g.hline(cx - 2, 19, 4, '#24140e');
      g.px(cx - 2, 20, skinDark);
      g.px(cx + 1, 20, skinDark);
    } else if (expression === 'calm') {
      g.hline(cx - 1, 19, 3, skinDark);
    } else {
      g.hline(cx - 2, 19, 4, skinDark);
    }

    // Optional battle scar
    if (scar) {
      g.px(cx + 2, 12, '#991b1b');
      g.px(cx + 2, 13, '#7f1d1d');
      g.px(cx + 1, 16, '#991b1b');
      g.px(cx + 1, 17, '#7f1d1d');
    }

    // Hair bangs / hairline across forehead (when not hidden by full helm)
    if (headgear !== 'helm' && headgear !== 'turban') {
      g.hline(cx - 5, 9, 10, hairLit);
      g.hline(cx - 4, 10, 4, hairLit);
      g.hline(cx + 1, 10, 4, hairDark);
      g.px(cx - 5, 11, hairLit);
      g.px(cx + 4, 11, hairDark);
    }

    // --- 4. BEARDS & FACE MASKS ---
    if (beard === 'short') {
      g.rect(cx - 4, 18, 8, 3, hairDark);
      g.rect(cx - 4, 18, 4, 3, hairLit);
      g.hline(cx - 3, 21, 6, hairDark);
      g.hline(cx - 2, 18, 4, hairLit); // mustache
      g.hline(cx - 1, 19, 2, '#1f120d'); // mouth break
    } else if (beard === 'long') {
      g.rect(cx - 5, 18, 10, 4, hairDark);
      g.rect(cx - 4, 18, 4, 6, hairLit);
      g.rect(cx, 18, 4, 6, hairDark);
      g.rect(cx - 3, 22, 6, 4, hairLit);
      g.rect(cx, 22, 3, 4, hairDark);
      g.hline(cx - 2, 26, 4, hairDark);
      g.hline(cx - 1, 24, 2, accentLit); // beard ring clasp
      g.hline(cx - 1, 19, 2, '#1f120d');
    } else if (beard === 'mask') {
      g.rect(cx - 5, 17, 10, 4, cloakDark);
      g.rect(cx - 4, 17, 5, 4, cloakMid);
      g.hline(cx - 4, 18, 8, accentDark);
      g.hline(cx - 3, 21, 6, cloakDark);
    }
  }

  // --- 5. FRONT HEADGEAR OVERLAY ---
  if (headgear === 'helm') {
    g.hline(cx - 4, 6, 8, '#cbd5e1');
    g.rect(cx - 5, 7, 10, 5, '#64748b');
    g.rect(cx - 5, 7, 5, 4, '#94a3b8');
    g.hline(cx - 3, 7, 4, '#e2e8f0'); // metallic highlight
    g.vline(cx - 1, 6, 9, accentLit); // central brass ridge & nasal guard
    g.hline(cx - 5, 11, 10, accentDark); // brow band
    g.rect(cx - 6, 12, 2, 7, '#475569'); // left cheekplate
    g.rect(cx + 4, 12, 2, 7, '#334155'); // right cheekplate
  } else if (headgear === 'tricorn') {
    // Pirate / Smuggler Tricorn Hat with crimson band & brass buckle
    g.hline(cx - 9, 9, 18, cloakDark);
    g.hline(cx - 8, 8, 16, cloakMid);
    g.rect(cx - 6, 5, 12, 4, cloakDark);
    g.rect(cx - 5, 5, 6, 3, cloakLit);
    g.hline(cx - 6, 8, 12, accentLit); // crimson/gold hatband
    g.rect(cx - 1, 7, 2, 2, '#fde047'); // brass pin
    g.px(cx - 9, 8, cloakLit);
    g.px(cx + 8, 8, cloakDark);
    // Flowing dark hair locks under tricorn
    g.rect(cx - 6, 10, 2, 10, hairDark);
    g.rect(cx + 4, 10, 2, 10, hairDark);
    g.px(cx - 6, 12, hairLit);
  } else if (headgear === 'hat') {
    g.hline(cx - 9, 10, 18, cloakDark);
    g.hline(cx - 8, 9, 16, cloakMid);
    g.rect(cx - 5, 5, 10, 4, cloakMid);
    g.rect(cx - 5, 5, 5, 4, cloakLit);
    g.hline(cx - 5, 9, 10, accentLit);
  } else if (headgear === 'turban') {
    g.hline(cx - 5, 6, 10, cloakLit);
    g.rect(cx - 6, 7, 12, 5, cloakMid);
    g.rect(cx - 6, 7, 6, 4, cloakLit);
    g.hline(cx - 5, 9, 10, accentLit);
    g.rect(cx - 1, 7, 2, 3, accentLit);
    g.px(cx, 8, '#fef08a');
  } else if (headgear === 'circlet') {
    g.hline(cx - 5, 10, 10, accentLit);
    g.px(cx - 1, 9, accentLit);
    g.px(cx, 9, eyeColor);
    g.px(cx, 10, '#fef08a');
  } else if (headgear === 'coif') {
    // Crisp linen coif brow border & chin wimple
    g.hline(cx - 5, 8, 10, accentLit);
    g.vline(cx - 5, 9, 12, cloakLit);
    g.vline(cx + 4, 9, 12, cloakMid);
    g.rect(cx - 5, 21, 10, 4, cloakLit);
    g.rect(cx + 1, 21, 4, 4, cloakMid);
  }

  // --- 6. CHEST EMBLEMS, PAULDRONS & SASHES ---
  if (emblem === 'pauldron') {
    // Riveted steel pauldrons with specular pixel glints
    g.rect(cx - 13, 23, 6, 6, '#475569');
    g.rect(cx - 12, 23, 4, 3, '#94a3b8');
    g.hline(cx - 11, 24, 3, '#e2e8f0');
    g.hline(cx - 13, 28, 6, accentLit);

    g.rect(cx + 7, 23, 6, 6, '#334155');
    g.rect(cx + 8, 23, 4, 3, '#64748b');
    g.hline(cx + 9, 24, 2, '#cbd5e1');
    g.hline(cx + 7, 28, 6, accentDark);

    // Chest baldric strap
    for (let i = 0; i < 9; i++) {
      g.px(cx - 5 + i, 25 + i, accentLit);
      g.px(cx - 4 + i, 25 + i, accentDark);
    }
  } else if (emblem === 'sun') {
    // Sun-Crown golden emblem
    g.rect(cx - 2, 27, 4, 4, accentLit);
    g.px(cx - 1, 28, '#fef08a');
    g.px(cx, 26, accentLit);
    g.px(cx, 31, accentLit);
    g.px(cx - 3, 28, accentLit);
    g.px(cx + 2, 28, accentLit);
  } else if (emblem === 'scarf') {
    g.rect(cx - 6, 22, 12, 3, accentDark);
    g.rect(cx - 6, 22, 6, 3, accentLit);
    g.rect(cx - 2, 25, 3, 8, accentLit);
    g.vline(cx, 25, 8, accentDark);
  } else if (emblem === 'rune') {
    g.rect(cx - 3, 26, 6, 8, accentDark);
    g.rect(cx - 2, 27, 4, 6, '#140c0a');
    g.vline(cx - 1, 27, 6, accentLit);
    g.hline(cx - 2, 29, 4, accentLit);
    g.px(cx - 1, 28, '#fef08a');
  } else if (emblem === 'sash') {
    // Captain's crimson diagonal sash + brass coat buttons
    for (let i = 0; i < 10; i++) {
      g.rect(cx - 5 + i, 25 + i, 2, 2, accentLit);
    }
    g.px(cx - 4, 27, '#fde047');
    g.px(cx - 4, 30, '#fde047');
    g.px(cx + 3, 27, '#fde047');
    g.px(cx + 3, 30, '#fde047');
  } else if (emblem === 'ember') {
    g.rect(cx - 2, 27, 4, 6, accentDark);
    g.rect(cx - 1, 28, 2, 4, accentLit);
    g.px(cx - 1, 29, '#fef08a');
    g.px(cx, 30, '#fef08a');
  } else {
    // Classic gilded cloak clasps & chain
    g.rect(cx - 6, 24, 2, 2, accentLit);
    g.rect(cx + 4, 24, 2, 2, accentLit);
    g.hline(cx - 4, 25, 8, accentLit);
    g.hline(cx - 3, 26, 6, accentDark);
  }

  // --- 7. ICONIC HELD PROPS (with pixel gloved/skin hand!) ---
  if (prop === 'scroll') {
    // Parchment dispatch with red wax seal on right side
    g.rect(cx + 5, 27, 8, 9, '#e7d2aa');
    g.rect(cx + 5, 27, 8, 2, '#c8a974');
    g.rect(cx + 5, 34, 8, 2, '#c8a974');
    g.hline(cx + 6, 30, 5, '#8c6943');
    g.rect(cx + 8, 31, 2, 2, '#dc2626'); // wax seal
    g.rect(cx + 11, 30, 3, 3, skinMid); // holding hand
    g.px(cx + 11, 30, skinLit);
  } else if (prop === 'book') {
    // Gilded leather chronicle held at chest
    g.rect(cx + 5, 26, 8, 10, '#5c2b16');
    g.rect(cx + 6, 27, 6, 8, '#7c3a1e');
    g.vline(cx + 12, 27, 8, '#f4ead5'); // pages
    g.rect(cx + 8, 29, 2, 3, accentLit); // gold crest
    g.rect(cx + 4, 30, 3, 3, skinLit); // hand
  } else if (prop === 'potion') {
    // Glowing alchemical flask held up on right (matching Elara!)
    g.rect(cx + 9, 22, 2, 3, '#cbd5e1'); // neck
    g.hline(cx + 9, 21, 2, '#b45309'); // cork
    g.rect(cx + 7, 25, 6, 5, accentLit); // glowing flask body
    g.hline(cx + 8, 30, 4, accentDark);
    g.rect(cx + 8, 26, 2, 2, '#fef08a'); // glow highlight
    g.px(cx + 10, 19, '#fef08a'); // sparkle
    g.rect(cx + 11, 24, 3, 3, skinLit); // hand gripping neck
  } else if (prop === 'sword') {
    // Raised steel sword hilt & blade edge on left
    g.rect(cx - 12, 16, 2, 13, '#cbd5e1');
    g.vline(cx - 12, 16, 13, '#f8fafc');
    g.hline(cx - 14, 29, 6, accentLit); // crossguard
    g.rect(cx - 12, 30, 2, 4, '#5c3615'); // grip
    g.rect(cx - 12, 34, 2, 2, accentLit); // pommel
    g.rect(cx - 13, 30, 4, 3, skinMid); // gauntlet hand
  } else if (prop === 'cutlass') {
    // Curved pirate cutlass on right
    g.rect(cx + 11, 17, 2, 11, '#e2e8f0');
    g.px(cx + 12, 16, '#f8fafc');
    g.px(cx + 10, 20, '#94a3b8');
    g.hline(cx + 9, 28, 5, '#fbbf24'); // brass basket guard
    g.vline(cx + 13, 29, 3, '#fbbf24');
    g.rect(cx + 10, 29, 3, 3, skinLit); // hand
  } else if (prop === 'torch') {
    // Blazing raider torch on left
    g.rect(cx - 12, 27, 2, 9, '#6b4226');
    g.rect(cx - 13, 25, 4, 3, '#44403c');
    g.rect(cx - 13, 21, 4, 4, '#ea580c');
    g.rect(cx - 12, 19, 2, 5, '#facc15');
    g.px(cx - 12, 21, '#fef9c3');
    g.px(cx - 11, 18, '#fb923c');
    g.rect(cx - 13, 30, 4, 3, skinMid); // hand
  } else if (prop === 'hammer') {
    // Glowing smithing hammer on right
    g.rect(cx + 10, 25, 2, 11, '#7c4a21');
    g.rect(cx + 7, 21, 8, 5, '#64748b');
    g.rect(cx + 8, 22, 6, 3, '#94a3b8');
    g.hline(cx + 9, 23, 4, '#fb923c'); // glowing rune
    g.rect(cx + 9, 30, 4, 3, skinLit); // hand
  } else if (prop === 'staff') {
    // Arcane crystal staff on left
    g.rect(cx - 12, 20, 2, 18, '#5c3d24');
    g.rect(cx - 13, 15, 4, 5, accentLit);
    g.rect(cx - 12, 14, 2, 5, '#e0f2fe');
    g.rect(cx - 13, 28, 4, 3, skinLit); // hand
  } else if (prop === 'lantern') {
    // Warm brass lantern (matching Eldric!)
    g.hline(cx - 12, 26, 4, accentLit);
    g.rect(cx - 13, 27, 6, 7, accentDark);
    g.rect(cx - 12, 28, 4, 5, '#f59e0b');
    g.rect(cx - 11, 29, 2, 3, '#fef08a');
    g.hline(cx - 13, 34, 6, accentLit);
    g.rect(cx - 12, 24, 4, 2, skinLit); // hand on handle
  } else if (prop === 'dagger') {
    g.rect(cx + 10, 23, 2, 6, '#e2e8f0');
    g.px(cx + 11, 22, '#f8fafc');
    g.hline(cx + 9, 29, 4, accentLit);
    g.rect(cx + 10, 30, 3, 3, skinMid);
  }

  // Trace crisp 1px dark silhouette outline around the entire sprite
  g.applySilhouetteOutline(OUTLINE_COLOR);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GRID_W} ${GRID_H}" width="240" height="240" shape-rendering="crispEdges"><title>${title}</title>${g.toSvgRects()}</svg>`;
}

/**
 * Generates a data-URI crisp 16-bit pixel-art character portrait cutout.
 */
export function makePixelPortraitSvg(spec: PixelPortraitSpec): string {
  return svgDataUri(buildPixelPortraitSvgRaw(spec));
}
