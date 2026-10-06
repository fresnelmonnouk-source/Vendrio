import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { vars } from 'nativewind';
import { themeVars, type Space } from '../constants/theme';
import { useThemeStore } from '../stores/themeStore';

interface Props {
  children: ReactNode;
  space?: Space;
}

// Injecte les variables --v-* (bg-v-bg, text-v-text, bg-v-accent…) pour tout le sous-arbre.
export function ThemeProvider({ children, space = 'voyageur' }: Props) {
  const theme = useThemeStore((s) => s.theme);
  const hydrate = useThemeStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <View style={[{ flex: 1 }, vars(themeVars(theme, space))]}>{children}</View>
  );
}
