import React, { useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Logo, Txt, useTheme } from '../../components/ui';

// Halo turquoise très sombre (maquette : radial-gradient en 50% 40%, #123430 -> fond à 60 %)
const GLOW = { dark: '#123430', light: '#DDF4EF' } as const;

const FAST = 160;
const BASE = 240;
const SLOW = 360;
const EASE_OUT = Easing.out(Easing.cubic);
const NAV_DELAY = 3800;
const BAR_W = 120;

export default function SplashScreen() {
  const router = useRouter();
  const { theme, c, accent } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const logoOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const logoScale = useSharedValue(reduceMotion ? 1 : 0.92);
  const textOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const textY = useSharedValue(reduceMotion ? 0 : 8);
  // Maquette : remplissage fixe à 55 %. Sans réduction de mouvement, il progresse jusqu'à la navigation.
  const progress = useSharedValue(reduceMotion ? 0.55 : 0.1);

  useEffect(() => {
    if (!reduceMotion) {
      logoOpacity.value = withTiming(1, { duration: SLOW, easing: EASE_OUT });
      logoScale.value = withTiming(1, { duration: SLOW, easing: EASE_OUT });
      textOpacity.value = withDelay(FAST, withTiming(1, { duration: BASE, easing: EASE_OUT }));
      textY.value = withDelay(FAST, withTiming(0, { duration: BASE, easing: EASE_OUT }));
      progress.value = withTiming(1, { duration: NAV_DELAY, easing: Easing.linear });
    }

    // Navigation vers l'onboarding (inchangé)
    const timer = setTimeout(() => {
      router.replace('/onboarding');
    }, NAV_DELAY);

    return () => clearTimeout(timer);
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));
  const barStyle = useAnimatedStyle(() => ({ width: BAR_W * progress.value }));

  const glow = GLOW[theme];
  const reach = 0.6 * Math.hypot(width * 0.5, height * 0.6);

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient
            id="splashGlow"
            cx={width * 0.5}
            cy={height * 0.4}
            r={reach}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={glow} stopOpacity={1} />
            <Stop offset="1" stopColor={c.bg} stopOpacity={1} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#splashGlow)" />
      </Svg>

      <View style={styles.center} accessible accessibilityLabel="Vendrio. Votre voyage, composé par vous. Assisté par KIKO.">
        <Animated.View style={logoStyle}>
          <Logo size={96} space="voyageur" />
        </Animated.View>
        <Animated.View style={[styles.textBlock, textStyle]}>
          <Txt variant="logotype" accessibilityRole="header">
            Vendrio
          </Txt>
          <Txt variant="body" tone="muted" className="text-center mt-4">
            {'Votre voyage, composé par vous.\nAssisté par KIKO.'}
          </Txt>
        </Animated.View>
      </View>

      {/* Piste de chargement 120x3 */}
      <View
        style={[styles.track, { bottom: insets.bottom + 64, backgroundColor: c.border }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Animated.View style={[styles.fill, { backgroundColor: accent }, barStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 60 },
  textBlock: { alignItems: 'center', marginTop: 24 },
  track: {
    position: 'absolute',
    alignSelf: 'center',
    width: BAR_W,
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: { height: 3, borderRadius: 2 },
});
