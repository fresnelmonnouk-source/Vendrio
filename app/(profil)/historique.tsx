// ─────────────────────────────────────────────────────────────
// app/(profil)/historique.tsx — Vendrio V1.0
// Historique complet des voyages passés avec avis
// ─────────────────────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { voyageService } from '../../services/voyageService';
import { Voyage } from '../../types/voyage';

// Suppression de date-fns pour éviter les problèmes de dépendances manquantes



type FilterStatus = 'all' | 'completed' | 'upcoming';

// ─── Trip Card ────────────────────────────────────────────────

const TripCard = ({
  voyage,
  onPress,
  onPosttrip,
}: {
  voyage: Voyage;
  onPress: () => void;
  onPosttrip: () => void;
}) => {
  const isUpcoming = voyage?.status === 'draft' || voyage?.status === 'preparing';
  const isCompleted = voyage?.status === 'completed';
  const isCancelled = voyage?.status === 'cancelled';

  if (!voyage) return null;

  // Calculer la durée nativement sans date-fns
  const start = new Date(voyage.startDate);
  const end = new Date(voyage.endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const duration = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 0;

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
          ) : isCompleted ? (
            <View className="bg-green-500 rounded-full px-3 py-1">
              <Text className="text-white font-bold text-xs">Terminé ✓</Text>
            </View>
          ) : (
            <View className="bg-red-500 rounded-full px-3 py-1">
              <Text className="text-white font-bold text-xs">Annulé ✕</Text>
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
          <Text className="text-white font-bold text-xs ml-1">{duration} jours</Text>
        </View>
      </View>

      {/* Content */}
      <View className="p-4">
        <Text className="font-bold text-gray-800 text-base mb-0.5">{voyage.title || 'Voyage sans titre'}</Text>
        <Text className="text-gray-500 text-sm mb-3">{voyage.destination || 'Destination inconnue'}</Text>

        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Ionicons name="calendar-outline" size={14} color="#9CA3AF" />
            <Text className="text-gray-400 text-xs font-medium ml-1">
              {new Date(voyage.startDate).toLocaleDateString()}
            </Text>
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
  const [voyages, setVoyages] = useState<Voyage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadVoyages();
  }, []);

  const loadVoyages = async () => {
    try {
      const { data, error } = await voyageService.getVoyages();
      if (error) throw error;
      setVoyages(data || []);
    } catch (err) {
      console.error('[Historique] Erreur chargement:', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = voyages.filter((v) => {
    if (filter === 'all') return true;
    if (filter === 'upcoming') return v.status === 'preparing' || v.status === 'draft';
    return v.status === filter;
  });

  const completedCount = voyages.filter((v) => v.status === 'completed').length;
  const totalDays = voyages.reduce((sum, v) => {
    const start = new Date(v.startDate).getTime();
    const end = new Date(v.endDate).getTime();
    const days = Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24)) || 0;
    return sum + days;
  }, 0);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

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
            <Text className="text-primary font-bold text-xl">{voyages.length}</Text>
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
