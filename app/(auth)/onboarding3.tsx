// Onboarding 3/3 — KIKO (maquette « Onboarding 3/3 »)
import React, { useEffect } from 'react';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Button, Txt, useTheme } from '../../components/ui';

const BG_RGB = { dark: '14,15,18', light: '245,242,235' } as const;
const PAGE = 2; // index de page (0..2)
const TOTAL = 3;

function PageDots({ index }: { index: number }) {
  const { accent, c } = useTheme();
  const reduceMotion = useReducedMotion();
  const w = useSharedValue(reduceMotion ? 24 : 8);

  useEffect(() => {
    if (!reduceMotion) w.value = withDelay(120, withTiming(24, { duration: 240, easing: Easing.out(Easing.cubic) }));
  }, []);

  const activeStyle = useAnimatedStyle(() => ({ width: w.value }));

  return (
    <View
      style={styles.dots}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Étape ${index + 1} sur ${TOTAL}`}
    >
      {Array.from({ length: TOTAL }).map((_, i) =>
        i === index ? (
          <Animated.View key={i} style={[styles.dot, { backgroundColor: accent }, activeStyle]} />
        ) : (
          <View key={i} style={[styles.dot, { width: 8, backgroundColor: c.outline }]} />
        ),
      )}
    </View>
  );
}

export default function OnboardingScreen3() {
  const router = useRouter();
  const { theme, c } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const rgb = BG_RGB[theme];
  const imageHeight = height * 0.58;

  const fade = useSharedValue(reduceMotion ? 1 : 0);
  const rise = useSharedValue(reduceMotion ? 0 : 10);
  useEffect(() => {
    if (!reduceMotion) {
      fade.value = withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) });
      rise.value = withTiming(0, { duration: 360, easing: Easing.out(Easing.cubic) });
    }
  }, []);
  const textStyle = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateY: rise.value }] }));

  // Marque l'onboarding comme vu (inchangé), puis navigue vers la destination choisie.
  const finish = async (target: '/register/step-1' | '/login') => {
    await AsyncStorage.setItem('@vendrio_onboarding_done', 'true');
    router.replace(target);
  };

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <StatusBar style="light" />
      <View style={[styles.imageWrap, { height: imageHeight }]}>
        <Image source={require('../../assets/onboarding/onboarding-3.png')} style={styles.photo} accessibilityIgnoresInvertColors />
        <LinearGradient
          colors={[`rgba(${rgb},0.3)`, `rgba(${rgb},0)`, c.bg]}
          locations={[0, 0.3, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <View style={[styles.content, { paddingTop: height * 0.555, paddingBottom: Math.max(insets.bottom, 16) + 14 }]}>
        <Animated.View style={[styles.textBlock, textStyle]}>
          <PageDots index={PAGE} />
          <Txt variant="h1Hero" accessibilityRole="header" className="mt-5">
            {'KIKO crée votre\ncarnet de voyage'}
          </Txt>
          <Txt variant="bodyLg" tone="muted" className="mt-3">
            Votre assistant IA analyse le lieu, la période et la saison pour vous proposer un programme sur mesure.
          </Txt>
        </Animated.View>
        <View style={styles.cta}>
          <Button label="Créer un compte" onPress={() => finish('/register/step-1')} />
          <Button label="J'ai déjà un compte" variant="outline" onPress={() => finish('/login')} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  imageWrap: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', resizeMode: 'cover' },
  content: { flex: 1, justifyContent: 'space-between' },
  textBlock: { paddingHorizontal: 28 },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { height: 4, borderRadius: 2 },
  cta: { paddingHorizontal: 20, gap: 10 },
});
