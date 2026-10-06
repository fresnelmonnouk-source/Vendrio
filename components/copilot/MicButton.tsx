import { Microphone } from 'phosphor-react-native';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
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
import { dur, kikoShadows, kikoSize } from './tokens';

interface Props {
  listening: boolean;
  disabled?: boolean;
  onPressIn: () => void;
  onPressOut: () => void;
}

const D = kikoSize.micButton;
const S1 = kikoShadows.micRing1Spread; // 12
const S2 = kikoShadows.micRing2Spread; // 26
const R1 = D + S1 * 2;
const R2 = D + S2 * 2;

// Micro push-to-talk 96 r48 turquoise ; halo à deux anneaux (12 / 26 px) HORS FLUX, comme un box-shadow :
// la boîte reste de 96 et les anneaux débordent. Ils « respirent » à l'écoute (statiques si mouvement réduit).
export function MicButton({ listening, disabled, onPressIn, onPressOut }: Props) {
  const { accent, onAccent } = useTheme();
  const reduced = useReducedMotion();
  const p = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(p);
    if (listening && !reduced) {
      p.value = withRepeat(
        withTiming(1, { duration: dur.slow * 2, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      );
    } else {
      p.value = withTiming(0, { duration: dur.base });
    }
  }, [listening, reduced]);

  const ring1 = useAnimatedStyle(() => ({ transform: [{ scale: 1 + p.value * 0.06 }] }));
  const ring2 = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + p.value * 0.1 }],
    opacity: 1 - p.value * 0.4,
  }));

  return (
    <View style={{ width: D, height: D }} className="items-center justify-center">
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: -S2,
            top: -S2,
            width: R2,
            height: R2,
            borderRadius: R2 / 2,
            backgroundColor: kikoShadows.micRing2,
          },
          ring2,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: -S1,
            top: -S1,
            width: R1,
            height: R1,
            borderRadius: R1 / 2,
            backgroundColor: kikoShadows.micRing1,
          },
          ring1,
        ]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          listening ? 'Enregistrement en cours, relâchez pour traduire' : 'Maintenir pour parler'
        }
        accessibilityHint="Maintenez appuyé pour dicter une phrase à traduire"
        accessibilityState={{ busy: listening, disabled: !!disabled }}
        disabled={disabled}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{ width: D, height: D, borderRadius: D / 2, backgroundColor: accent }}
        className={`items-center justify-center ${disabled ? 'opacity-50' : 'active:opacity-90'}`}
      >
        <Microphone size={36} color={onAccent} weight={listening ? 'fill' : 'regular'} />
      </Pressable>
    </View>
  );
}
