/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#FF6B35',
        primaryLight: '#FF8C5A',
        secondary: '#7C3AED',
        background: '#F7F7F5',
        surface: '#FFFFFF',
        border: '#E0E0E0',
        obsidian: '#1A1A1A',
        stone: '#AAAAAA',
        copilotBg: '#1A0533',
        // Refonte « Nuit · Lagon » : variables injectées par ThemeProvider (préfixe v-)
        v: {
          bg: 'var(--v-bg)',
          surface: 'var(--v-surface)',
          border: 'var(--v-border)',
          outline: 'var(--v-outline)',
          text: 'var(--v-text)',
          strong: 'var(--v-text-strong)',
          muted: 'var(--v-text-muted)',
          faint: 'var(--v-text-faint)',
          accent: 'var(--v-accent)',
          'accent-text': 'var(--v-accent-text)',
          'accent-tint': 'var(--v-accent-tint)',
          onaccent: '#0E0F12',
        },
      },
      borderRadius: { card: '20px', cardlg: '24px', hero: '28px', input: '16px' },
      fontFamily: {
        'v-regular': ['Manrope_400Regular'],
        'v-medium': ['Manrope_500Medium'],
        'v-semibold': ['Manrope_600SemiBold'],
        'v-bold': ['Manrope_700Bold'],
        'v-black': ['Manrope_800ExtraBold'],
        title: ['Inter', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
