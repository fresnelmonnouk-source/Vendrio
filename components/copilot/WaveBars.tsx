import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../ui';
import { dur } from './tokens';

// 7 barres de la waveform (hauteurs de la maquette)
const HEIGHTS = [12, 24, 34, 18, 28, 10, 22];

function Bar({ h, index, active }: { h: number; index: number; active: boolean }) {
  const { accent } = useTheme();
  const reduced = useReducedMotion();
  const s = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(s);
    if (active && !reduced) {
      s.value = withRepeat(
        withTiming(0.4, { duration: dur.base + index * 40, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      );
    } else {
      s.value = withTiming(1, { duration: dur.fast });
    }
  }, [active, reduced]);

  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: s.value }] }));
  return (
    <Animated.View
      style={[
        { width: 4, height: h, borderRadius: 2, backgroundColor: accent, marginHorizontal: 2 },
        style,
      ]}
    />
  );
}

// Waveform décorative (masquée aux lecteurs d'écran : l'état est annoncé par le bouton micro).
export function WaveBars({ active }: { active: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-row items-center justify-center"
      style={{ height: 36 }}
    >
      {HEIGHTS.map((h, i) => (
        <Bar key={i} h={h} index={i} active={active} />
      ))}
    </View>
  );
}
