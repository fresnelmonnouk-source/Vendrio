// Écran 2 — CoPilot & naming du compagnon
// Tag: 02 · CoPilot · Accent: #7C3AED
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated as RNAnimated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import WindSymbol from '../../components/WindSymbol';

const EXAMPLE_NAMES = ['Zéphyr', 'Luna', 'Atlas', 'Nori', 'Rio', 'Kai', 'Mira'];

export default function OnboardingScreen2() {
  const router = useRouter();
  const [companionName, setCompanionName] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [error, setError] = useState(false);

  // Animation de l'orbe central
  const orbeScale = useRef(new RNAnimated.Value(0.8)).current;
  const orbeOpacity = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    // Animation d'entrée de l'orbe
    RNAnimated.parallel([
      RNAnimated.spring(orbeScale, { toValue: 1, useNativeDriver: true, tension: 50, friction: 8 }),
      RNAnimated.timing(orbeOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();

    // Cycle du placeholder animé
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % EXAMPLE_NAMES.length);
    }, 1800);

    return () => clearInterval(interval);
  }, []);

  const handleNext = async () => {
    if (!companionName.trim()) {
      setError(true);
      return;
    }
    await AsyncStorage.setItem('@vendrio_companion_name', companionName.trim());
    router.push('/onboarding3');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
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
          Donne un <Text style={styles.titleAccent}>nom</Text> à ton compagnon de voyage
        </Text>

        {/* Corps */}
        <Text style={styles.body}>
          Traduction, voix, photo, texte — ton CoPilot IA t'accompagne partout. Et parce qu'il est le tien, c'est toi qui le nommes.
        </Text>

        {/* Champ de saisie */}
        <View style={[styles.inputWrapper, error && styles.inputWrapperError]}>
          <TextInput
            style={styles.input}
            value={companionName}
            onChangeText={(text) => { setCompanionName(text); setError(false); }}
            placeholder={EXAMPLE_NAMES[placeholderIndex]}
            placeholderTextColor="rgba(255,255,255,0.35)"
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={handleNext}
          />
        </View>
        {error && (
          <Text style={styles.errorText}>Choisis un nom pour continuer</Text>
        )}

        {/* CTA */}
        <TouchableOpacity
          style={[styles.button, !companionName.trim() && styles.buttonDisabled]}
          onPress={handleNext}
          activeOpacity={0.85}
        >
          <Text style={styles.buttonText}>Continuer →</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#100820',
  },
  safeArea: {
    flex: 1,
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
  inputWrapper: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.4)',
    paddingHorizontal: 18,
    height: 56,
    justifyContent: 'center',
    marginBottom: 8,
  },
  inputWrapperError: {
    borderColor: '#FF6B35',
  },
  input: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '400',
  },
  errorText: {
    fontSize: 13,
    color: '#FF6B35',
    marginBottom: 16,
    marginLeft: 4,
  },
  button: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
