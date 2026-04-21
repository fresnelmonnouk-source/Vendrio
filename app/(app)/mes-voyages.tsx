import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useVoyageStore } from '../../stores/voyageStore';
import { useAuthStore } from '../../stores/authStore';
import { Voyage } from '../../types/voyage';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=600&auto=format&fit=crop';

type TabType = 'en_cours' | 'a_venir' | 'passes';

export default function MesVoyagesScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('en_cours');
  const { voyages, fetchVoyages, isLoading, deleteVoyage } = useVoyageStore();
  const { profile } = useAuthStore();

  useFocusEffect(
    useCallback(() => {
      fetchVoyages();
    }, [])
  );

  const getFilteredVoyages = () => {
    switch (activeTab) {
      case 'en_cours':
        return voyages.filter((v) => v.status === 'active' || v.status === 'preparing');
      case 'a_venir':
        return voyages.filter((v) => v.status === 'draft'); // Ou selon la date
      case 'passes':
        return voyages.filter((v) => v.status === 'completed');
      default:
        return [];
    }
  };

  const filteredVoyages = getFilteredVoyages();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 pt-4 pb-2 flex-row justify-between items-center">
        <Text className="text-2xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
          Mes voyages
        </Text>
        <View className="flex-row items-center space-x-8">
          <TouchableOpacity onPress={() => router.push('/notifications')}>
            <Ionicons name="notifications-outline" size={24} color="black" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/profil')}
            className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden border-2 border-primary/20"
          >
            {profile?.avatarUrl ? (
              <Image source={{ uri: profile.avatarUrl }} className="w-full h-full" />
            ) : (
              <View className="w-full h-full items-center justify-center bg-primary/10">
                <Text className="text-primary font-bold text-lg">
                  {profile?.firstName?.charAt(0)?.toUpperCase() || '?'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View className="flex-row px-6 mb-4 mt-2">
        <TouchableOpacity
          className={`pb-2 mr-6 ${activeTab === 'en_cours' ? 'border-b-2 border-primary' : ''}`}
          onPress={() => setActiveTab('en_cours')}
        >
          <Text
            className={`font-bold ${activeTab === 'en_cours' ? 'text-primary' : 'text-gray-400'}`}
          >
            En cours
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`pb-2 mr-6 ${activeTab === 'a_venir' ? 'border-b-2 border-primary' : ''}`}
          onPress={() => setActiveTab('a_venir')}
        >
          <Text
            className={`font-bold ${activeTab === 'a_venir' ? 'text-primary' : 'text-gray-400'}`}
          >
            À venir
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`pb-2 ${activeTab === 'passes' ? 'border-b-2 border-primary' : ''}`}
          onPress={() => setActiveTab('passes')}
        >
          <Text
            className={`font-bold ${activeTab === 'passes' ? 'text-primary' : 'text-gray-400'}`}
          >
            Passés
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#FF6B35" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1 px-6 pt-2">
          {filteredVoyages.length > 0 ? (
            filteredVoyages.map((voyage) => (
              <VoyageCard
                key={voyage.id}
                voyage={voyage}
                onPress={() => router.push(`/voyage/${voyage.id}` as any)}
                onDelete={() => {
                  Alert.alert(
                    'Supprimer ce voyage',
                    `Voulez-vous vraiment supprimer "${voyage.title}" ? Cette action est irréversible.`,
                    [
                      { text: 'Annuler', style: 'cancel' },
                      { text: 'Supprimer', style: 'destructive', onPress: () => deleteVoyage(voyage.id) },
                    ]
                  );
                }}
              />
            ))
          ) : (
            <View className="flex-1 justify-center items-center py-20">
              <View className="w-24 h-24 bg-gray-50 rounded-full items-center justify-center mb-6">
                <Ionicons name="airplane-outline" size={48} color="#D1D5DB" />
              </View>
              <Text className="text-xl font-bold text-gray-800 mb-2">Aucun voyage</Text>
              <Text className="text-gray-500 text-center mb-8">
                {activeTab === 'en_cours'
                  ? "Vous n'avez pas de voyage en préparation."
                  : activeTab === 'a_venir'
                    ? "Vous n'avez pas de voyage planifié."
                    : "Vous n'avez pas encore terminé de voyage."}
              </Text>

              <TouchableOpacity
                className="bg-primary px-6 py-3 rounded-full flex-row items-center shadow-sm shadow-orange-300"
                onPress={() => router.push('/creer')}
              >
                <Ionicons name="add" size={20} color="white" className="mr-2" />
                <Text className="text-white font-bold">Créer un voyage</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function VoyageCard({ voyage, onPress, onDelete }: { voyage: Voyage; onPress: () => void; onDelete: () => void }) {
  const isCompleted = voyage.status === 'completed';
  const imageUrl = voyage.imageUrl || FALLBACK_IMAGE;

  const today = Date.now();
  const startMs = new Date(voyage.startDate).getTime();
  const endMs = new Date(voyage.endDate).getTime();

  const daysUntilStart = Math.ceil((startMs - today) / 86400000);

  let progressPct = 0;
  if (voyage.status === 'active') {
    const total = endMs - startMs;
    const elapsed = today - startMs;
    progressPct = total > 0 ? Math.min(100, Math.max(0, Math.round((elapsed / total) * 100))) : 0;
  } else if (voyage.status === 'preparing') {
    const createdMs = new Date(voyage.createdAt).getTime();
    const planningTotal = startMs - createdMs;
    const planningElapsed = today - createdMs;
    progressPct = planningTotal > 0 ? Math.min(100, Math.max(0, Math.round((planningElapsed / planningTotal) * 100))) : 0;
  }

  return (
    <TouchableOpacity
      className="bg-white rounded-3xl overflow-hidden mb-6 border border-gray-100 shadow-sm shadow-gray-100"
      onPress={onPress}
    >
      <View className="h-40 relative">
        <Image source={{ uri: imageUrl }} className="w-full h-full bg-gray-200" />
        {!isCompleted && daysUntilStart > 0 && (
          <View className="absolute top-4 left-4 bg-white/90 px-3 py-1 rounded-full">
            <Text className="font-bold text-xs text-primary">J-{daysUntilStart}</Text>
          </View>
        )}
        <TouchableOpacity
          className="absolute top-4 right-4 bg-white/90 w-8 h-8 rounded-full items-center justify-center"
          onPress={(e) => { e.stopPropagation(); onDelete(); }}
        >
          <Ionicons name="trash-outline" size={16} color="#EF4444" />
        </TouchableOpacity>
      </View>
      <View className="p-5">
        <Text className="text-xl font-bold mb-1" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
          {voyage.title}
        </Text>
        <Text className="text-gray-500 text-sm mb-4">
          {new Date(voyage.startDate).toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short',
          })}{' '}
          -{' '}
          {new Date(voyage.endDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
        </Text>

        {!isCompleted ? (
          <View>
            <View className="flex-row justify-between items-center mb-1">
              <Text className="text-xs font-semibold text-gray-500">Progression</Text>
              <Text className="text-xs font-bold text-primary">{progressPct}%</Text>
            </View>
            <View className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <View className="h-full bg-primary rounded-full" style={{ width: `${progressPct}%` }} />
            </View>
          </View>
        ) : (
          <View className="flex-row items-center mt-2">
            <View className="bg-green-50 px-2 py-1 rounded border border-green-100 flex-row items-center">
              <Ionicons name="checkmark-circle" size={14} color="#10B981" className="mr-1" />
              <Text className="text-green-600 text-xs font-bold">Terminé</Text>
            </View>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}
