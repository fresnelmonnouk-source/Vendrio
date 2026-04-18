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
  Modal,
  FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { explorerService, ExplorerDestination } from '../../../services/explorerService';
import { unsplashService, UnsplashPhoto } from '../../../services/unsplashService';

const { height } = Dimensions.get('window');

export default function DestinationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [dest, setDest] = useState<ExplorerDestination | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [expModal, setExpModal] = useState<{ visible: boolean; title: string; photos: UnsplashPhoto[]; loading: boolean }>({
    visible: false, title: '', photos: [], loading: false,
  });

  const handleExpPress = async (exp: string) => {
    setExpModal({ visible: true, title: exp, photos: [], loading: true });
    const photos = await unsplashService.searchDestinationPhotos(`${dest?.name || ''} ${exp}`);
    setExpModal(prev => ({ ...prev, photos, loading: false }));
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    const { data } = await explorerService.getDestinationById(id);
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
              {(dest.country || dest.continent) ? (
                <View className="flex-row items-center mt-1.5">
                  <Ionicons name="location-outline" size={13} color="#9CA3AF" />
                  <Text className="text-gray-400 text-xs ml-1">
                    {[dest.country, dest.continent].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              ) : null}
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
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-xl font-bold text-gray-900">Top Expériences</Text>
              <View className="flex-row items-center bg-orange-50 px-3 py-1.5 rounded-full border border-orange-100">
                <Ionicons name="camera-outline" size={14} color="#FF6B35" />
                <Text className="text-primary text-xs font-bold ml-1">Appuyez pour les photos</Text>
              </View>
            </View>
            {dest.experiences.map((exp, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => handleExpPress(exp)}
                activeOpacity={0.75}
                className="flex-row items-center mb-4 bg-gray-50 p-4 rounded-2xl border border-gray-100"
              >
                <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center mr-4">
                  <Text className="text-primary font-bold text-lg">{index + 1}</Text>
                </View>
                <Text className="flex-1 text-gray-700 font-medium text-base">{exp}</Text>
                <Ionicons name="images-outline" size={20} color="#FF6B35" />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Modal photos expérience */}
      <Modal
        visible={expModal.visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setExpModal(prev => ({ ...prev, visible: false }))}
      >
        <View className="flex-1 bg-white">
          {/* Header modal */}
          <View className="flex-row items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
            <Text className="text-lg font-bold text-gray-900 flex-1 mr-4" numberOfLines={2}>
              {expModal.title}
            </Text>
            <TouchableOpacity
              onPress={() => setExpModal(prev => ({ ...prev, visible: false }))}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
            >
              <Ionicons name="close" size={20} color="#374151" />
            </TouchableOpacity>
          </View>

          {expModal.loading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color="#FF6B35" />
              <Text className="text-gray-400 mt-3">Chargement des photos…</Text>
            </View>
          ) : expModal.photos.length === 0 ? (
            <View className="flex-1 items-center justify-center px-10">
              <Ionicons name="images-outline" size={56} color="#D1D5DB" />
              <Text className="text-gray-400 mt-4 text-center">Aucune photo disponible pour cette expérience</Text>
            </View>
          ) : (
            <FlatList
              data={expModal.photos}
              keyExtractor={item => item.id}
              numColumns={2}
              contentContainerStyle={{ padding: 12 }}
              columnWrapperStyle={{ gap: 8, marginBottom: 8 }}
              renderItem={({ item }) => (
                <View className="flex-1">
                  <Image
                    source={{ uri: item.urls.regular }}
                    style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }}
                    className="bg-gray-200"
                  />
                  <Text className="text-gray-400 text-[10px] mt-1 ml-1" numberOfLines={1}>
                    © {item.user.name}
                  </Text>
                </View>
              )}
            />
          )}
        </View>
      </Modal>

      {/* Footer CTA */}
      <View
        className="absolute bottom-0 w-full px-8 pb-10 pt-5 border-t border-gray-100"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
      >
        <TouchableOpacity 
          className="bg-primary h-16 rounded-full flex-row items-center justify-center shadow-lg shadow-primary/30"
          onPress={handlePlanTrip}
        >
          <Text className="text-white font-bold text-lg mr-2">Planifier ce voyage avec KIKO</Text>
          <Ionicons name="arrow-forward" size={20} color="white" />
        </TouchableOpacity>
      </View>
    </View>
  );
}
