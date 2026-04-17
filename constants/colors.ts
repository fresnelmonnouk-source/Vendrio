// ─────────────────────────────────────────────────────────────
// constants/colors.ts — Vendrio Design Tokens V1.0
// ─────────────────────────────────────────────────────────────

export const colors = {
  // Primary gradient
  primary: '#FF6B35',
  primaryLight: '#FF8C5A',

  // Accent — AI / KIKO only
  accent: '#7C3AED',

  // Text
  text: '#1A1A1A',
  textSecondary: '#AAAAAA',

  // Backgrounds
  background: '#F7F7F5',
  backgroundSubtle: '#EBEBEB',
  surface: '#FFFFFF',

  // UI
  border: '#E0E0E0',

  // Semantic
  success: '#1D9E75',
  copilotBg: '#1A0533',
} as const;

export type ColorKey = keyof typeof colors;
