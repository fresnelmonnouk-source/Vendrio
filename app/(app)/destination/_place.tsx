// Page de découverte d'une destination issue d'une recherche Google Places
import React, { useEffect, useRef } from 'react';
import { View, ScrollView, Animated } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Camera, Translate, MapTrifold, ShieldCheck, Globe } from 'phosphor-react-native';
import { Txt, Button, BackButton, useTheme } from '../../../components/ui';
import { PhotoBackdrop } from '../../../components/explorer/PhotoBackdrop';

const TIPS = [
  { Icon: Camera,     label: 'Photos & souvenirs',   desc: 'KIKO identifie les lieux en photo et traduit les panneaux en temps réel.' },
  { Icon: Translate,  label: 'Traduction vocale',    desc: 'Parlez, KIKO traduit instantanément dans la langue locale.' },
  { Icon: MapTrifold, label: 'Programme sur-mesure', desc: 'Un itinéraire complet généré en quelques secondes par l\'IA.' },
  { Icon: ShieldCheck, label: 'Passeport & visas',   desc: 'Vérification des documents et alertes d\'expiration automatiques.' },
];

export default function PlaceDetailScreen() {
  const { name, photo } = useLocalSearchParams<{ name: string; photo: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c, accentText } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const destinationName = name ? decodeURIComponent(name) : 'Destination';
  const photoUrl = photo ? decodeURIComponent(photo) : '';

  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style="light" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Hero */}
        <PhotoBackdrop uri={photoUrl} scrim="both" style={{ height: 340 }}>
          {!photoUrl ? (
            <View className="absolute inset-0 items-center justify-center">
              <Globe size={64} color={c.textFaint} />
            </View>
          ) : null}
          <View className="flex-1 justify-end px-4 pb-6">
            <Txt variant="section" tone="accent" className="mb-1">
              Destination
            </Txt>
            <Txt variant="h1Hero" style={{ color: '#F3EFE7' }} numberOfLines={2}>
              {destinationName}
            </Txt>
          </View>
        </PhotoBackdrop>

        {/* Contenu */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }} className="px-4 pt-6">
          <Txt variant="cardTitle" className="mb-1">
            Voyager à {destinationName}
          </Txt>
          <Txt variant="body" tone="muted" className="mb-8">
            Laisse KIKO préparer ton aventure à {destinationName} — programme jour par jour, traductions, bons plans et bien plus.
          </Txt>

          <Txt variant="section" tone="muted" className="mb-3">
            Ce que KIKO fera pour toi
          </Txt>
          {TIPS.map(({ Icon, label, desc }) => (
            <View
              key={label}
              className="flex-row items-start mb-3 bg-v-surface p-4 rounded-[20px] border border-v-border"
            >
              <View className="w-[40px] h-[40px] rounded-[14px] bg-v-accent-tint items-center justify-center mr-3">
                <Icon size={20} color={accentText} />
              </View>
              <View className="flex-1">
                <Txt variant="rowTitle" className="mb-0.5">{label}</Txt>
                <Txt variant="bodySm" tone="muted">{desc}</Txt>
              </View>
            </View>
          ))}
        </Animated.View>
      </ScrollView>

      {/* Retour */}
      <View pointerEvents="box-none" className="absolute left-0 right-0 px-4" style={{ top: insets.top + 8 }}>
        <View className="items-start">
          <BackButton />
        </View>
      </View>

      {/* CTA fixe */}
      <View
        className="absolute bottom-0 left-0 right-0 px-4 pt-3 bg-v-bg border-t border-v-border"
        style={{ paddingBottom: Math.max(insets.bottom, 12) + 4 }}
      >
        <Button
          label="Créer mon carnet avec KIKO"
          onPress={() => router.push(`/creer?prefilledDestination=${encodeURIComponent(destinationName)}`)}
        />
      </View>
    </View>
  );
}
