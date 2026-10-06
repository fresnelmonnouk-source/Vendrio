// constants/theme.ts — Design tokens « Nuit · Lagon » (refonte Stitch)
// Source : maquettes TravelFlow_Final (Voyageur / Pro / Agence). Module pur, sans import RN.

export type Space = 'voyageur' | 'pro' | 'agence';
export type ThemeName = 'dark' | 'light';

export const accents = {
  voyageur: { solid: '#5ED3C0', tint: 'rgba(94,211,192,0.14)', tintBorder: 'rgba(94,211,192,0.4)', text: { dark: '#5ED3C0', light: '#0F7D6C' } },
  pro: { solid: '#FFB067', tint: 'rgba(255,176,103,0.14)', tintBorder: 'rgba(255,176,103,0.4)', text: { dark: '#FFB067', light: '#B05C0C' } },
  agence: { solid: '#A99BFF', tint: 'rgba(169,155,255,0.16)', tintBorder: 'rgba(169,155,255,0.4)', text: { dark: '#A99BFF', light: '#5A46D4' } },
} as const;

// Texte / icône posé sur un fond accent : identique dans les 2 thèmes
export const onAccent = '#0E0F12';

export const colors = {
  dark: {
    bg: '#0E0F12', surface: '#17191E', border: '#23262D', divider: '#1E2026', outline: '#2E3139',
    text: '#F3EFE7', textStrong: '#C9C6BF', textMuted: '#9A978F', textFaint: '#6D6B66',
    inverseBg: '#F3EFE7', inverseText: '#0E0F12', scrim: 'rgba(5,6,7,0.45)',
    warningBg: '#3A2E1C', warningText: '#F5D08A', dangerBg: '#3A1C1C', dangerText: '#FFB4A8',
  },
  light: {
    bg: '#F5F2EB', surface: '#FFFFFF', border: '#EAE5DB', divider: '#EFEBE3', outline: '#D9D3C7',
    text: '#16181C', textStrong: '#3E4149', textMuted: '#67645E', textFaint: '#8C8880',
    inverseBg: '#16181C', inverseText: '#F5F2EB', scrim: 'rgba(5,6,7,0.45)',
    warningBg: '#F8EBD0', warningText: '#8F6400', dangerBg: '#FBE1DC', dangerText: '#B23A2A',
  },
} as const;

export type ThemeColors = { [K in keyof (typeof colors)['dark']]: string };

export const fontFamily = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

export const radius = { sm: 10, md: 14, input: 16, card: 20, cardLg: 24, hero: 28, button: 28, pill: 999 } as const;

export const layout = { screenPadX: 16, formPadX: 20, tabBarHeight: 86, tabIconSize: 22 } as const;

export const size = { button: 56, buttonSm: 44, input: 54, iconButton: 40, avatarSm: 40, avatarMd: 48, avatarProfile: 88 } as const;

export const logo = {
  viewBox: 64, cornerRadius: 18, strokeWidth: 6, path: 'M17 46c0-12 10-14 15-14s15-2 15-14', minSize: 24, tagline: 'VOYAGEZ LIBRE',
} as const;

/** Variables CSS NativeWind (nom → valeur) pour un thème et un espace donnés. */
export function themeVars(theme: ThemeName, space: Space = 'voyageur'): Record<string, string> {
  const c = colors[theme];
  const a = accents[space];
  return {
    '--v-bg': c.bg,
    '--v-surface': c.surface,
    '--v-border': c.border,
    '--v-outline': c.outline,
    '--v-text': c.text,
    '--v-text-strong': c.textStrong,
    '--v-text-muted': c.textMuted,
    '--v-text-faint': c.textFaint,
    '--v-accent': a.solid,
    '--v-accent-text': a.text[theme],
    '--v-accent-tint': a.tint,
  };
}
