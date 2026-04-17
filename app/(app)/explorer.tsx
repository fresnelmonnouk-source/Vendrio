import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { unsplashService, UnsplashPhoto } from '../../services/unsplashService';

const categories = ['Tout', 'Nature', 'Culture', 'Plage', 'Aventure', 'Gastronomie'];

// Mock initial pour le mode hors ligne ou sans clé API
const tendances = [
  {
    id: '1',
    title: 'Japon',
    category: 'Culture',
    img: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=400&auto=format&fit=crop',
  },
  {
    id: '2',
    title: 'Islande',
    category: 'Nature',
    img: 'https://images.unsplash.com/photo-1476610282025-1886c99c8511?q=80&w=400&auto=format&fit=crop',
  },
  {
    id: '3',
    title: 'Costa Rica',
    category: 'Aventure',
    img: 'https://images.unsplash.com/photo-1517411032315-54ef2cb783bb?q=80&w=400&auto=format&fit=crop',
  },
];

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
  const [dynamicResults, setDynamicResults] = useState<UnsplashPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // 📝 Recherche dynamique via Unsplash
  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setDynamicResults([]);
      return;
    }

    setIsLoading(true);
    try {
      const photos = await unsplashService.searchDestinationPhotos(query);
      setDynamicResults(photos);
    } catch (error) {
      console.error('Erreur de recherche Unsplash:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Déclencher la recherche après un petit délai ou sur validation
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
      
      {/* Barre de recherche */}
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

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Tabs catégories */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-6 py-4">
          {categories.map((cat, index) => (
            <TouchableOpacity
              key={cat}
              onPress={() => {
                setActiveCategory(cat);
                if (cat !== 'Tout') handleSearch(cat);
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

        {/* Section par défaut si pas de recherche */}
        {searchQuery === '' && activeCategory === 'Tout' ? (
          <>
            {/* Tendances */}
            <View className="py-2 mb-4">
              <Text className="px-6 text-lg font-bold mb-3">Tendances actuelles</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="pl-6">
                {tendances.map((item, index) => (
                  <TouchableOpacity
                    key={item.id}
                    className={`mr-4 ${index === tendances.length - 1 ? 'mr-12' : ''}`}
                  >
                    <Image source={{ uri: item.img }} className="w-56 h-64 rounded-3xl bg-gray-200" />
                    <View className="absolute inset-0 w-56 bg-black/40 rounded-t-3xl p-5 justify-end">
                      <Text
                        className="text-white font-bold text-2xl"
                        style={{ fontFamily: 'PlayfairDisplay_700Bold' }}
                      >
                        {item.title}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Idées par thème */}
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
          /* Résultats de recherche dynamiques */
          <View className="px-6 py-2 mb-8">
            <Text className="text-lg font-bold mb-4">
              Résultats pour "{searchQuery || activeCategory}"
            </Text>
            {dynamicResults.length > 0 ? (
              dynamicResults.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  className="flex-row items-center mb-4 bg-white rounded-2xl border border-gray-100 p-2 shadow-sm shadow-gray-100"
                >
                  <Image source={{ uri: item.urls.small }} className="w-20 h-20 rounded-xl bg-gray-200" />
                  <View className="flex-1 ml-4">
                    <Text className="font-bold text-gray-800 text-lg mb-1" numberOfLines={1}>
                      {searchQuery || activeCategory}
                    </Text>
                    <Text className="text-xs text-gray-400">Photo par {item.user.name} (Unsplash)</Text>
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
