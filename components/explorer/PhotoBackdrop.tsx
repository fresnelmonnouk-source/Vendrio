import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Image, View, type StyleProp, type ViewStyle } from 'react-native';

import { withAlpha } from './alpha';
import { colors } from '../../constants/theme';
import { useTheme } from '../ui/useTheme';

type Scrim = 'bottom' | 'hero' | 'both' | 'none';

interface Props {
  uri?: string | null;
  /**
   * Dégradé de lisibilité :
   * - bottom : tuile (45 % → 100 %, .85) ; hero : grande carte (40 % → 100 %, .9) ;
   * - both : bandeau de page (haut .4 → 0 à 35 % → fond de page plein en bas) ; none : aucun.
   */
  scrim?: Scrim;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

// Voile sombre posé sur une photo : toujours sombre (texte clair par-dessus), quel que soit le thème.
const DARK = colors.dark.bg;

// Image issue des données (URL) avec fond sobre si absente, et dégradé de lisibilité.
// Le conteneur doit recevoir sa taille/rayon via `style` (overflow masqué).
export function PhotoBackdrop({ uri, scrim = 'bottom', style, children }: Props) {
  const { c } = useTheme();
  let gradient: {
    colors: [string, string, ...string[]];
    locations: [number, number, ...number[]];
  } | null = null;
  if (scrim === 'bottom') {
    gradient = { colors: [withAlpha(DARK, 0), withAlpha(DARK, 0.85)], locations: [0.45, 1] };
  } else if (scrim === 'hero') {
    gradient = { colors: [withAlpha(DARK, 0), withAlpha(DARK, 0.9)], locations: [0.4, 1] };
  } else if (scrim === 'both') {
    gradient = {
      colors: [withAlpha(DARK, 0.4), withAlpha(DARK, 0), c.bg],
      locations: [0, 0.35, 1],
    };
  }
  return (
    <View className="bg-v-surface overflow-hidden" style={style}>
      {uri ? (
        <Image
          source={{ uri }}
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            resizeMode: 'cover',
          }}
        />
      ) : null}
      {gradient ? (
        <LinearGradient
          pointerEvents="none"
          colors={gradient.colors}
          locations={gradient.locations}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      ) : null}
      {children}
    </View>
  );
}
