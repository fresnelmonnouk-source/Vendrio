import { vars } from 'nativewind';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { themeVars } from '../../constants/theme';
import { useTheme } from '../ui';

// Un <Modal> RN monte son contenu dans une racine native séparée : on y ré-injecte les variables
// de thème (--v-*) pour que les classes bg-v-* / text-v-* y résolvent les mêmes couleurs.
export function ThemedModalRoot({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useTheme();
  return <View style={[{ flex: 1 }, vars(themeVars(theme)), style]}>{children}</View>;
}
