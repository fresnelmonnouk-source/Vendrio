import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { dur } from './tokens';

function Dot({ index }: { index: number }) {
  const reduced = useReducedMotion();
  const o = useSharedValue(0.4);

  useEffect(() => {
    cancelAnimation(o);
    if (reduced) {
      o.value = 0.7;
      return;
    }
    o.value = withDelay(index * 120, withRepeat(withTiming(1, { duration: dur.slow }), -1, true));
  }, [reduced]);

  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      style={[{ width: 8, height: 8, borderRadius: 4, marginHorizontal: 3 }, style]}
      className="bg-v-muted"
    />
  );
}

// Indicateur « KIKO écrit… » : 3 points qui pulsent (statiques si mouvement réduit).
export function TypingDots({ label }: { label: string }) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      className="flex-row items-center"
    >
      <Dot index={0} />
      <Dot index={1} />
      <Dot index={2} />
    </View>
  );
}
