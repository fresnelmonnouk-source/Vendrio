import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function FavorisScreen() {
  const router = useRouter();
  const [favoris, setFavoris] = useState([]); // En V1, les favoris sont locaux ou vides au démarrage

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
          <Text className="text-gray-500 text-sm">{favoris.length} destinations</Text>
        </View>
      </View>

      {favoris.length === 0 ? (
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
          {/* Les cartes de favoris seront rendues ici une fois connectées au store */}
          <View className="h-12" />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
