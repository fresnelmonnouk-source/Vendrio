// ─────────────────────────────────────────────────────────────
// app/(profil)/historique.tsx — Vendrio V1.0
// Historique complet des voyages passés avec avis
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

// ─── Mock Data ────────────────────────────────────────────────

const MOCK_HISTORY = [
  {
    id: 'v-hist-1',
    title: 'Japon Authentique',
    destination: 'Tokyo · Kyoto · Osaka',
    startDate: '12 Juin 2026',
    endDate: '26 Juin 2026',
    duration: 14,
    status: 'upcoming',
    nps: null,
    imageUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=400&q=80',
    countries: ['🇯🇵'],
  },
  {
    id: 'v-hist-2',
    title: 'Bali Spirituel',
    destination: 'Ubud · Seminyak · Canggu',
    startDate: '10 Oct 2025',
    endDate: '24 Oct 2025',
    duration: 14,
    status: 'completed',
    nps: 9,
    imageUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=400&q=80',
    countries: ['🇮🇩'],
  },
  {
    id: 'v-hist-3',
    title: 'Maroc Impérial',
    destination: 'Marrakech · Fès · Chefchaouen',
    startDate: '1 Juil 2025',
    endDate: '12 Juil 2025',
    duration: 11,
    status: 'completed',
    nps: 8,
    imageUrl: 'https://images.unsplash.com/photo-1539635278303-d4002c07eae3?w=400&q=80',
    countries: ['🇲🇦'],
  },
];

type FilterStatus = 'all' | 'completed' | 'upcoming';

// ─── Trip Card ────────────────────────────────────────────────

const TripCard = ({
  voyage,
  onPress,
  onPosttrip,
}: {
  voyage: any;
  onPress: () => void;
  onPosttrip: () => void;
}) => {
  const isUpcoming = voyage?.status === 'upcoming';
  const isCompleted = voyage?.status === 'completed';

  if (!voyage) return null;

  return (
    <TouchableOpacity
      onPress={onPress}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-4 overflow-hidden"
      activeOpacity={0.85}
    >
      {/* Image */}
      <View className="relative h-36">
        {voyage.imageUrl ? (
          <Image source={{ uri: voyage.imageUrl }} className="w-full h-full" resizeMode="cover" />
        ) : (
          <View className="w-full h-full bg-gray-200 items-center justify-center">
            <Ionicons name="image-outline" size={32} color="#9CA3AF" />
          </View>
        )}
        <View className="absolute inset-0 bg-black/20" />

        {/* Status badge */}
        <View className="absolute top-3 left-3">
          {isUpcoming ? (
            <View className="bg-orange-500 rounded-full px-3 py-1">
              <Text className="text-white font-bold text-xs">À venir 🛫</Text>
            </View>
          ) : (
            <View className="bg-green-500 rounded-full px-3 py-1">
              <Text className="text-white font-bold text-xs">Terminé ✓</Text>
            </View>
          )}
        </View>

        {/* Countries flags */}
        <View className="absolute top-3 right-3 flex-row">
          {voyage.countries?.map((flag: string, i: number) => (
            <Text key={i} style={{ fontSize: 20 }} className="ml-1">
              {flag}
            </Text>
          ))}
        </View>

        {/* Duration */}
        <View className="absolute bottom-3 right-3 bg-black/50 rounded-full px-2 py-1 flex-row items-center">
          <Ionicons name="moon" size={11} color="white" />
          <Text className="text-white font-bold text-xs ml-1">{voyage.duration || 0} jours</Text>
        </View>
      </View>

      {/* Content */}
      <View className="p-4">
        <Text className="font-bold text-gray-800 text-base mb-0.5">{voyage.title || 'Voyage sans titre'}</Text>
        <Text className="text-gray-500 text-sm mb-3">{voyage.destination || 'Destination inconnue'}</Text>

        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Ionicons name="calendar-outline" size={14} color="#9CA3AF" />
            <Text className="text-gray-400 text-xs font-medium ml-1">{voyage.startDate || 'Date inconnue'}</Text>
          </View>

          {isCompleted && voyage.nps !== null && voyage.nps !== undefined && (
            <View className="flex-row items-center bg-amber-50 border border-amber-100 rounded-full px-3 py-1">
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text className="text-amber-700 font-bold text-xs ml-1">NPS {voyage.nps}/10</Text>
            </View>
          )}

          {isCompleted && (voyage.nps === null || voyage.nps === undefined) && (
            <TouchableOpacity
              onPress={onPosttrip}
              className="bg-primary rounded-full px-3 py-1 flex-row items-center"
              activeOpacity={0.8}
            >
              <Ionicons name="star-outline" size={12} color="white" />
              <Text className="text-white font-bold text-xs ml-1">Laisser un avis</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ─── Screen ───────────────────────────────────────────────────

export default function HistoriqueScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterStatus>('all');

  const filtered = MOCK_HISTORY.filter((v) => {
    if (filter === 'all') return true;
    return v.status === filter;
  });

  const completedCount = MOCK_HISTORY.filter((v) => v.status === 'completed').length;
  const totalDays = MOCK_HISTORY.reduce((sum, v) => sum + v.duration, 0);

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white px-6 pt-4 pb-4 border-b border-gray-100">
        <View className="flex-row items-center mb-4">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center mr-4"
          >
            <Ionicons name="arrow-back" size={22} color="#374151" />
          </TouchableOpacity>
          <Text className="font-bold text-gray-800 text-xl">Historique</Text>
        </View>

        {/* Stats rapides */}
        <View className="flex-row gap-4">
          <View className="flex-1 bg-orange-50 rounded-xl p-3">
            <Text className="text-primary font-bold text-xl">{MOCK_HISTORY.length}</Text>
            <Text className="text-gray-500 text-xs font-medium">Voyages</Text>
          </View>
          <View className="flex-1 bg-purple-50 rounded-xl p-3">
            <Text className="text-purple-600 font-bold text-xl">{completedCount}</Text>
            <Text className="text-gray-500 text-xs font-medium">Terminés</Text>
          </View>
          <View className="flex-1 bg-blue-50 rounded-xl p-3">
            <Text className="text-blue-600 font-bold text-xl">{totalDays}</Text>
            <Text className="text-gray-500 text-xs font-medium">Jours voyagés</Text>
          </View>
        </View>
      </View>

      {/* Filters */}
      <View className="flex-row px-4 pt-4 pb-2 gap-2">
        {(['all', 'upcoming', 'completed'] as FilterStatus[]).map((f) => {
          const labels: Record<FilterStatus, string> = {
            all: 'Tous',
            upcoming: 'À venir',
            completed: 'Terminés',
          };
          return (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              className={`px-4 py-2 rounded-full border ${filter === f ? 'bg-primary border-primary' : 'bg-white border-gray-200'}`}
            >
              <Text
                className={`font-bold text-sm ${filter === f ? 'text-white' : 'text-gray-600'}`}
              >
                {labels[f]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* List */}
      <ScrollView className="flex-1 px-4 pt-2" showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View className="items-center py-16">
            <Ionicons name="airplane-outline" size={48} color="#D1D5DB" />
            <Text className="text-gray-400 font-medium mt-4">
              Aucun voyage dans cette catégorie
            </Text>
          </View>
        ) : (
          filtered.map((voyage) => (
            <TripCard
              key={voyage.id}
              voyage={voyage}
              onPress={() => router.push(`/voyage/${voyage.id}`)}
              onPosttrip={() => router.push(`/posttrip/${voyage.id}`)}
            />
          ))
        )}
        <View className="h-12" />
      </ScrollView>
    </SafeAreaView>
  );
}
