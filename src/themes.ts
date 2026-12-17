export type ThemePresetId =
  | 'gemini-dark'
  | 'gemini-light'
  | 'oled-black'
  | 'sapphire-night'
  | 'emerald-slate'
  | 'warm-ivory'
  | 'crimson-noir';

export type RadiusStyle = 'gemini' | 'balanced' | 'sharp';

export interface ThemeConfig {
  id: ThemePresetId | 'custom';
  name: string;
  nameTa: string;
  mode: 'dark' | 'light';
  bgApp: string;
  bgSidebar: string;
  bgSurface: string;
  bgSurface2: string;
  bgUserBubble: string;
  textPrimary: string;
  textSecondary: string;
  borderSubtle: string;
  accent: string;
  heroGrad1: string;
  heroGrad2: string;
  radiusStyle: RadiusStyle;
}

export const THEME_PRESETS: Record<ThemePresetId, ThemeConfig> = {
  'gemini-dark': {
    id: 'gemini-dark',
    name: 'Gemini Black',
    nameTa: 'ஜெமினி கருப்பு',
    mode: 'dark',
    bgApp: '#131314',
    bgSidebar: '#1E1F20',
    bgSurface: '#1E1F20',
    bgSurface2: '#282A2C',
    bgUserBubble: '#282A2C',
    textPrimary: '#E3E3E3',
    textSecondary: '#C4C7C5',
    borderSubtle: '#333537',
    accent: '#8AB4F8',
    heroGrad1: '#4285F4',
    heroGrad2: '#00D2FF',
    radiusStyle: 'gemini',
  },
  'gemini-light': {
    id: 'gemini-light',
    name: 'Gemini White',
    nameTa: 'ஜெமினி வெள்ளை',
    mode: 'light',
    bgApp: '#FFFFFF',
    bgSidebar: '#F0F4F9',
    bgSurface: '#F0F4F9',
    bgSurface2: '#E5EAF1',
    bgUserBubble: '#E8F0FE',
    textPrimary: '#1F1F1F',
    textSecondary: '#444746',
    borderSubtle: '#DDE3EA',
    accent: '#0B57D0',
    heroGrad1: '#0B57D0',
    heroGrad2: '#0097A7',
    radiusStyle: 'gemini',
  },
  'oled-black': {
    id: 'oled-black',
    name: 'OLED Pure Black',
    nameTa: 'முழுக் கருப்பு (OLED)',
    mode: 'dark',
    bgApp: '#000000',
    bgSidebar: '#0A0A0C',
    bgSurface: '#111114',
    bgSurface2: '#1B1B20',
    bgUserBubble: '#1D1F27',
    textPrimary: '#F4F4F5',
    textSecondary: '#A1A1AA',
    borderSubtle: '#27272A',
    accent: '#38BDF8',
    heroGrad1: '#38BDF8',
    heroGrad2: '#818CF8',
    radiusStyle: 'gemini',
  },
  'sapphire-night': {
    id: 'sapphire-night',
    name: 'Sapphire Night',
    nameTa: 'நீல இரவு',
    mode: 'dark',
    bgApp: '#0B1120',
    bgSidebar: '#0F172A',
    bgSurface: '#162033',
    bgSurface2: '#1E293B',
    bgUserBubble: '#1D3354',
    textPrimary: '#F1F5F9',
    textSecondary: '#94A3B8',
    borderSubtle: '#293548',
    accent: '#60A5FA',
    heroGrad1: '#60A5FA',
    heroGrad2: '#22D3EE',
    radiusStyle: 'gemini',
  },
  'emerald-slate': {
    id: 'emerald-slate',
    name: 'Emerald Forest',
    nameTa: 'மரகத இரவு',
    mode: 'dark',
    bgApp: '#0B1412',
    bgSidebar: '#101C19',
    bgSurface: '#162622',
    bgSurface2: '#1F352F',
    bgUserBubble: '#1C3B32',
    textPrimary: '#ECFDF5',
    textSecondary: '#A7C4BA',
    borderSubtle: '#28423B',
    accent: '#34D399',
    heroGrad1: '#34D399',
    heroGrad2: '#38BDF8',
    radiusStyle: 'balanced',
  },
  'warm-ivory': {
    id: 'warm-ivory',
    name: 'Warm Paper',
    nameTa: 'வெண்மைத் தாள்',
    mode: 'light',
    bgApp: '#FAF8F4',
    bgSidebar: '#F2EFE8',
    bgSurface: '#F3EFE7',
    bgSurface2: '#E7E1D5',
    bgUserBubble: '#E8E2D4',
    textPrimary: '#1C1917',
    textSecondary: '#57534E',
    borderSubtle: '#DFD9CC',
    accent: '#1D4ED8',
    heroGrad1: '#1D4ED8',
    heroGrad2: '#0D9488',
    radiusStyle: 'balanced',
  },
  'crimson-noir': {
    id: 'crimson-noir',
    name: 'Crimson Noir',
    nameTa: 'மாலை கருப்பு',
    mode: 'dark',
    bgApp: '#140F12',
    bgSidebar: '#1B1318',
    bgSurface: '#241A20',
    bgSurface2: '#30222B',
    bgUserBubble: '#3A232E',
    textPrimary: '#FDF2F8',
    textSecondary: '#C8B3BE',
    borderSubtle: '#3F2D37',
    accent: '#FB7185',
    heroGrad1: '#FB7185',
    heroGrad2: '#F59E0B',
    radiusStyle: 'gemini',
  },
};

export const THEME_PRESET_LIST: ThemeConfig[] = [
  THEME_PRESETS['gemini-dark'],
  THEME_PRESETS['gemini-light'],
  THEME_PRESETS['oled-black'],
  THEME_PRESETS['sapphire-night'],
  THEME_PRESETS['emerald-slate'],
  THEME_PRESETS['warm-ivory'],
  THEME_PRESETS['crimson-noir'],
];

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.5;
  const [rs, gs, bs] = [rgb.r, rgb.g, rgb.b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getContrastText(bgHex: string): string {
  return getRelativeLuminance(bgHex) > 0.38 ? '#111827' : '#FFFFFF';
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return `rgba(138, 180, 248, ${alpha})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function isLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.42;
}

export function applyThemeToDocument(theme: ThemeConfig): void {
  const root = document.documentElement;
  if (theme.mode === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }

  const radiusComposer =
    theme.radiusStyle === 'gemini'
      ? '28px'
      : theme.radiusStyle === 'balanced'
        ? '18px'
        : '10px';
  const radiusCard =
    theme.radiusStyle === 'gemini'
      ? '18px'
      : theme.radiusStyle === 'balanced'
        ? '12px'
        : '8px';

  const s = root.style;
  s.setProperty('--bg-app', theme.bgApp);
  s.setProperty('--bg-sidebar', theme.bgSidebar);
  s.setProperty('--bg-surface', theme.bgSurface);
  s.setProperty('--bg-surface-2', theme.bgSurface2);
  s.setProperty('--bg-user-bubble', theme.bgUserBubble);
  s.setProperty('--user-bubble-fg', getContrastText(theme.bgUserBubble));
  s.setProperty('--text-primary', theme.textPrimary);
  s.setProperty('--text-secondary', theme.textSecondary);
  s.setProperty('--border-subtle', theme.borderSubtle);
  s.setProperty('--accent', theme.accent);
  s.setProperty('--accent-fg', getContrastText(theme.accent));
  s.setProperty('--accent-soft', hexWithAlpha(theme.accent, theme.mode === 'dark' ? 0.16 : 0.12));
  s.setProperty('--hero-grad-1', theme.heroGrad1);
  s.setProperty('--hero-grad-2', theme.heroGrad2);
  s.setProperty('--radius-composer', radiusComposer);
  s.setProperty('--radius-card', radiusCard);
}
