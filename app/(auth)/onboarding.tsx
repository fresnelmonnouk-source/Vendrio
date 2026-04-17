// Écran 1 — Planification IA
// Tag: 01 · Planification · Accent: #FF6B35
import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  withTiming,
  withDelay,
  useAnimatedStyle,
  Easing,
} from 'react-native-reanimated';

function PlanningIllustration() {
  const card1Y = useSharedValue(20);
  const card1Opacity = useSharedValue(0);
  const card2Y = useSharedValue(20);
  const card2Opacity = useSharedValue(0);

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    card1Y.value = withDelay(200, withTiming(0, { duration: 600, easing: ease }));
    card1Opacity.value = withDelay(200, withTiming(1, { duration: 600 }));
    card2Y.value = withDelay(400, withTiming(0, { duration: 600, easing: ease }));
    card2Opacity.value = withDelay(400, withTiming(1, { duration: 600 }));
  }, []);

  const card1Style = useAnimatedStyle(() => ({
    opacity: card1Opacity.value,
    transform: [{ translateY: card1Y.value }],
  }));
  const card2Style = useAnimatedStyle(() => ({
    opacity: card2Opacity.value,
    transform: [{ translateY: card2Y.value }],
  }));

  return (
    <View style={styles.illustrationBg}>
      {/* Carte 1 — destination */}
      <Animated.View style={[styles.card, styles.card1, card1Style]}>
        <View style={styles.cardOrangeBar} />
        <Text style={styles.cardDestination}>Tokyo, Japan</Text>
        <Text style={styles.cardSubtext}>7 jours · Avr 2025</Text>
      </Animated.View>
      {/* Carte 2 — suggestion IA */}
      <Animated.View style={[styles.card, styles.card2, card2Style]}>
        <Text style={styles.cardAiLabel}>Suggestion IA</Text>
        <Text style={styles.cardAiText}>Arashiyama & Shibuya</Text>
        <View style={styles.addButton}>
          <Text style={styles.addButtonText}>+ Add to plan</Text>
        </View>
      </Animated.View>
    </View>
  );
}

export default function OnboardingScreen1() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const illustrationHeight = height * 0.52;

  return (
    <View style={styles.container}>
      {/* Zone illustration */}
      <View style={[styles.illustrationArea, { height: illustrationHeight }]}>
        <PlanningIllustration />
      </View>

      {/* Bottom sheet contenu */}
      <View style={styles.contentSheet}>
        <SafeAreaView edges={['bottom']} style={styles.contentInner}>
          {/* Tag */}
          <View style={styles.tagPill}>
            <Text style={styles.tagText}>01 · Planification</Text>
          </View>

          {/* Titre — "intelligence" en italique orange */}
          <Text style={styles.title}>
            Voyagez avec une{' '}
            <Text style={styles.titleAccent}>intelligence</Text>
            {' '}qui vous comprend
          </Text>

          {/* Corps */}
          <Text style={styles.body}>
            Décrivez votre voyage en quelques mots. Vendrio crée un itinéraire sur-mesure, adapté à votre rythme et vos envies.
          </Text>

          {/* CTA */}
          <TouchableOpacity
            style={styles.button}
            onPress={() => router.push('/onboarding2')}
            activeOpacity={0.85}
          >
            <Text style={styles.buttonText}>Suivant →</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F5',
  },
  illustrationArea: {
    width: '100%',
    overflow: 'hidden',
  },
  illustrationBg: {
    flex: 1,
    backgroundColor: '#1A1A2E',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    width: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  card1: {
    overflow: 'hidden',
  },
  card2: {},
  cardOrangeBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: '#FF6B35',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  cardDestination: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 8,
  },
  cardSubtext: {
    fontSize: 13,
    color: '#AAAAAA',
    marginTop: 4,
  },
  cardAiLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#7C3AED',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  cardAiText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  addButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: 'flex-start',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  contentSheet: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 8,
  },
  contentInner: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 32,
    paddingBottom: 24,
  },
  tagPill: {
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF6B35',
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 26,
    fontWeight: '600',
    color: '#1A1A1A',
    lineHeight: 34,
    letterSpacing: -0.3,
    marginBottom: 14,
  },
  titleAccent: {
    fontStyle: 'italic',
    color: '#FF6B35',
  },
  body: {
    fontSize: 15,
    fontWeight: '400',
    color: '#666666',
    lineHeight: 23,
    marginBottom: 32,
    flex: 1,
  },
  button: {
    backgroundColor: '#FF6B35',
    borderRadius: 16,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
