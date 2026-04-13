// ─────────────────────────────────────────────────────────────
// app/(profil)/favoris.tsx — TravelFlow AI V1.0
// Destinations favorites sauvegardées par l'utilisateur
// ─────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

// ─── Mock Data ────────────────────────────────────────────────

const MOCK_FAVORIS = [
  {
    id: 'fav-1',
    destination: 'Kyoto',
    country: 'Japon 🇯🇵',
    description: 'Temples, geishas et jardins zen',
    imageUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=400&q=80',
    savedAt: '2026-03-14',
    tags: ['Culture', 'Nature', 'Gastronomie'],
  },
  {
    id: 'fav-2',
    destination: 'Bali',
    country: 'Indonésie 🇮🇩',
    description: 'Plages, rizières et temples hindous',
    imageUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=400&q=80',
    savedAt: '2026-02-08',
    tags: ['Plage', 'Spirituel', 'Bien-être'],
  },
  {
    id: 'fav-3',
    destination: 'Séoul',
    country: 'Corée du Sud 🇰🇷',
    description: 'Modernité, K-culture et street food',
    imageUrl: 'https://images.unsplash.com/photo-1538485399081-7191377e8241?w=400&q=80',
    savedAt: '2026-01-22',
    tags: ['Urbain', 'Gastronomie', 'Shopping'],
  },
];

// ─── Fav Card ─────────────────────────────────────────────────

const FavCard = ({
  fav,
  onPlanPress,
  onRemovePress,
}: {
  fav: (typeof MOCK_FAVORIS)[0];
  onPlanPress: () => void;
  onRemovePress: () => void;
}) => (
  <View className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-4 overflow-hidden">
    <View className="relative h-40">
      <Image source={{ uri: fav.imageUrl }} className="w-full h-full" resizeMode="cover" />
      <View className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

      {/* Remove button */}
      <TouchableOpacity
        onPress={onRemovePress}
        className="absolute top-3 right-3 w-8 h-8 bg-black/40 rounded-full items-center justify-center"
      >
        <Ionicons name="heart" size={18} color="#EF4444" />
      </TouchableOpacity>

      {/* Destination */}
      <View className="absolute bottom-3 left-4">
        <Text className="text-white font-bold text-xl">{fav.destination}</Text>
        <Text className="text-white/80 font-medium text-sm">{fav.country}</Text>
      </View>
    </View>

    <View className="p-4">
      <Text className="text-gray-600 text-sm mb-3">{fav.description}</Text>

      {/* Tags */}
      <View className="flex-row flex-wrap gap-2 mb-4">
        {fav.tags.map((tag) => (
          <View key={tag} className="bg-orange-50 border border-orange-100 rounded-full px-3 py-1">
            <Text className="text-primary font-medium text-xs">{tag}</Text>
          </View>
        ))}
      </View>

      {/* CTA */}
      <TouchableOpacity
        onPress={onPlanPress}
        className="bg-primary rounded-xl py-3 items-center flex-row justify-center"
        activeOpacity={0.85}
      >
        <Ionicons name="add-circle-outline" size={18} color="white" />
        <Text className="text-white font-bold text-sm ml-2">Planifier ce voyage</Text>
      </TouchableOpacity>
    </View>
  </View>
);

// ─── Screen ───────────────────────────────────────────────────

export default function FavorisScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white px-6 pt-4 pb-4 border-b border-gray-100 flex-row items-center">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center mr-4"
        >
          <Ionicons name="arrow-back" size={22} color="#374151" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="font-bold text-gray-800 text-xl">Mes Favoris</Text>
          <Text className="text-gray-500 text-sm">{MOCK_FAVORIS.length} destinations</Text>
        </View>
      </View>

      {MOCK_FAVORIS.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="heart-outline" size={56} color="#D1D5DB" />
          <Text className="font-bold text-gray-700 text-xl mt-6 mb-3 text-center">
            Aucun favori
          </Text>
          <Text className="text-gray-400 text-center leading-relaxed mb-8">
            Sauvegardez des destinations depuis l'onglet Explorer pour les retrouver ici.
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/explorer')}
            className="bg-primary rounded-full px-8 py-3"
          >
            <Text className="text-white font-bold">Explorer les destinations</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4" showsVerticalScrollIndicator={false}>
          <Text className="text-gray-400 text-xs font-medium mb-4 px-1">
            Appuyez sur ❤️ pour retirer des favoris
          </Text>
          {MOCK_FAVORIS.map((fav) => (
            <FavCard
              key={fav.id}
              fav={fav}
              onPlanPress={() => router.push('/creer')}
              onRemovePress={() => {}}
            />
          ))}
          <View className="h-12" />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
