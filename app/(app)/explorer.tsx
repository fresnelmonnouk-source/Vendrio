import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, TextInput, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

const categories = ['Tout', 'Nature', 'Culture', 'Plage', 'Aventure', 'Gastronomie'];

const tendances = [
  { id: '1', title: 'Japon', img: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=400&auto=format&fit=crop' },
  { id: '2', title: 'Islande', img: 'https://images.unsplash.com/photo-1476610282025-1886c99c8511?q=80&w=400&auto=format&fit=crop' },
  { id: '3', title: 'Costa Rica', img: 'https://images.unsplash.com/photo-1517411032315-54ef2cb783bb?q=80&w=400&auto=format&fit=crop' }
];

const themes = [
  { id: '1', title: 'Lune de miel', icon: 'heart' },
  { id: '2', title: 'Road trip', icon: 'car' },
  { id: '3', title: 'Retraite Yoga', icon: 'leaf' },
  { id: '4', title: 'Safari', icon: 'camera' }
];

const populaires = [
  { id: '1', title: 'Bali, Indonésie', desc: 'Plages paradisiaques et temples.', img: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?q=80&w=200&auto=format&fit=crop' },
  { id: '2', title: 'Rome, Italie', desc: 'Histoire ancienne et dolce vita.', img: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?q=80&w=200&auto=format&fit=crop' },
  { id: '3', title: 'Kyoto, Japon', desc: 'Sanctuaires paisibles et jardins zen.', img: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=200&auto=format&fit=crop' }
];

export default function ExplorerScreen() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState('Tout');
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 pt-4 pb-2">
        <Text className="text-2xl font-bold mb-4" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>Explorer</Text>
        
        {/* Barre de recherche */}
        <View className="flex-row items-center bg-gray-100 rounded-2xl px-4 py-3">
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput 
            className="flex-1 ml-3 text-base text-gray-800"
            placeholder="Où voulez-vous aller ?"
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#9CA3AF" />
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
              onPress={() => setActiveCategory(cat)}
              className={`px-5 py-2 rounded-full mr-3 ${activeCategory === cat ? 'bg-primary' : 'bg-gray-100'} ${index === categories.length - 1 ? 'mr-12' : ''}`}
            >
              <Text className={`font-semibold ${activeCategory === cat ? 'text-white' : 'text-gray-600'}`}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Tendances */}
        <View className="py-2 mb-4">
          <Text className="px-6 text-lg font-bold mb-3">Tendances actuelles</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="pl-6">
            {tendances.map((item, index) => (
              <TouchableOpacity key={item.id} className={`mr-4 ${index === tendances.length - 1 ? 'mr-12' : ''}`}>
                <Image source={{ uri: item.img }} className="w-56 h-64 rounded-3xl bg-gray-200" />
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} className="absolute inset-0 rounded-3xl p-5 justify-end">
                  <Text className="text-white font-bold text-2xl" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>{item.title}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Idées par thème */}
        <View className="px-6 py-4 mb-2">
          <Text className="text-lg font-bold mb-3">Idées par thème</Text>
          <View className="flex-row flex-wrap justify-between">
            {themes.map((item) => (
              <TouchableOpacity key={item.id} className="w-[48%] bg-orange-50 rounded-2xl p-4 mb-4 items-center justify-center border border-orange-100">
                <Ionicons name={item.icon as any} size={32} color="#FF6B35" className="mb-2" />
                <Text className="font-bold text-gray-800 text-center">{item.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Destinations populaires */}
        <View className="px-6 py-2 mb-8">
          <Text className="text-lg font-bold mb-4">Destinations populaires</Text>
          {populaires.map((item) => (
            <TouchableOpacity key={item.id} className="flex-row items-center mb-4 bg-white rounded-2xl border border-gray-100 p-2 shadow-sm shadow-gray-100">
              <Image source={{ uri: item.img }} className="w-20 h-20 rounded-xl bg-gray-200" />
              <View className="flex-1 ml-4">
                <Text className="font-bold text-gray-800 text-lg mb-1">{item.title}</Text>
                <Text className="text-sm text-gray-500">{item.desc}</Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#D1D5DB" className="mr-2" />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
