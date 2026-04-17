// Écran 3 — Gratuit & liberté
// Tag: 03 · Liberté · Accent: #1D9E75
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle, Ellipse, Line, Path } from 'react-native-svg';

function GlobeIllustration() {
  return (
    <Svg width={220} height={220} viewBox="0 0 220 220">
      {/* Globe — cercle principal */}
      <Circle cx={110} cy={110} r={90} fill="none" stroke="rgba(29,158,117,0.3)" strokeWidth={1.5} />
      <Circle cx={110} cy={110} r={90} fill="rgba(29,158,117,0.06)" />

      {/* Lignes de latitude */}
      {[-48, -24, 0, 24, 48].map((offset, i) => (
        <Ellipse
          key={i}
          cx={110}
          cy={110 + offset}
          rx={Math.sqrt(90 * 90 - offset * offset)}
          ry={12}
          fill="none"
          stroke="rgba(29,158,117,0.2)"
          strokeWidth={1}
        />
      ))}

      {/* Méridien central */}
      <Ellipse cx={110} cy={110} rx={36} ry={90} fill="none" stroke="rgba(29,158,117,0.2)" strokeWidth={1} />

      {/* Route en pointillés orange entre 3 destinations */}
      <Path
        d="M 60 140 Q 90 80, 130 100 Q 160 115, 175 75"
        fill="none"
        stroke="#FF6B35"
        strokeWidth={2}
        strokeDasharray="5,4"
        strokeLinecap="round"
      />

      {/* Pins de destination */}
      <Circle cx={60} cy={140} r={5} fill="#FF6B35" />
      <Circle cx={130} cy={100} r={5} fill="#FF6B35" />
      <Circle cx={175} cy={75} r={5} fill="#FF6B35" />

      {/* Badge "100% Gratuit" */}
      <Circle cx={110} cy={32} r={24} fill="#1D9E75" />
      <Circle cx={110} cy={32} r={22} fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth={1} />
    </Svg>
  );
}

export default function OnboardingScreen3() {
  const router = useRouter();

  const globeScale = useRef(new RNAnimated.Value(0.7)).current;
  const globeOpacity = useRef(new RNAnimated.Value(0)).current;
  const contentOpacity = useRef(new RNAnimated.Value(0)).current;
  const contentY = useRef(new RNAnimated.Value(20)).current;

  useEffect(() => {
    RNAnimated.sequence([
      RNAnimated.parallel([
        RNAnimated.spring(globeScale, { toValue: 1, useNativeDriver: true, tension: 50, friction: 8 }),
        RNAnimated.timing(globeOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
      RNAnimated.parallel([
        RNAnimated.timing(contentOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        RNAnimated.timing(contentY, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const handleFinish = async () => {
    await AsyncStorage.setItem('@vendrio_onboarding_done', 'true');
    router.replace('/login');
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Tag */}
        <View style={styles.tagPill}>
          <Text style={styles.tagText}>03 · Liberté</Text>
        </View>

        {/* Globe animé */}
        <View style={styles.globeContainer}>
          <RNAnimated.View style={{ transform: [{ scale: globeScale }], opacity: globeOpacity }}>
            <GlobeIllustration />
          </RNAnimated.View>
          {/* Badge texte "100% Gratuit" */}
          <View style={styles.badge}>
            <Text style={styles.badgeText}>100% Gratuit</Text>
          </View>
        </View>

        {/* Contenu */}
        <RNAnimated.View style={{ opacity: contentOpacity, transform: [{ translateY: contentY }] }}>
          {/* Titre */}
          <Text style={styles.title}>
            Explorez le monde,{'\n'}<Text style={styles.titleAccent}>sans limites</Text>
          </Text>

          {/* Corps */}
          <Text style={styles.body}>
            Vendrio est entièrement gratuit. Planifiez, traduisez, naviguez. Aucun abonnement, aucune surprise. Juste le voyage.
          </Text>
        </RNAnimated.View>

        {/* Bouton CTA — coche ✓ */}
        <TouchableOpacity style={styles.button} onPress={handleFinish} activeOpacity={0.85}>
          <Text style={styles.buttonCheck}>✓</Text>
          <Text style={styles.buttonText}>C'est parti</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1f0d',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 32,
  },
  tagPill: {
    backgroundColor: 'rgba(29, 158, 117, 0.2)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1D9E75',
    letterSpacing: 0.3,
  },
  globeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    flex: 1,
  },
  badge: {
    position: 'absolute',
    top: 8,
    backgroundColor: '#1D9E75',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 36,
    letterSpacing: -0.3,
    marginBottom: 14,
  },
  titleAccent: {
    fontStyle: 'italic',
    color: '#1D9E75',
  },
  body: {
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.55)',
    lineHeight: 23,
    marginBottom: 32,
  },
  button: {
    backgroundColor: '#1D9E75',
    borderRadius: 16,
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#1D9E75',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonCheck: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
