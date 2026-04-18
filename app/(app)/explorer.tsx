import React, { useState, useEffect } from 'react';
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
import { googlePlacesService } from '../../services/googlePlacesService';
import { explorerService, ExplorerDestination } from '../../services/explorerService';

type DestinationResult = { id: string; name: string; photoUrl: string };

const categories = ['Tout', 'Nature', 'Culture', 'Plage', 'Aventure', 'Gastronomie'];

const themes = [
  { id: '1', title: 'Montagne', icon: 'map-outline' },
  { id: '2', title: 'Urbain', icon: 'business-outline' },
  { id: '3', title: 'Roadtrip', icon: 'car-outline' },
  { id: '4', title: 'Detente', icon: 'water-outline' },
];

export default function ExplorerScreen() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState('Tout');
  const [searchQuery, setSearchQuery] = useState('');
  const [dynamicResults, setDynamicResults] = useState<DestinationResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [destinations, setDestinations] = useState<ExplorerDestination[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadDestinations();
  }, []);

  const loadDestinations = async () => {
    setIsRefreshing(true);
    const { data } = await explorerService.getAllDestinations();
    if (data) setDestinations(data);
    setIsRefreshing(false);
  };

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setDynamicResults([]);
      return;
    }

    setIsLoading(true);
    try {
      const results = await googlePlacesService.searchDestinations(query);
      setDynamicResults(results);
    } catch (error) {
      console.warn('[Explorer] Erreur recherche destinations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.length > 2) {
        handleSearch(searchQuery);
      } else if (searchQuery === '') {
        setDynamicResults([]);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filteredDestinations = destinations.filter(t => 
    activeCategory === 'Tout' || t.category === activeCategory
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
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
            onSubmitEditing={() => handleSearch(searchQuery)}
          />
          {(searchQuery.length > 0 || isLoading) && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              {isLoading ? (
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
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-6 py-4">
          {categories.map((cat, index) => (
            <TouchableOpacity
              key={cat}
              onPress={() => {
                setActiveCategory(cat);
                setSearchQuery('');
                setDynamicResults([]);
              }}
              className={`px-5 py-2 rounded-full mr-3 ${activeCategory === cat ? 'bg-primary' : 'bg-gray-100'} ${index === categories.length - 1 ? 'mr-12' : ''}`}
            >
              <Text
                className={`font-semibold ${activeCategory === cat ? 'text-white' : 'text-gray-600'}`}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {searchQuery === '' ? (
          <>
            <View className="py-2 mb-4">
              <Text className="px-6 text-lg font-bold mb-3">
                {activeCategory === 'Tout' ? 'Tendances actuelles' : activeCategory}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="pl-6">
                {filteredDestinations.map((item, index) => (
                  <TouchableOpacity
                    key={item.id}
                    className={`mr-4 ${index === filteredDestinations.length - 1 ? 'mr-12' : ''}`}
                    onPress={() => router.push(`/destination/${item.id}`)}
                  >
                    <Image source={{ uri: item.imageUrl }} className="w-56 h-64 rounded-3xl bg-gray-200" />
                    <View className="absolute inset-0 w-56 bg-black/40 rounded-3xl p-5 justify-end">
                      <Text
                        className="text-white font-bold text-2xl"
                        style={{ fontFamily: 'PlayfairDisplay_700Bold' }}
                      >
                        {item.name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View className="px-6 py-4 mb-2">
              <Text className="text-lg font-bold mb-3">Idées par thème</Text>
              <View className="flex-row flex-wrap justify-between">
                {themes.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    className="w-[48%] bg-orange-50 rounded-2xl p-4 mb-4 items-center justify-center border border-orange-100"
                    onPress={() => {
                      setSearchQuery(item.title);
                      handleSearch(item.title);
                    }}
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
            {dynamicResults.length > 0 ? (
              dynamicResults.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  className="flex-row items-center mb-4 bg-white rounded-2xl border border-gray-100 p-2 shadow-sm shadow-gray-100"
                  onPress={() => router.push(`/creer?prefilledDestination=${encodeURIComponent(item.name)}`)}
                >
                  <Image source={{ uri: item.photoUrl }} className="w-20 h-20 rounded-xl bg-gray-200" />
                  <View className="flex-1 ml-4">
                    <Text className="font-bold text-gray-800 text-lg mb-1" numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text className="text-xs text-gray-400">Google Places</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color="#D1D5DB" className="mr-2" />
                </TouchableOpacity>
              ))
            ) : !isLoading ? (
              <View className="py-10 items-center">
                <Ionicons name="search-outline" size={48} color="#D1D5DB" />
                <Text className="text-gray-400 mt-4">Aucune photo trouvée pour cette destination</Text>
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
