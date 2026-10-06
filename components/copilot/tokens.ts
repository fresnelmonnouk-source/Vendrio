// Tokens propres à KIKO (halo micro, ligne de scan, bulles). Source : design-system-vendrio.md
// (section « shadows » / « radius.bubble »). Module pur, sans import RN.

export const kikoShadows = {
  scanGlow: {
    shadowColor: '#5ED3C0',
    shadowOpacity: 1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  micRing1: 'rgba(94,211,192,0.15)',
  micRing1Spread: 12,
  micRing2: 'rgba(94,211,192,0.06)',
  micRing2Spread: 26,
} as const;

export const kikoSize = {
  micButton: 96,
  sendButton: 52,
  shutterOuter: 76,
  shutterInner: 60,
  kikoField: 52,
  roundAction: 48,
} as const;

// Rayons de bulle : l'angle côté expéditeur est resserré (6).
export const bubbleRadius = {
  send: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 6,
    borderBottomLeftRadius: 20,
  },
  recv: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    borderBottomLeftRadius: 6,
  },
} as const;

// Texte secondaire (traduction) et filet sur la bulle « envoyée » (fond inversé).
export const bubbleTone = {
  dark: { secondary: '#3D4A47', divider: '#D9D5CC' },
  light: { secondary: 'rgba(245,242,235,0.72)', divider: 'rgba(245,242,235,0.22)' },
} as const;

export const bubbleMaxWidth = 290;

// Surfaces posées sur la caméra (voile sombre, pastille de traduction).
export const camera = {
  bg: '#000000',
  scan: '#050607',
  chrome: 'rgba(14,15,18,0.6)',
  chromeStrong: 'rgba(14,15,18,0.7)',
  chip: 'rgba(14,15,18,0.85)',
  onCamera: '#F3EFE7',
} as const;

// Durées d'animation (ms) du design system
export const dur = { fast: 160, base: 240, slow: 360 } as const;
