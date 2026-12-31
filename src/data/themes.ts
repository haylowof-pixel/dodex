import { AppSettings, CustomTheme, ThemePresetId } from '../types/dofus';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  subtitle: string;
  accent: string;
  secondary: string;
  highlight: string;
  /** Couleur du texte posé sur la couleur principale */
  onAccent: '#ffffff' | '#08080c';
  bgBase: string;
  bgPanel: string;
  bgElevated: string;
  borderGlow: string;
  /** Coins ouvragés et frontons (NoirDofus.css) */
  frames?: boolean;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    // Tous les thèmes partagent la même direction : noir en verre et cadres ouvragés (NoirDofus.css). Seules les couleurs changent.
    id: 'noir-dofus',
    name: 'Noir Dofus',
    subtitle: 'Noir pur en verre, éclats d’émeraude et cadres dorés',
    accent: '#2FD494',
    secondary: '#E2B95F',
    highlight: '#FFE9B0',
    onAccent: '#08080c',
    bgBase: '#000000',
    bgPanel: '#070708',
    bgElevated: '#0E0E10',
    frames: true,
    borderGlow: 'rgba(47, 212, 148, 0.42)',
  },
  {
    id: 'pandala-jade',
    name: 'Éclipse Dorée',
    subtitle: 'Noir en verre, or brossé et cadres de cuivre',
    accent: '#ECC46A',
    secondary: '#D48244',
    highlight: '#FFF4D4',
    onAccent: '#08080c',
    bgBase: '#030200',
    bgPanel: '#0A0805',
    bgElevated: '#13100A',
    frames: true,
    borderGlow: 'rgba(236, 196, 106, 0.48)',
  },
  {
    id: 'obsidian-rose',
    name: 'Carbone Platine',
    subtitle: 'Noir pur en verre, platine et cadres de titane',
    accent: '#F0EDE7',
    secondary: '#A6A29A',
    highlight: '#FFFFFF',
    onAccent: '#08080c',
    bgBase: '#000000',
    bgPanel: '#08080A',
    bgElevated: '#111114',
    frames: true,
    borderGlow: 'rgba(240, 237, 231, 0.34)',
  },
  {
    id: 'frigost-glacier',
    name: 'Glacier Frigost',
    subtitle: 'Noir glacé, éclats de givre et cadres boréals',
    accent: '#38CAFF',
    secondary: '#818CF8',
    highlight: '#E0F6FF',
    onAccent: '#08080c',
    bgBase: '#000408',
    bgPanel: '#050B13',
    bgElevated: '#0A151F',
    frames: true,
    borderGlow: 'rgba(56, 202, 255, 0.48)',
  },
  {
    id: 'amber-vulbis',
    name: 'Flamme Vulbis',
    subtitle: 'Noir de basalte, braise et cadres dorés',
    accent: '#FF7038',
    secondary: '#FFC53D',
    highlight: '#FFE7BD',
    onAccent: '#08080c',
    bgBase: '#060100',
    bgPanel: '#0E0604',
    bgElevated: '#1A0C07',
    frames: true,
    borderGlow: 'rgba(255, 112, 56, 0.50)',
  },
  {
    id: 'eclipse-or-violet',
    name: 'Éclipse Or Violet',
    subtitle: 'Noir de nuit, or brossé et cadres d’améthyste',
    accent: '#ECC46A',
    secondary: '#A855F7',
    highlight: '#F3E8FF',
    onAccent: '#08080c',
    bgBase: '#040108',
    bgPanel: '#0B0612',
    bgElevated: '#150D20',
    frames: true,
    borderGlow: 'rgba(196, 148, 220, 0.50)',
  },
];

/** Thèmes retirés : ceux qui les utilisaient gardent leurs couleurs, dans « Mes thèmes ». Nom, principale, seconde, fond. */
const OLD_THEMES: Record<string, [string, string, string, string]> = {
  'cuivre-forge': ['Cuivre Forgé', '#F09458', '#D4572A', '#160B06'],
  'velours-bordeaux': ['Velours Bordeaux', '#F43F7E', '#B81D5B', '#1A0710'],
  'minuit-saphir': ['Minuit Saphir', '#5698FF', '#2E5BFF', '#081024'],
  'amakna-emerald': ['Dofus Émeraude', '#1FE09E', '#0EA874', '#061A12'],
  'dofus-ocre': ['Dofus Ocre', '#FBBF24', '#EA580C', '#181105'],
  'brakmar-crimson': ['Dofus Pourpre', '#FB3B68', '#FF7B3B', '#1B070B'],
  'dofus-turquoise': ['Dofus Turquoise', '#18EBE2', '#0284C7', '#051A22'],
  'dofus-ivoire': ['Dofus Ivoire', '#F5E9D0', '#C7AE82', '#17161C'],
  'dofus-ebene': ['Dofus Ébène', '#C066FF', '#F056D8', '#120720'],
  'bonta-celeste': ['Bonta Céleste', '#60B0FF', '#F5D061', '#0C1628'],
  'sufokia-abysses': ['Sufokia Abysses', '#08D0E8', '#FF6488', '#051624'],
  'xelorium-chrono': ['Xélorium Chrono', '#2FF0BE', '#9370FF', '#0C0B24'],
  'sram-ombre': ['Srambad Ombre', '#4ADE80', '#64748B', '#0E1217'],
  'noir-pur': ['Aurore Boréale', '#6378FF', '#3CE8EE', '#070B1A'],
  'unity-gold': ['Nébuleuse', '#9A6BFF', '#E85AFF', '#110924'],
  'jade-pandala': ['Sakura Nocturne', '#FF66A3', '#FFB380', '#1A0B16'],
  'cyber-tokyo': ['Cyber Tokyo', '#FF2E8E', '#00F2FF', '#120624'],
  'foret-matcha': ['Forêt Matcha', '#A8EB38', '#38B26C', '#0C170D'],
  'nuit-nordique': ['Nuit Nordique', '#88C0D0', '#B48EAD', '#1B222E'],
};

const OLD_IDS: Record<string, ThemePresetId> = {
  'bonta-azure': 'bonta-celeste',
  'ivory-onyx': 'dofus-ivoire',
  'sufokia-abyss': 'sufokia-abysses',
  'frigost-frost': 'frigost-glacier',
  'saharach-mirage': 'dofus-ocre',
  'sram-shadow': 'sram-ombre',
  'enutrosor-gold': 'pandala-jade',
  'ecaflipus-neon': 'cyber-tokyo',
  'midnight-slate': 'nuit-nordique',
};

export const MAX_CUSTOM_THEMES = 12;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

export function hslToHex(h: number, s: number, l: number): string {
  const a = (s * Math.min(l, 100 - l)) / 100;
  return toHex([0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    return ((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255) / 100;
  }));
}

function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0, l * 100];
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Les textes de DODEX sont clairs : le fond reste sombre, quelle que soit la couleur choisie. */
export function darkBase(hex: string): string {
  const [h, s, l] = hexToHsl(hex);
  return l <= 13 ? hex : hslToHex(h, Math.min(s, 60), 13);
}

/** Tout le thème découle de trois couleurs. */
export function buildTheme(c: CustomTheme): ThemePreset {
  const base = darkBase(c.base);
  const [h, s, l] = hexToHsl(base);
  const a = rgb(c.accent);
  return {
    id: c.id,
    name: c.name,
    subtitle: 'Créé par toi',
    accent: c.accent,
    secondary: c.secondary,
    highlight: toHex(a.map((v) => v * 0.25 + 255 * 0.75)),
    onAccent: luminance(c.accent) > 0.18 ? '#08080c' : '#ffffff',
    bgBase: base,
    bgPanel: hslToHex(h, s, l * 1.3 + 2.7),
    bgElevated: hslToHex(h, s, l * 1.7 + 5.2),
    borderGlow: `rgba(${a.join(', ')}, 0.46)`,
    frames: c.frames,
  };
}

export const allThemes = (settings: Pick<AppSettings, 'customThemes'>): ThemePreset[] =>
  [...THEME_PRESETS, ...(settings.customThemes ?? []).map(buildTheme)];

export const currentTheme = (settings: Pick<AppSettings, 'customThemes' | 'themePreset'>): ThemePreset =>
  allThemes(settings).find((t) => t.id === settings.themePreset) ?? THEME_PRESETS[0];

/** Ce qu'il faut enregistrer pour passer à un thème. */
export const pickTheme = (t: ThemePreset) => ({ themePreset: t.id, accentColor: t.accent, secondaryColor: t.secondary });

const HEX = /^#[0-9a-f]{6}$/i;
const validCustom = (c: Partial<CustomTheme> | null): c is CustomTheme =>
  !!c && typeof c.id === 'string' && c.id.startsWith('perso-') && typeof c.name === 'string' &&
  [c.accent, c.secondary, c.base].every((v) => typeof v === 'string' && HEX.test(v));

/** Remet les réglages de thème enregistrés par une ancienne version dans la forme actuelle, sans changer les couleurs choisies. */
export function readThemeSettings(stored: Partial<AppSettings>) {
  const custom = (Array.isArray(stored.customThemes) ? stored.customThemes : []).filter(validCustom);
  const done = (t: ThemePreset, list = custom) => ({ ...pickTheme(t), customThemes: list, themeVersion: 1 });
  const id = OLD_IDS[stored.themePreset ?? ''] ?? stored.themePreset ?? 'noir-dofus';
  const known = [...THEME_PRESETS, ...custom.map(buildTheme)].find((t) => t.id === id);
  if (stored.themeVersion === 1) return done(known ?? THEME_PRESETS[0]);
  const same = (a: string | undefined, b: string) => !a || a.toLowerCase() === b.toLowerCase();
  // « Éclipse Dorée » non modifié était le thème d'office : il laisse la place au nouveau.
  if (known?.id === 'pandala-jade' && same(stored.accentColor, known.accent) && same(stored.secondaryColor, known.secondary)) return done(THEME_PRESETS[0]);
  if (known && same(stored.accentColor, known.accent) && same(stored.secondaryColor, known.secondary)) return done(known);
  const old = OLD_THEMES[id] ?? (known && [known.name, known.accent, known.secondary, known.bgBase]);
  if (!old) return done(THEME_PRESETS[0]);
  const pick = (v: string | undefined, fallback: string) => (v && HEX.test(v) ? v : fallback);
  const mine: CustomTheme = {
    id: 'perso-ancien', name: known ? 'Mon thème' : old[0],
    accent: pick(stored.accentColor, old[1]), secondary: pick(stored.secondaryColor, old[2]), base: old[3], frames: !!known?.frames,
  };
  return done(buildTheme(mine), [mine, ...custom.filter((c) => c.id !== mine.id)]);
}

export const themeCode = (c: Omit<CustomTheme, 'id'>) =>
  ['DODEX', c.name.replace(/[|\n]/g, ' ').trim(), ...[c.accent, c.secondary, c.base].map((v) => v.slice(1).toUpperCase()), c.frames ? '1' : '0'].join('|');

export function readThemeCode(text: string): Omit<CustomTheme, 'id'> | null {
  const m = text.trim().match(/^DODEX\|([^|]{1,24})\|([0-9a-f]{6})\|([0-9a-f]{6})\|([0-9a-f]{6})\|([01])$/i);
  return m && { name: m[1].trim(), accent: '#' + m[2], secondary: '#' + m[3], base: '#' + m[4], frames: m[5] === '1' };
}

/** Coins et frontons dessinés pour DODEX, dans les couleurs du thème. */
function ornaments(gold: string, gem: string): Record<string, string> {
  const mix = (hex: string, to: number, share: number) => toHex(rgb(hex).map((v) => v * (1 - share) + to * share)).replace('#', '%23');
  const g = mix(gold, 0, 0), rim = mix(gold, 255, 0.35), dark = mix(gem, 0, 0.58), light = mix(gem, 255, 0.45);
  const url = (svg: string) => `url("data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
  const corner = (m: string) => url(`<svg xmlns='http://www.w3.org/2000/svg' width='30' height='30' viewBox='0 0 30 30' fill='none'><g transform='${m}'><path d='M1 29V11C1 5 5 1 11 1H29' stroke='${g}' stroke-width='1.4' stroke-linecap='round'/><path d='M5 21V13C5 8.500 8.500 5 13 5H21' stroke='${g}' stroke-opacity='.45'/><path d='M5 21c0 3 3.500 3.500 3.500 1M21 5c3 0 3.500 3.500 1 3.500' stroke='${g}' stroke-opacity='.7' stroke-linecap='round'/><path d='M8.500 4.800 12.200 8.500 8.500 12.200 4.800 8.500Z' fill='${dark}' stroke='${rim}' stroke-width='.9'/><path d='M8.500 6.300 10.700 8.500H6.300Z' fill='${light}'/></g></svg>`);
  return {
    '--coin-hg': corner(''),
    '--coin-hd': corner('matrix(-1 0 0 1 30 0)'),
    '--coin-bg': corner('matrix(1 0 0 -1 0 30)'),
    '--coin-bd': corner('matrix(-1 0 0 -1 30 30)'),
    '--fronton': url(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='14' viewBox='0 0 120 14' fill='none'><path d='M4 7H44M76 7H116' stroke='${g}' stroke-opacity='.75' stroke-linecap='round'/><path d='M44 7c4 0 5-4 9-4M76 7c-4 0-5-4-9-4M44 7c4 0 5 4 9 4M76 7c-4 0-5 4-9 4' stroke='${g}' stroke-linecap='round'/><path d='M60 1 66 7 60 13 54 7Z' fill='${dark}' stroke='${rim}'/><path d='M60 3.500 63.500 7H56.500Z' fill='${light}'/></svg>`),
  };
}

/** Pose le thème sur la page. L'éditeur s'en sert aussi pour montrer un thème avant de l'enregistrer. */
export function applyTheme(t: ThemePreset) {
  const root = document.documentElement;
  const set = (k: string, v: string) => root.style.setProperty(k, v);
  root.dataset.theme = t.id;
  root.toggleAttribute('data-cadres', !!t.frames);
  set('--kg-accent', t.accent);
  set('--kg-secondary', t.secondary);
  set('--kg-highlight', t.highlight);
  set('--kg-on-accent', t.onAccent);
  if (luminance(t.accent) < 0.15) set('--kg-bright', 'color-mix(in srgb,var(--kg-accent) 35%,white)');
  else root.style.removeProperty('--kg-bright');
  set('--kg-bg-base', t.bgBase);
  set('--kg-bg-panel', t.bgPanel);
  set('--kg-bg-elevated', t.bgElevated);
  for (const [k, v] of Object.entries(ornaments(t.secondary, t.accent))) t.frames ? set(k, v) : root.style.removeProperty(k);
}

export const DEFAULT_SETTINGS: AppSettings = {
  themePreset: 'noir-dofus',
  themeVersion: 1,
  customThemes: [],
  accentColor: '#2FD494',
  secondaryColor: '#E2B95F',
  surfaceOpacity: 1,
  windowOpacity: 0.99,
  uiScale: 1.0,
  alwaysOnTop: true,
  autoTravelSend: true,
  autoTravelConfirm: true,
  chatOpenKey: ' ',
  aiProvider: 'local',
  aiApiKey: '',
  aiModel: 'gemini-2.5-flash',
  ollamaUrl: 'http://localhost:11434',
  minimizeToTray: false,
  hudOnlyOnDofus: true,
  discordRpcEnabled: false,
};
