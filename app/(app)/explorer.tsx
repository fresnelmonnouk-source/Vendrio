import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { explorerService, ExplorerDestination } from '../../services/explorerService';

const categories = ['Tout', 'Nature', 'Culture', 'Plage', 'Aventure', 'Gastronomie'];

const themes = [
  { id: '1', title: 'Montagne', icon: 'map-outline', query: 'montagne' },
  { id: '2', title: 'Urbain', icon: 'business-outline', query: 'ville urbain' },
  { id: '3', title: 'Roadtrip', icon: 'car-outline', query: 'roadtrip route' },
  { id: '4', title: 'Detente', icon: 'water-outline', query: 'plage détente' },
];

export default function ExplorerScreen() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState('Tout');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ExplorerDestination[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [destinations, setDestinations] = useState<ExplorerDestination[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadDestinations();
  }, [activeCategory]);

  const loadDestinations = async () => {
    setIsRefreshing(true);
    const { data } = await explorerService.getAllDestinations(activeCategory);
    if (data) setDestinations(data);
    setIsRefreshing(false);
  };

  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const { data } = await explorerService.searchDestinations(query);
      setSearchResults(data || []);
    } catch (err) {
      console.warn('[Explorer] Erreur recherche:', err);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.length > 2) {
        handleSearch(searchQuery);
      } else if (searchQuery === '') {
        setSearchResults([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery, handleSearch]);

  const handleSearchResultPress = async (item: ExplorerDestination) => {
    router.push(`/destination/${item.id}`);
  };

  const handleGenerateAndNavigate = async () => {
    if (!searchQuery.trim()) return;
    setIsGenerating(true);
    try {
      const { data } = await explorerService.getOrGenerateDestination(searchQuery.trim());
      if (data?.id) {
        router.push(`/destination/${data.id}`);
      }
    } catch (err) {
      console.warn('[Explorer] Erreur génération:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-6 pt-4 pb-2 flex-row justify-between items-center">
        <Text className="text-2xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
          Explorer
        </Text>
        <View className="flex-row items-center space-x-8">
          <TouchableOpacity onPress={() => router.push('/notifications')}>
            <Ionicons name="notifications-outline" size={24} color="black" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/profil')}
            className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden border-2 border-primary/20"
          >
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=100&auto=format&fit=crop' }}
              className="w-full h-full"
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search bar */}
      <View className="px-6 pb-2">
        <View className="flex-row items-center bg-gray-100 rounded-2xl px-4 py-3">
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput
            className="flex-1 ml-3 text-base text-gray-800"
            placeholder="Où voulez-vous aller ?"
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            onSubmitEditing={handleGenerateAndNavigate}
          />
          {(searchQuery.length > 0 || isSearching || isGenerating) && (
            <TouchableOpacity onPress={() => { setSearchQuery(''); setSearchResults([]); }}>
              {(isSearching || isGenerating) ? (
                <ActivityIndicator size="small" color="#FF6B35" />
              ) : (
                <Ionicons name="close-circle" size={20} color="#9CA3AF" />
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={loadDestinations} tintColor="#FF6B35" />
        }
      >
        {/* Categories */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-6 py-4">
          {categories.map((cat, index) => (
            <TouchableOpacity
              key={cat}
              onPress={() => {
                setActiveCategory(cat);
                setSearchQuery('');
                setSearchResults([]);
              }}
              className={`px-5 py-2 rounded-full mr-3 ${activeCategory === cat ? 'bg-primary' : 'bg-gray-100'} ${index === categories.length - 1 ? 'mr-12' : ''}`}
            >
              <Text className={`font-semibold ${activeCategory === cat ? 'text-white' : 'text-gray-600'}`}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {searchQuery === '' ? (
          <>
            {/* Trending destinations */}
            <View className="py-2 mb-4">
              <Text className="px-6 text-lg font-bold mb-3">
                {activeCategory === 'Tout' ? 'Tendances actuelles' : activeCategory}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="pl-6">
                {destinations.map((item, index) => (
                  <TouchableOpacity
                    key={item.id}
                    className={`mr-4 ${index === destinations.length - 1 ? 'mr-12' : ''}`}
                    onPress={() => router.push(`/destination/${item.id}`)}
                  >
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={{ width: 224, height: 256, borderRadius: 24 }}
                      className="bg-gray-200"
                    />
                    <View
                      className="absolute bg-black/40 p-5 justify-end"
                      style={{ width: 224, height: 256, borderRadius: 24 }}
                    >
                      {(item.trending_score ?? 0) > 10 && (
                        <View className="flex-row items-center mb-1.5">
                          <Ionicons name="flame" size={12} color="#FF6B35" />
                          <Text className="text-orange-400 text-[10px] font-bold ml-1 uppercase tracking-wider">
                            Tendance
                          </Text>
                        </View>
                      )}
                      <Text
                        className="text-white font-bold"
                        style={{ fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, lineHeight: 28 }}
                        numberOfLines={2}
                      >
                        {item.name}
                      </Text>
                      {item.country ? (
                        <Text className="text-white/70 text-xs mt-1" numberOfLines={1}>
                          {item.country}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Themes */}
            <View className="px-6 py-4 mb-2">
              <Text className="text-lg font-bold mb-3">Idées par thème</Text>
              <View className="flex-row flex-wrap justify-between">
                {themes.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    className="w-[48%] bg-orange-50 rounded-2xl p-4 mb-4 items-center justify-center border border-orange-100"
                    onPress={() => setSearchQuery(item.query)}
                  >
                    <Ionicons name={item.icon as any} size={32} color="#FF6B35" className="mb-2" />
                    <Text className="font-bold text-gray-800 text-center">{item.title}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </>
        ) : (
          <View className="px-6 py-2 mb-8">
            <Text className="text-lg font-bold mb-4">
              Résultats pour "{searchQuery}"
            </Text>

            {/* DB results */}
            {searchResults.length > 0 ? (
              <>
                {searchResults.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    className="flex-row items-center mb-4 bg-white rounded-2xl border border-gray-100 p-2 shadow-sm shadow-gray-100"
                    onPress={() => handleSearchResultPress(item)}
                  >
                    <Image
                      source={{ uri: item.imageUrl }}
                      className="w-20 h-20 rounded-xl bg-gray-200"
                    />
                    <View className="flex-1 ml-4">
                      <Text className="font-bold text-gray-800 text-lg mb-0.5" numberOfLines={1}>
                        {item.name}
                      </Text>
                      {item.country ? (
                        <Text className="text-xs text-gray-400">{item.country}</Text>
                      ) : null}
                      <View className="flex-row items-center mt-1">
                        <View className="bg-orange-50 px-2 py-0.5 rounded-full">
                          <Text className="text-primary text-xs font-bold">{item.category}</Text>
                        </View>
                        <Text className="text-gray-400 text-xs ml-2">{item.budgetLevel}</Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={24} color="#D1D5DB" className="mr-2" />
                  </TouchableOpacity>
                ))}

                {/* Generate option if no exact match */}
                <TouchableOpacity
                  className="flex-row items-center justify-center mt-2 mb-4 bg-orange-50 rounded-2xl border border-orange-100 p-4"
                  onPress={handleGenerateAndNavigate}
                  disabled={isGenerating}
                >
                  {isGenerating ? (
                    <ActivityIndicator size="small" color="#FF6B35" />
                  ) : (
                    <Ionicons name="sparkles-outline" size={18} color="#FF6B35" />
                  )}
                  <Text className="text-primary font-bold ml-2">
                    {isGenerating ? 'KIKO génère la fiche…' : `Générer "${searchQuery}" avec KIKO`}
                  </Text>
                </TouchableOpacity>
              </>
            ) : !isSearching ? (
              <View className="py-6 items-center">
                <Ionicons name="globe-outline" size={48} color="#D1D5DB" />
                <Text className="text-gray-400 mt-4 mb-6 text-center">
                  Aucune destination trouvée dans notre base
                </Text>
                <TouchableOpacity
                  className="flex-row items-center bg-primary px-6 py-3 rounded-full"
                  onPress={handleGenerateAndNavigate}
                  disabled={isGenerating}
                >
                  {isGenerating ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Ionicons name="sparkles-outline" size={18} color="white" />
                  )}
                  <Text className="text-white font-bold ml-2">
                    {isGenerating ? 'KIKO génère la fiche…' : `Découvrir "${searchQuery}" avec KIKO`}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="py-20">
                <ActivityIndicator size="large" color="#FF6B35" />
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
