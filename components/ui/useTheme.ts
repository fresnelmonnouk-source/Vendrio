import { accents, colors, onAccent, type Space, type ThemeColors, type ThemeName } from '../../constants/theme';
import { useThemeStore } from '../../stores/themeStore';

interface ThemeValue {
  theme: ThemeName;
  c: ThemeColors;
  accent: string;
  accentText: string;
  accentTint: string;
  onAccent: string;
}

// Valeurs JS du thème (pour les props non stylables par className : couleur d'icône, placeholder…).
export function useTheme(space: Space = 'voyageur'): ThemeValue {
  const theme = useThemeStore((s) => s.theme);
  const a = accents[space];
  return {
    theme,
    c: colors[theme],
    accent: a.solid,
    accentText: a.text[theme],
    accentTint: a.tint,
    onAccent,
  };
}
