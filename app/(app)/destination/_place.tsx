// Page de découverte d'une destination issue d'une recherche Google Places
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  StatusBar,
  Animated,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const { height } = Dimensions.get('window');

const TIPS = [
  { icon: 'camera-outline',    label: 'Photos & souvenirs',   desc: 'KIKO identifie les lieux en photo et traduit les panneaux en temps réel.' },
  { icon: 'language-outline',  label: 'Traduction vocale',    desc: 'Parlez, KIKO traduit instantanément dans la langue locale.' },
  { icon: 'map-outline',       label: 'Programme sur-mesure', desc: 'Un itinéraire complet généré en quelques secondes par l\'IA.' },
  { icon: 'shield-outline',    label: 'Passeport & visas',    desc: 'Vérification des documents et alertes d\'expiration automatiques.' },
];

export default function PlaceDetailScreen() {
  const { name, photo } = useLocalSearchParams<{ name: string; photo: string }>();
  const router = useRouter();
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
    <View className="flex-1 bg-white">
      <StatusBar barStyle="light-content" />

      {/* Hero */}
      <View style={{ height: height * 0.45 }}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} className="w-full h-full" resizeMode="cover" />
        ) : (
          <View className="w-full h-full bg-gray-300 items-center justify-center">
            <Ionicons name="globe-outline" size={64} color="#9CA3AF" />
          </View>
        )}
        <View className="absolute inset-0 bg-black/35" />

        {/* Bouton retour */}
        <SafeAreaView className="absolute top-0 left-0 right-0 px-6 pt-2">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>
        </SafeAreaView>

        {/* Nom de la destination */}
        <View className="absolute bottom-8 left-8 right-8">
          <Text className="text-white text-xs font-bold uppercase tracking-widest mb-1 opacity-80">
            Destination
          </Text>
          <Text
            className="text-white text-4xl font-bold leading-tight"
            style={{ fontFamily: 'PlayfairDisplay_700Bold' }}
          >
            {destinationName}
          </Text>
        </View>
      </View>

      {/* Contenu */}
      <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120 }}
        >
          <View className="px-6 pt-8">
            <Text className="text-xl font-bold text-gray-900 mb-1">
              Voyager à {destinationName}
            </Text>
            <Text className="text-gray-500 text-base leading-relaxed mb-8">
              Laisse KIKO préparer ton aventure à {destinationName} — programme jour par jour, traductions, bons plans et bien plus.
            </Text>

            {/* Ce que KIKO peut faire */}
            <Text className="text-base font-bold text-gray-800 mb-4">Ce que KIKO fera pour toi</Text>
            {TIPS.map((tip) => (
              <View
                key={tip.label}
                className="flex-row items-start mb-5 bg-orange-50 p-4 rounded-2xl border border-orange-100"
              >
                <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center mr-4 mt-0.5">
                  <Ionicons name={tip.icon as any} size={20} color="#FF6B35" />
                </View>
                <View className="flex-1">
                  <Text className="font-bold text-gray-800 mb-0.5">{tip.label}</Text>
                  <Text className="text-gray-500 text-sm leading-relaxed">{tip.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </Animated.View>

      {/* CTA fixe */}
      <View
        className="absolute bottom-0 w-full px-6 pb-10 pt-4 border-t border-gray-100"
        style={{ backgroundColor: 'rgba(255,255,255,0.97)' }}
      >
        <TouchableOpacity
          className="bg-primary h-16 rounded-full flex-row items-center justify-center shadow-lg shadow-primary/30"
          onPress={() => router.push(`/creer?prefilledDestination=${encodeURIComponent(destinationName)}`)}
          activeOpacity={0.85}
        >
          <Ionicons name="sparkles-outline" size={22} color="white" style={{ marginRight: 8 }} />
          <Text className="text-white font-bold text-lg">Planifier avec KIKO</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
