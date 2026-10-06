import { useEffect, useState } from 'react';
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
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../ui';
import { dur, kikoShadows } from './tokens';

interface Props {
  /** Ligne de scan animée. */
  scanning: boolean;
  /** Épaisseur du bord : 3 (scan document), 2 (traduction visuelle). */
  borderWidth?: number;
  /** Ligne de scan visible même à l'arrêt (écran « Scanner un document »). */
  showLine?: boolean;
}

// Cadre de scan : bord turquoise r24 + ligne lumineuse qui balaye verticalement.
// Pointer-events none : la caméra reste visible/utilisable derrière.
export function ScanFrame({ scanning, borderWidth = 3, showLine }: Props) {
  const { accent } = useTheme();
  const reduced = useReducedMotion();
  const [h, setH] = useState(0);
  const y = useSharedValue(0);
  const lineH = 2;

  useEffect(() => {
    cancelAnimation(y);
    if (scanning && !reduced && h > 0) {
      y.value = 0;
      y.value = withRepeat(
        withTiming(h - lineH - borderWidth * 2, {
          duration: dur.slow * 4,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true,
      );
    } else {
      y.value = withTiming(0, { duration: dur.fast });
    }
  }, [scanning, reduced, h, borderWidth]);

  const line = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <View
      pointerEvents="none"
      onLayout={(e) => setH(e.nativeEvent.layout.height)}
      style={{ borderWidth, borderColor: accent, borderRadius: 24, overflow: 'hidden' }}
      className="flex-1"
    >
      {scanning || showLine ? (
        <Animated.View
          style={[{ height: lineH, backgroundColor: accent }, kikoShadows.scanGlow, line]}
        />
      ) : null}
    </View>
  );
}

interface VeilProps {
  width: number;
  height: number;
  left: number;
  top: number;
  frameWidth: number;
  frameHeight: number;
  color: string;
}

// Voile sombre autour du cadre (équivalent du `box-shadow: 0 0 0 2000px` de la maquette) : trou arrondi r24.
export function ScanVeil({ width, height, left, top, frameWidth, frameHeight, color }: VeilProps) {
  const r = 24;
  const x1 = left;
  const y1 = top;
  const x2 = left + frameWidth;
  const y2 = top + frameHeight;
  const hole =
    `M${x1 + r} ${y1} H${x2 - r} A${r} ${r} 0 0 1 ${x2} ${y1 + r} V${y2 - r} A${r} ${r} 0 0 1 ${x2 - r} ${y2} ` +
    `H${x1 + r} A${r} ${r} 0 0 1 ${x1} ${y2 - r} V${y1 + r} A${r} ${r} 0 0 1 ${x1 + r} ${y1} Z`;
  return (
    <Svg
      pointerEvents="none"
      width={width}
      height={height}
      style={{ position: 'absolute', left: 0, top: 0 }}
    >
      <Path d={`M0 0 H${width} V${height} H0 Z ${hole}`} fill={color} fillRule="evenodd" />
    </Svg>
  );
}
