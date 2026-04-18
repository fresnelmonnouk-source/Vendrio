// Écran 2 — CoPilot & présentation du compagnon
// Tag: 02 · CoPilot · Accent: #7C3AED
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated as RNAnimated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import WindSymbol from '../../components/WindSymbol';

const EXAMPLE_NAMES = ['Zéphyr', 'Luna', 'Atlas', 'Nori', 'Rio', 'Kai', 'Mira'];

export default function OnboardingScreen2() {
  const router = useRouter();

  // Animation de l'orbe central
  const orbeScale = useRef(new RNAnimated.Value(0.8)).current;
  const orbeOpacity = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    RNAnimated.parallel([
      RNAnimated.spring(orbeScale, { toValue: 1, useNativeDriver: true, tension: 50, friction: 8 }),
      RNAnimated.timing(orbeOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleNext = () => {
    router.push('/onboarding3');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Tag */}
      <View style={styles.tagPill}>
        <Text style={styles.tagText}>02 · CoPilot</Text>
      </View>

      {/* Orbe central avec symbole vent */}
      <View style={styles.orbeContainer}>
        <RNAnimated.View
          style={[
            styles.orbe,
            { transform: [{ scale: orbeScale }], opacity: orbeOpacity },
          ]}
        >
          <WindSymbol size={72} color="white" useGradient={false} />
        </RNAnimated.View>
        <Text style={styles.orbeQuestion}>qui suis-je ?</Text>

        {/* Bulles de noms flottants */}
        <View style={styles.bubbles}>
          {EXAMPLE_NAMES.slice(0, 4).map((name, i) => (
            <View key={name} style={[styles.bubble, i % 2 === 0 ? styles.bubbleLeft : styles.bubbleRight]}>
              <Text style={styles.bubbleText}>{name}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Titre */}
      <Text style={styles.title}>
        Rencontre ton <Text style={styles.titleAccent}>CoPilot</Text> de voyage
      </Text>

      {/* Corps */}
      <Text style={styles.body}>
        Traduction, voix, photo, texte — ton CoPilot IA t'accompagne partout. Tu pourras lui donner un nom lors de la création de ton compte.
      </Text>

      {/* CTA */}
      <TouchableOpacity
        style={styles.button}
        onPress={handleNext}
        activeOpacity={0.85}
      >
        <Text style={styles.buttonText}>Continuer →</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#100820',
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 24,
  },
  tagPill: {
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A78BFA',
    letterSpacing: 0.3,
  },
  orbeContainer: {
    alignItems: 'center',
    marginBottom: 32,
    position: 'relative',
  },
  orbe: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 12,
  },
  orbeQuestion: {
    marginTop: 12,
    fontSize: 14,
    fontStyle: 'italic',
    color: 'rgba(255,255,255,0.3)',
    letterSpacing: 0.5,
  },
  bubbles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
    justifyContent: 'center',
  },
  bubble: {
    backgroundColor: 'rgba(124, 58, 237, 0.25)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.4)',
  },
  bubbleLeft: {},
  bubbleRight: {},
  bubbleText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    fontWeight: '400',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 32,
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  titleAccent: {
    fontStyle: 'italic',
    color: '#A78BFA',
  },
  body: {
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.55)',
    lineHeight: 22,
    marginBottom: 28,
  },
  button: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 'auto',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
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
