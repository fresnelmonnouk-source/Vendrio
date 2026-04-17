import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  withTiming,
  withDelay,
  useAnimatedProps,
  useAnimatedStyle,
  Easing,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Arc SVG paths — symbole vent Vendrio (viewBox 0 0 260 260)
const ARC1 = 'M 44 56 C 100 24, 200 36, 224 100 C 244 152, 200 184, 144 176';
const ARC2 = 'M 36 120 C 76 92, 164 100, 180 144 C 192 176, 152 200, 108 192';
const ARC3 = 'M 32 180 C 60 164, 124 172, 132 196 C 138 214, 108 228, 84 224';

const ARC_LENGTHS = { arc1: 420, arc2: 340, arc3: 240 };

export default function SplashScreen() {
  const router = useRouter();

  const dash1 = useSharedValue(ARC_LENGTHS.arc1);
  const dash2 = useSharedValue(ARC_LENGTHS.arc2);
  const dash3 = useSharedValue(ARC_LENGTHS.arc3);
  const wordmarkOpacity = useSharedValue(0);
  const wordmarkY = useSharedValue(12);
  const taglineOpacity = useSharedValue(0);
  const taglineY = useSharedValue(12);

  useEffect(() => {
    const ease = Easing.inOut(Easing.cubic);
    const easeOut = Easing.out(Easing.cubic);

    // Arcs dessinés en séquence
    dash1.value = withDelay(200, withTiming(0, { duration: 900, easing: ease }));
    dash2.value = withDelay(550, withTiming(0, { duration: 800, easing: ease }));
    dash3.value = withDelay(850, withTiming(0, { duration: 700, easing: ease }));

    // Wordmark fade + translateY
    wordmarkOpacity.value = withDelay(1400, withTiming(1, { duration: 800, easing: easeOut }));
    wordmarkY.value = withDelay(1400, withTiming(0, { duration: 800, easing: easeOut }));

    // Tagline fade + translateY
    taglineOpacity.value = withDelay(1900, withTiming(1, { duration: 800, easing: easeOut }));
    taglineY.value = withDelay(1900, withTiming(0, { duration: 800, easing: easeOut }));

    // Navigation après 3.8s (transition ob1 à 3200ms + 600ms slide)
    const timer = setTimeout(() => {
      router.replace('/onboarding');
    }, 3800);

    return () => clearTimeout(timer);
  }, []);

  const animProps1 = useAnimatedProps(() => ({ strokeDashoffset: dash1.value }));
  const animProps2 = useAnimatedProps(() => ({ strokeDashoffset: dash2.value }));
  const animProps3 = useAnimatedProps(() => ({ strokeDashoffset: dash3.value }));

  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmarkOpacity.value,
    transform: [{ translateY: wordmarkY.value }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineY.value }],
  }));

  return (
    <View style={styles.container}>
      {/* Symbole vent animé */}
      <Svg width={240} height={240} viewBox="0 0 260 260">
        <AnimatedPath
          d={ARC1}
          fill="none"
          stroke="white"
          strokeWidth={11}
          strokeLinecap="round"
          strokeDasharray={ARC_LENGTHS.arc1}
          animatedProps={animProps1}
          opacity={1}
        />
        <AnimatedPath
          d={ARC2}
          fill="none"
          stroke="white"
          strokeWidth={8.5}
          strokeLinecap="round"
          strokeDasharray={ARC_LENGTHS.arc2}
          animatedProps={animProps2}
          opacity={0.72}
        />
        <AnimatedPath
          d={ARC3}
          fill="none"
          stroke="white"
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={ARC_LENGTHS.arc3}
          animatedProps={animProps3}
          opacity={0.42}
        />
      </Svg>

      {/* Wordmark */}
      <Animated.View style={wordmarkStyle}>
        <Text style={styles.wordmark}>Vendrio</Text>
      </Animated.View>

      {/* Tagline */}
      <Animated.View style={taglineStyle}>
        <Text style={styles.tagline}>Le vent du voyage</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontSize: 44,
    fontWeight: '300',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginTop: 24,
  },
  tagline: {
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.75)',
    letterSpacing: 1.5,
    marginTop: 10,
    textTransform: 'uppercase',
  },
});
