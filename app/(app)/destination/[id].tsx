import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { explorerService, ExplorerDestination } from '../../../services/explorerService';

const { width, height } = Dimensions.get('window');

export default function DestinationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [dest, setDest] = useState<ExplorerDestination | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    const { data, error } = await explorerService.getDestinationById(id);
    if (data) {
      setDest(data);
      setIsFavorite(data.isFavorite || false);
    }
    setLoading(false);
  };

  const handleToggleFavorite = async () => {
    if (!dest) return;
    const { success, isFavorite: newStatus } = await explorerService.toggleFavorite(dest.id);
    if (success) {
      setIsFavorite(newStatus || false);
    }
  };

  const handlePlanTrip = () => {
    if (!dest) return;
    // Rediriger vers Créer avec le paramètre de destination
    router.replace({
      pathname: '/creer',
      params: { prefilledDestination: dest.name }
    } as any);
  };

  if (loading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  if (!dest) {
    return (
      <View className="flex-1 bg-white items-center justify-center p-10">
        <Text className="text-gray-500 text-center">Destination introuvable.</Text>
        <TouchableOpacity className="mt-4" onPress={() => router.back()}>
          <Text className="text-primary font-bold">Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <StatusBar barStyle="light-content" />
      
      {/* Hero Image */}
      <View className="absolute top-0 w-full h-[60%]">
        <Image source={{ uri: dest.imageUrl }} className="w-full h-full" />
        <View className="absolute inset-0 bg-black/30" />
      </View>

      {/* Header Buttons */}
      <SafeAreaView className="flex-row justify-between px-6 pt-2 z-10">
        <TouchableOpacity 
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
        >
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          onPress={handleToggleFavorite}
          className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
        >
          <Ionicons 
            name={isFavorite ? "heart" : "heart-outline"} 
            size={24} 
            color={isFavorite ? "#FF6B35" : "white"} 
          />
        </TouchableOpacity>
      </SafeAreaView>

      <ScrollView 
        className="flex-1" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: height * 0.4 }}
      >
        <View className="bg-white rounded-t-[40px] px-8 pt-10 pb-32">
          {/* Title and Category */}
          <View className="flex-row justify-between items-start mb-6">
            <View className="flex-1">
              <Text className="text-xs font-bold text-primary uppercase tracking-widest mb-1">
                {dest.category}
              </Text>
              <Text className="text-[32px] font-bold text-gray-900 leading-tight" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
                {dest.name}
              </Text>
            </View>
            <View className="bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
              <Text className="text-primary font-bold">{dest.budgetLevel}</Text>
            </View>
          </View>

          {/* Intro description */}
          <Text className="text-gray-600 text-lg leading-relaxed mb-8 font-body">
            {dest.description}
          </Text>

          {/* Stats Badges */}
          <View className="flex-row justify-between mb-10">
            <View className="items-center bg-gray-50 rounded-2xl p-4 w-[30%]">
              <Ionicons name="calendar-outline" size={20} color="#FF6B35" className="mb-2" />
              <Text className="text-[10px] text-gray-400 font-bold uppercase mb-1">Meilleur moment</Text>
              <Text className="text-xs font-bold text-gray-800 text-center">{dest.bestTime}</Text>
            </View>
            <View className="items-center bg-gray-50 rounded-2xl p-4 w-[30%]">
              <Ionicons name="time-outline" size={20} color="#FF6B35" className="mb-2" />
              <Text className="text-[10px] text-gray-400 font-bold uppercase mb-1">Durée idéale</Text>
              <Text className="text-xs font-bold text-gray-800 text-center">{dest.duration}</Text>
            </View>
            <View className="items-center bg-gray-50 rounded-2xl p-4 w-[30%]">
              <Ionicons name="star-outline" size={20} color="#FF6B35" className="mb-2" />
              <Text className="text-[10px] text-gray-400 font-bold uppercase mb-1">Note globale</Text>
              <Text className="text-xs font-bold text-gray-800 text-center">4.9/5</Text>
            </View>
          </View>

          {/* Top Experiences */}
          <View className="mb-8">
            <Text className="text-xl font-bold text-gray-900 mb-6">Top Expériences</Text>
            {dest.experiences.map((exp, index) => (
              <View key={index} className="flex-row items-center mb-5 bg-gray-50 p-4 rounded-2xl border border-gray-100 shadow-sm shadow-gray-100">
                <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center mr-4">
                  <Text className="text-primary font-bold text-lg">{index + 1}</Text>
                </View>
                <Text className="flex-1 text-gray-700 font-medium text-base">{exp}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Footer CTA */}
      <BlurView 
        intensity={80} 
        tint="light" 
        className="absolute bottom-0 w-full px-8 pb-10 pt-5 border-t border-gray-100"
      >
        <TouchableOpacity 
          className="bg-primary h-16 rounded-full flex-row items-center justify-center shadow-lg shadow-primary/30"
          onPress={handlePlanTrip}
        >
          <Text className="text-white font-bold text-lg mr-2">Planifier ce voyage avec KIKO</Text>
          <Ionicons name="arrow-forward" size={20} color="white" />
        </TouchableOpacity>
      </BlurView>
    </View>
  );
}
