import { ColorThemeId } from '../types';

export interface ColorStop {
  hex: string;
  position: number; // 0..100
}

export type ColorThemeCategory = 'default' | 'game' | 'study';

export interface ColorThemeDefinition {
  id: ColorThemeId;
  studyIndex?: string;
  category?: ColorThemeCategory;
  mode?: 'light' | 'dark';
  badge?: string;
  name: string;
  subtitle: string;
  gradientStyle: 'linear' | 'glow';
  stops: [ColorStop, ColorStop, ColorStop, ColorStop];
  /** Full-chroma preview strip matching the 4 reference stops */
  previewGradientCss: string;
  /** Layered atmospheric background for the card stage and library header */
  stageBackdropCss: string;
  /** Subtle ambient radial halo behind the active card */
  stageGlowCss: string;
  /** Semantic dark-mode-native tokens calibrated for >= 4.5:1 WCAG AA contrast */
  tokens: {
    canvas: string;
    surface: string;
    elevated: string;
    hover: string;
    accent: string;
    accentHover: string;
    accentDeep: string;
    accentSecondary: string;
    onAccent: string;
    ink: string;
    inkSecondary: string;
    inkMuted: string;
    borderRgb: string; // e.g. "232, 206, 158"
    accentRgb: string; // e.g. "223, 181, 99"
    secondaryRgb: string;
  };
}

export const DEFAULT_COLOR_THEME: ColorThemeId = 'classic';

function buildLinearGradient(stops: [ColorStop, ColorStop, ColorStop, ColorStop]): string {
  return `linear-gradient(90deg, ${stops.map((s) => `${s.hex} ${s.position}%`).join(', ')})`;
}

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function buildAtmosphericStageBackdrop(
  canvasHex: string,
  stops: [ColorStop, ColorStop, ColorStop, ColorStop],
  style: 'linear' | 'glow'
): { backdrop: string; glow: string } {
  const [s0, s1, s2, s3] = stops.map((s) => hexToRgbTuple(s.hex));
  if (style === 'glow') {
    return {
      backdrop: [
        `radial-gradient(ellipse 68% 54% at 18% 20%, rgba(${s0}, 0.22) 0%, transparent 62%)`,
        `radial-gradient(ellipse 62% 52% at 82% 26%, rgba(${s1}, 0.20) 0%, transparent 60%)`,
        `radial-gradient(ellipse 70% 58% at 64% 82%, rgba(${s2}, 0.19) 0%, transparent 65%)`,
        `radial-gradient(ellipse 55% 48% at 24% 80%, rgba(${s3}, 0.16) 0%, transparent 62%)`,
        `linear-gradient(180deg, ${canvasHex} 0%, ${canvasHex} 100%)`,
      ].join(', '),
      glow: `radial-gradient(circle at 50% 42%, rgba(${s1}, 0.18), rgba(${s2}, 0.08) 42%, transparent 68%)`,
    };
  }
  return {
    backdrop: [
      `radial-gradient(ellipse 74% 56% at 15% 24%, rgba(${s1}, 0.21) 0%, transparent 62%)`,
      `radial-gradient(ellipse 72% 56% at 85% 32%, rgba(${s2}, 0.22) 0%, transparent 62%)`,
      `radial-gradient(ellipse 64% 48% at 50% 88%, rgba(${s3}, 0.14) 0%, transparent 64%)`,
      `linear-gradient(180deg, ${canvasHex} 0%, ${canvasHex} 100%)`,
    ].join(', '),
    glow: `radial-gradient(circle at 50% 42%, rgba(${s2}, 0.16), rgba(${s1}, 0.09) 40%, transparent 66%)`,
  };
}

function createStudyTheme(config: {
  id: Exclude<ColorThemeId, 'classic'>;
  studyIndex: string;
  name: string;
  subtitle: string;
  gradientStyle: 'linear' | 'glow';
  stops: [ColorStop, ColorStop, ColorStop, ColorStop];
  tokens: ColorThemeDefinition['tokens'];
}): ColorThemeDefinition {
  const { backdrop, glow } = buildAtmosphericStageBackdrop(
    config.tokens.canvas,
    config.stops,
    config.gradientStyle
  );
  return {
    ...config,
    category: 'study',
    mode: 'dark',
    previewGradientCss: buildLinearGradient(config.stops),
    stageBackdropCss: backdrop,
    stageGlowCss: glow,
  };
}

function buildLightAtmosphericBackdrop(
  canvasHex: string,
  stops: [ColorStop, ColorStop, ColorStop, ColorStop]
): { backdrop: string; glow: string } {
  const [s0, s1, s2] = stops.map((s) => hexToRgbTuple(s.hex));
  return {
    backdrop: [
      `radial-gradient(ellipse 72% 52% at 20% 12%, rgba(${s0}, 0.16) 0%, transparent 62%)`,
      `radial-gradient(ellipse 68% 50% at 84% 18%, rgba(${s1}, 0.14) 0%, transparent 62%)`,
      `radial-gradient(ellipse 70% 50% at 50% 92%, rgba(${s2}, 0.10) 0%, transparent 65%)`,
      `linear-gradient(180deg, ${canvasHex} 0%, ${canvasHex} 100%)`,
    ].join(', '),
    glow: `radial-gradient(circle at 50% 42%, rgba(${s1}, 0.14), rgba(${s0}, 0.06) 44%, transparent 68%)`,
  };
}

function createGameTheme(config: {
  id: Exclude<ColorThemeId, 'classic'>;
  studyIndex: string;
  badge: string;
  name: string;
  subtitle: string;
  mode: 'light' | 'dark';
  gradientStyle: 'linear' | 'glow';
  stops: [ColorStop, ColorStop, ColorStop, ColorStop];
  tokens: ColorThemeDefinition['tokens'];
}): ColorThemeDefinition {
  const { backdrop, glow } =
    config.mode === 'light'
      ? buildLightAtmosphericBackdrop(config.tokens.canvas, config.stops)
      : buildAtmosphericStageBackdrop(config.tokens.canvas, config.stops, config.gradientStyle);
  return {
    ...config,
    category: 'game',
    previewGradientCss: buildLinearGradient(config.stops),
    stageBackdropCss: backdrop,
    stageGlowCss: glow,
  };
}

export const COLOR_THEMES: ColorThemeDefinition[] = [
  {
    id: 'classic',
    category: 'default',
    mode: 'light',
    badge: 'Default',
    name: 'Matte Slate',
    subtitle: 'Clean daylight indie surfaces & cobalt brass',
    gradientStyle: 'linear',
    stops: [
      { hex: '#ECEFF4', position: 0 },
      { hex: '#CBD5E1', position: 37 },
      { hex: '#2B5B9E', position: 67 },
      { hex: '#1A2230', position: 100 },
    ],
    previewGradientCss: 'linear-gradient(90deg, #eceff4 0%, #cbd5e1 37%, #2b5b9e 67%, #1a2230 100%)',
    stageBackdropCss:
      'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(43, 91, 158, 0.08) 0%, rgba(236, 239, 244, 0.92) 60%, #e4e8f0 100%)',
    stageGlowCss: 'radial-gradient(circle at 50% 42%, rgba(43, 91, 158, 0.10), transparent 64%)',
    tokens: {
      canvas: '#eceff4',
      surface: '#ffffff',
      elevated: '#e2e7ef',
      hover: '#d5dce6',
      accent: '#2b5b9e',
      accentHover: '#234a82',
      accentDeep: '#1d3e6e',
      accentSecondary: '#1f7a5a',
      onAccent: '#ffffff',
      ink: '#1a2230',
      inkSecondary: '#475569',
      inkMuted: '#64748b',
      borderRgb: '148, 163, 184',
      accentRgb: '43, 91, 158',
      secondaryRgb: '31, 122, 90',
    },
  },
  createGameTheme({
    id: 'hyrule',
    studyIndex: 'G1',
    badge: 'Zelda',
    name: 'Hyrule Crest',
    subtitle: 'Wild forest & Triforce gold',
    mode: 'dark',
    gradientStyle: 'glow',
    stops: [
      { hex: '#1E5C45', position: 0 },
      { hex: '#47C49E', position: 36 },
      { hex: '#F4C95D', position: 70 },
      { hex: '#B6E6FF', position: 100 },
    ],
    tokens: {
      canvas: '#0b1411',
      surface: '#12201b',
      elevated: '#1a2e27',
      hover: '#233d34',
      accent: '#F4C95D',
      accentHover: '#FAE09B',
      accentDeep: '#C6972E',
      accentSecondary: '#47C49E',
      onAccent: '#131006',
      ink: '#EEF7F2',
      inkSecondary: '#B2CCBF',
      inkMuted: '#7F9E90',
      borderRgb: '122, 204, 174',
      accentRgb: '244, 201, 93',
      secondaryRgb: '71, 196, 158',
    },
  }),
  createGameTheme({
    id: 'midgar',
    studyIndex: 'G2',
    badge: 'FFVII',
    name: 'Mako Reactor',
    subtitle: 'Lifestream cyan & steel plate',
    mode: 'dark',
    gradientStyle: 'linear',
    stops: [
      { hex: '#101B1E', position: 0 },
      { hex: '#226A6C', position: 36 },
      { hex: '#4CF0C8', position: 70 },
      { hex: '#D5FFF3', position: 100 },
    ],
    tokens: {
      canvas: '#091114',
      surface: '#101c21',
      elevated: '#182930',
      hover: '#213842',
      accent: '#4CF0C8',
      accentHover: '#A6FBE4',
      accentDeep: '#1E9B7D',
      accentSecondary: '#74B9FF',
      onAccent: '#061816',
      ink: '#EBFAF6',
      inkSecondary: '#A8C7C4',
      inkMuted: '#779A99',
      borderRgb: '76, 240, 200',
      accentRgb: '76, 240, 200',
      secondaryRgb: '116, 185, 255',
    },
  }),
  createGameTheme({
    id: 'bonfire',
    studyIndex: 'G3',
    badge: 'Souls',
    name: 'Ashen Bonfire',
    subtitle: 'Tarnished iron & ember gold',
    mode: 'dark',
    gradientStyle: 'glow',
    stops: [
      { hex: '#2C221E', position: 0 },
      { hex: '#B84A24', position: 42 },
      { hex: '#E8A849', position: 74 },
      { hex: '#F0D9B5', position: 100 },
    ],
    tokens: {
      canvas: '#120f0d',
      surface: '#1c1714',
      elevated: '#28201b',
      hover: '#352a23',
      accent: '#E8A849',
      accentHover: '#F5C982',
      accentDeep: '#B37320',
      accentSecondary: '#D96336',
      onAccent: '#181006',
      ink: '#F6EFE4',
      inkSecondary: '#C8B9A6',
      inkMuted: '#998977',
      borderRgb: '232, 168, 73',
      accentRgb: '232, 168, 73',
      secondaryRgb: '184, 74, 36',
    },
  }),
  createGameTheme({
    id: 'phantom',
    studyIndex: 'G4',
    badge: 'Persona',
    name: 'Phantom Red',
    subtitle: 'Ink charcoal & rebellion crimson',
    mode: 'dark',
    gradientStyle: 'linear',
    stops: [
      { hex: '#0D0D0F', position: 0 },
      { hex: '#8C1018', position: 34 },
      { hex: '#E61E2A', position: 68 },
      { hex: '#F5F5F5', position: 100 },
    ],
    tokens: {
      canvas: '#0b0b0d',
      surface: '#151518',
      elevated: '#212126',
      hover: '#2e2e36',
      accent: '#FF5460',
      accentHover: '#FF8A92',
      accentDeep: '#C91622',
      accentSecondary: '#F5F5F5',
      onAccent: '#160507',
      ink: '#F7F7F7',
      inkSecondary: '#C4C4CC',
      inkMuted: '#9494A0',
      borderRgb: '255, 84, 96',
      accentRgb: '255, 84, 96',
      secondaryRgb: '245, 245, 245',
    },
  }),
  createGameTheme({
    id: 'hollow',
    studyIndex: 'G5',
    badge: 'Hollow',
    name: 'Hallownest',
    subtitle: 'Cavern indigo & lifeblood pale',
    mode: 'dark',
    gradientStyle: 'glow',
    stops: [
      { hex: '#141926', position: 0 },
      { hex: '#456990', position: 38 },
      { hex: '#7AD7F0', position: 72 },
      { hex: '#EAECEF', position: 100 },
    ],
    tokens: {
      canvas: '#0c1018',
      surface: '#141a26',
      elevated: '#1d2638',
      hover: '#27334a',
      accent: '#7AD7F0',
      accentHover: '#B5ECFA',
      accentDeep: '#3D9BB8',
      accentSecondary: '#C8D6E5',
      onAccent: '#07141c',
      ink: '#F0F4F8',
      inkSecondary: '#B2C0D1',
      inkMuted: '#8494AB',
      borderRgb: '122, 215, 240',
      accentRgb: '122, 215, 240',
      secondaryRgb: '234, 236, 239',
    },
  }),
  createGameTheme({
    id: 'underworld',
    studyIndex: 'G6',
    badge: 'Hades',
    name: 'Stygian Blood',
    subtitle: 'Olympian bronze, ruby & teal',
    mode: 'dark',
    gradientStyle: 'glow',
    stops: [
      { hex: '#261224', position: 0 },
      { hex: '#D93848', position: 38 },
      { hex: '#F2B749', position: 70 },
      { hex: '#4FD1B8', position: 100 },
    ],
    tokens: {
      canvas: '#120a14',
      surface: '#1d111f',
      elevated: '#2a192d',
      hover: '#38223c',
      accent: '#F2B749',
      accentHover: '#FAD482',
      accentDeep: '#C2821E',
      accentSecondary: '#FF6B78',
      onAccent: '#180e06',
      ink: '#FAF0F4',
      inkSecondary: '#CDB3C2',
      inkMuted: '#9D8293',
      borderRgb: '217, 56, 72',
      accentRgb: '242, 183, 73',
      secondaryRgb: '79, 209, 184',
    },
  }),
  createGameTheme({
    id: 'cybercity',
    studyIndex: 'G7',
    badge: 'Cyber',
    name: 'Night City',
    subtitle: 'Street yellow & neon cyan',
    mode: 'dark',
    gradientStyle: 'linear',
    stops: [
      { hex: '#121426', position: 0 },
      { hex: '#FCEE0A', position: 38 },
      { hex: '#00F0FF', position: 72 },
      { hex: '#FF0055', position: 100 },
    ],
    tokens: {
      canvas: '#0a0b14',
      surface: '#131524',
      elevated: '#1c1f36',
      hover: '#262a48',
      accent: '#FCEE0A',
      accentHover: '#FEF56E',
      accentDeep: '#C9B900',
      accentSecondary: '#00F0FF',
      onAccent: '#0c0d12',
      ink: '#F2F4FF',
      inkSecondary: '#B3B9D6',
      inkMuted: '#838AA8',
      borderRgb: '0, 240, 255',
      accentRgb: '252, 238, 10',
      secondaryRgb: '255, 0, 85',
    },
  }),
  createGameTheme({
    id: 'pipboy',
    studyIndex: 'G8',
    badge: 'Fallout',
    name: 'Vault CRT',
    subtitle: 'Phosphor green terminal glow',
    mode: 'dark',
    gradientStyle: 'glow',
    stops: [
      { hex: '#061409', position: 0 },
      { hex: '#124D22', position: 36 },
      { hex: '#3CFF6E', position: 72 },
      { hex: '#B6FFC8', position: 100 },
    ],
    tokens: {
      canvas: '#060f08',
      surface: '#0b1b0f',
      elevated: '#122918',
      hover: '#1a3822',
      accent: '#3CFF6E',
      accentHover: '#96FFB0',
      accentDeep: '#199E3D',
      accentSecondary: '#B6FFC8',
      onAccent: '#041709',
      ink: '#E2FFE8',
      inkSecondary: '#9CD9AB',
      inkMuted: '#6AA87B',
      borderRgb: '60, 255, 110',
      accentRgb: '60, 255, 110',
      secondaryRgb: '182, 255, 200',
    },
  }),
  createGameTheme({
    id: 'gameboy',
    studyIndex: 'G9',
    badge: 'DMG-01',
    name: 'Pocket DMG',
    subtitle: 'Classic 4-shade olive LCD',
    mode: 'light',
    gradientStyle: 'linear',
    stops: [
      { hex: '#9BBC0F', position: 0 },
      { hex: '#8BAC0F', position: 35 },
      { hex: '#306230', position: 70 },
      { hex: '#0F380F', position: 100 },
    ],
    tokens: {
      canvas: '#cadc9f',
      surface: '#dce9bc',
      elevated: '#c0d492',
      hover: '#b1c77f',
      accent: '#1f4d24',
      accentHover: '#153819',
      accentDeep: '#0f380f',
      accentSecondary: '#306230',
      onAccent: '#e6f0cb',
      ink: '#0f2814',
      inkSecondary: '#274722',
      inkMuted: '#3b5c34',
      borderRgb: '48, 98, 48',
      accentRgb: '31, 77, 36',
      secondaryRgb: '48, 98, 48',
    },
  }),
  createGameTheme({
    id: 'stardew',
    studyIndex: 'G10',
    badge: 'Stardew',
    name: 'Pelican Farm',
    subtitle: 'Warm parchment, leaf & timber',
    mode: 'light',
    gradientStyle: 'linear',
    stops: [
      { hex: '#87CEEB', position: 0 },
      { hex: '#64B554', position: 38 },
      { hex: '#E8A33D', position: 72 },
      { hex: '#7A4E2D', position: 100 },
    ],
    tokens: {
      canvas: '#f4ecd8',
      surface: '#fffbf0',
      elevated: '#e9dec3',
      hover: '#ddd0b0',
      accent: '#2c6b31',
      accentHover: '#215426',
      accentDeep: '#1b451f',
      accentSecondary: '#9c5221',
      onAccent: '#fffdf7',
      ink: '#2d2116',
      inkSecondary: '#5c4632',
      inkMuted: '#755c46',
      borderRgb: '122, 78, 45',
      accentRgb: '44, 107, 49',
      secondaryRgb: '156, 82, 33',
    },
  }),
  createStudyTheme({
    id: 'horizon',
    studyIndex: '01',
    name: 'Horizon',
    subtitle: 'Coral dawn & coastal azure sky',
    gradientStyle: 'linear',
    stops: [
      { hex: '#D9D9D9', position: 0 },
      { hex: '#EF8A6C', position: 37 },
      { hex: '#1E92FF', position: 67 },
      { hex: '#B8DCFE', position: 100 },
    ],
    tokens: {
      canvas: '#0b111a',
      surface: '#121b28',
      elevated: '#1a2738',
      hover: '#23344a',
      accent: '#58B0FF',
      accentHover: '#B8DCFE',
      accentDeep: '#1E92FF',
      accentSecondary: '#EF8A6C',
      onAccent: '#07111d',
      ink: '#EDF4FC',
      inkSecondary: '#B2C5DA',
      inkMuted: '#859BB4',
      borderRgb: '184, 220, 254',
      accentRgb: '88, 176, 255',
      secondaryRgb: '239, 138, 108',
    },
  }),
  createStudyTheme({
    id: 'sorbet',
    studyIndex: '02',
    name: 'Sorbet',
    subtitle: 'Apricot dusk, rose berry & iris',
    gradientStyle: 'linear',
    stops: [
      { hex: '#CF7C95', position: 0 },
      { hex: '#F6B86F', position: 37 },
      { hex: '#EA587F', position: 67 },
      { hex: '#957EF3', position: 100 },
    ],
    tokens: {
      canvas: '#140e18',
      surface: '#1e1524',
      elevated: '#2a1e33',
      hover: '#362742',
      accent: '#F6B86F',
      accentHover: '#FBD29E',
      accentDeep: '#C98338',
      accentSecondary: '#EA587F',
      onAccent: '#180e16',
      ink: '#FBF0F5',
      inkSecondary: '#CEB4C6',
      inkMuted: '#9E8399',
      borderRgb: '246, 184, 111',
      accentRgb: '246, 184, 111',
      secondaryRgb: '234, 88, 127',
    },
  }),
  createStudyTheme({
    id: 'aurora',
    studyIndex: '03',
    name: 'Aurora',
    subtitle: 'Orchid violet & polar mint glow',
    gradientStyle: 'linear',
    stops: [
      { hex: '#EB84F8', position: 0 },
      { hex: '#8558D7', position: 37 },
      { hex: '#59D07F', position: 67 },
      { hex: '#A5FAD6', position: 100 },
    ],
    tokens: {
      canvas: '#0d0f19',
      surface: '#151827',
      elevated: '#1f2338',
      hover: '#292f4a',
      accent: '#59D07F',
      accentHover: '#A5FAD6',
      accentDeep: '#339A56',
      accentSecondary: '#EB84F8',
      onAccent: '#071810',
      ink: '#EFFCF6',
      inkSecondary: '#B3C3D2',
      inkMuted: '#8897AC',
      borderRgb: '165, 250, 214',
      accentRgb: '89, 208, 127',
      secondaryRgb: '235, 132, 248',
    },
  }),
  createStudyTheme({
    id: 'blossom',
    studyIndex: '04',
    name: 'Blossom',
    subtitle: 'Petal coral, warm peach & buttercup',
    gradientStyle: 'linear',
    stops: [
      { hex: '#FF9B9A', position: 0 },
      { hex: '#FFDECC', position: 37 },
      { hex: '#FEF597', position: 67 },
      { hex: '#D898CA', position: 100 },
    ],
    tokens: {
      canvas: '#161015',
      surface: '#21181f',
      elevated: '#2e222b',
      hover: '#3b2c38',
      accent: '#FF9B9A',
      accentHover: '#FFDECC',
      accentDeep: '#C76565',
      accentSecondary: '#FEF597',
      onAccent: '#1c0f14',
      ink: '#FFF4EE',
      inkSecondary: '#D2B5C0',
      inkMuted: '#A38694',
      borderRgb: '255, 222, 204',
      accentRgb: '255, 155, 154',
      secondaryRgb: '254, 245, 151',
    },
  }),
  createStudyTheme({
    id: 'opal',
    studyIndex: '05',
    name: 'Opal',
    subtitle: 'Layered coral amber, lilac & periwinkle',
    gradientStyle: 'glow',
    stops: [
      { hex: '#FF9B9A', position: 0 },
      { hex: '#F6C46B', position: 37 },
      { hex: '#B88DEB', position: 52 },
      { hex: '#8CB2F8', position: 100 },
    ],
    tokens: {
      canvas: '#10101b',
      surface: '#181828',
      elevated: '#222238',
      hover: '#2d2d4a',
      accent: '#F6C46B',
      accentHover: '#FFE0A3',
      accentDeep: '#C4903A',
      accentSecondary: '#B88DEB',
      onAccent: '#14111e',
      ink: '#F5F2FC',
      inkSecondary: '#BEB8D4',
      inkMuted: '#918AA8',
      borderRgb: '184, 141, 235',
      accentRgb: '246, 196, 107',
      secondaryRgb: '140, 178, 248',
    },
  }),
  createStudyTheme({
    id: 'synthwave',
    studyIndex: '06',
    name: 'Synthwave',
    subtitle: 'Electric magenta, hot pink & acid lime',
    gradientStyle: 'linear',
    stops: [
      { hex: '#9A9AFF', position: 0 },
      { hex: '#DF0FFF', position: 37 },
      { hex: '#FF3EA8', position: 67 },
      { hex: '#EBF88C', position: 100 },
    ],
    tokens: {
      canvas: '#110a1d',
      surface: '#1a112c',
      elevated: '#25183f',
      hover: '#322254',
      accent: '#FF63BA',
      accentHover: '#EBF88C',
      accentDeep: '#C92082',
      accentSecondary: '#9A9AFF',
      onAccent: '#15081e',
      ink: '#F8F0FF',
      inkSecondary: '#C7B2DC',
      inkMuted: '#9982B3',
      borderRgb: '255, 62, 168',
      accentRgb: '255, 99, 186',
      secondaryRgb: '235, 248, 140',
    },
  }),
  createStudyTheme({
    id: 'afterglow',
    studyIndex: '07',
    name: 'Afterglow',
    subtitle: 'Cobalt twilight & burnt sunset amber',
    gradientStyle: 'linear',
    stops: [
      { hex: '#1653B8', position: 0 },
      { hex: '#4A70C1', position: 30 },
      { hex: '#7289C6', position: 57 },
      { hex: '#E26C29', position: 100 },
    ],
    tokens: {
      canvas: '#0b1120',
      surface: '#121c33',
      elevated: '#1b2847',
      hover: '#24355c',
      accent: '#F0884B',
      accentHover: '#F9AD7F',
      accentDeep: '#C4561B',
      accentSecondary: '#869EE0',
      onAccent: '#130c08',
      ink: '#EFF4FD',
      inkSecondary: '#B2C1DE',
      inkMuted: '#8698B8',
      borderRgb: '114, 137, 198',
      accentRgb: '240, 136, 75',
      secondaryRgb: '114, 137, 198',
    },
  }),
  createStudyTheme({
    id: 'ember',
    studyIndex: '08',
    name: 'Ember',
    subtitle: 'Deep indigo shadow & molten hearth fire',
    gradientStyle: 'glow',
    stops: [
      { hex: '#34317B', position: 0 },
      { hex: '#D64406', position: 45 },
      { hex: '#E79A6B', position: 75 },
      { hex: '#FD9950', position: 100 },
    ],
    tokens: {
      canvas: '#120e1c',
      surface: '#1c162b',
      elevated: '#281f3c',
      hover: '#352a4f',
      accent: '#FD9950',
      accentHover: '#FFC18F',
      accentDeep: '#D64406',
      accentSecondary: '#E79A6B',
      onAccent: '#180d07',
      ink: '#FFF3E8',
      inkSecondary: '#CEBAC9',
      inkMuted: '#9E8A9E',
      borderRgb: '231, 154, 107',
      accentRgb: '253, 153, 80',
      secondaryRgb: '214, 68, 6',
    },
  }),
  createStudyTheme({
    id: 'supernova',
    studyIndex: '09',
    name: 'Supernova',
    subtitle: 'Solar gold, astral violet & abyssal crimson',
    gradientStyle: 'glow',
    stops: [
      { hex: '#FFCA7C', position: 0 },
      { hex: '#8381FF', position: 35 },
      { hex: '#F90021', position: 56 },
      { hex: '#000B21', position: 100 },
    ],
    tokens: {
      canvas: '#050a18',
      surface: '#0d1429',
      elevated: '#16203d',
      hover: '#202e54',
      accent: '#FFCA7C',
      accentHover: '#FFE2B5',
      accentDeep: '#C99040',
      accentSecondary: '#9896FF',
      onAccent: '#070b18',
      ink: '#F7F3EC',
      inkSecondary: '#B5BDD6',
      inkMuted: '#8992B0',
      borderRgb: '131, 129, 255',
      accentRgb: '255, 202, 124',
      secondaryRgb: '249, 0, 33',
    },
  }),
  createStudyTheme({
    id: 'riviera',
    studyIndex: '10',
    name: 'Riviera',
    subtitle: 'Sunlit cream, citrus gleam & electric cyan',
    gradientStyle: 'glow',
    stops: [
      { hex: '#FFF2DF', position: 0 },
      { hex: '#FBFF81', position: 35 },
      { hex: '#3EFFF9', position: 57 },
      { hex: '#0008ED', position: 100 },
    ],
    tokens: {
      canvas: '#070c1e',
      surface: '#0f1735',
      elevated: '#18244d',
      hover: '#223266',
      accent: '#3EFFF9',
      accentHover: '#FBFF81',
      accentDeep: '#12B5B0',
      accentSecondary: '#FBFF81',
      onAccent: '#05141e',
      ink: '#F5FBFA',
      inkSecondary: '#AFC3DF',
      inkMuted: '#8299BA',
      borderRgb: '62, 255, 249',
      accentRgb: '62, 255, 249',
      secondaryRgb: '251, 255, 129',
    },
  }),
];

export const COLOR_THEME_MAP: Record<ColorThemeId, ColorThemeDefinition> = COLOR_THEMES.reduce(
  (acc, theme) => {
    acc[theme.id] = theme;
    return acc;
  },
  {} as Record<ColorThemeId, ColorThemeDefinition>
);

export function resolveColorTheme(id?: string | null): ColorThemeDefinition {
  if (id && id in COLOR_THEME_MAP) {
    return COLOR_THEME_MAP[id as ColorThemeId];
  }
  return COLOR_THEME_MAP[DEFAULT_COLOR_THEME];
}

export function applyColorThemeToDocument(id?: ColorThemeId | string | null): ColorThemeDefinition {
  const theme = resolveColorTheme(id);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.colorTheme = theme.id;
    root.dataset.themeMode = theme.mode || (theme.id === 'classic' ? 'light' : 'dark');
    const t = theme.tokens;
    root.style.setProperty('--bg-canvas', t.canvas);
    root.style.setProperty('--bg-surface', t.surface);
    root.style.setProperty('--bg-elevated', t.elevated);
    root.style.setProperty('--bg-hover', t.hover);
    root.style.setProperty('--accent-gold', t.accent);
    root.style.setProperty('--accent-hover', t.accentHover);
    root.style.setProperty('--accent-deep', t.accentDeep);
    root.style.setProperty('--accent-secondary', t.accentSecondary);
    root.style.setProperty('--accent-on', t.onAccent);
    root.style.setProperty('--text-primary', t.ink);
    root.style.setProperty('--text-secondary', t.inkSecondary);
    root.style.setProperty('--text-muted', t.inkMuted);
    root.style.setProperty('--theme-border-rgb', t.borderRgb);
    root.style.setProperty('--theme-accent-rgb', t.accentRgb);
    root.style.setProperty('--theme-secondary-rgb', t.secondaryRgb);
    root.style.setProperty('--border-pixel', `rgba(${t.borderRgb}, 0.28)`);
    root.style.setProperty('--theme-gradient', theme.previewGradientCss);
    root.style.setProperty('--theme-stage-backdrop', theme.stageBackdropCss);
    root.style.setProperty('--theme-stage-glow', theme.stageGlowCss);
  }
  return theme;
}

/** WCAG 2.1 relative luminance & contrast helper used by unit tests */
export function computeContrastRatio(hexA: string, hexB: string): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = (hex: string) => {
    const clean = hex.replace('#', '');
    const r = toLinear(parseInt(clean.slice(0, 2), 16));
    const g = toLinear(parseInt(clean.slice(2, 4), 16));
    const b = toLinear(parseInt(clean.slice(4, 6), 16));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = lum(hexA);
  const l2 = lum(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
