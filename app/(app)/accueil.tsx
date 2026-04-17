import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useVoyageStore } from '../../stores/voyageStore';

export default function AccueilScreen() {
  const router = useRouter();
  const { voyageActif, voyages, fetchVoyages, fetchVoyageActif, isLoading } = useVoyageStore();

  useEffect(() => {
    fetchVoyages();
    fetchVoyageActif();
  }, []);

  const voyagesPasses = voyages.filter((v) => v.status === 'completed');

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F7F7F5] justify-center items-center">
        <ActivityIndicator size="large" color="#FF6B35" />
      </SafeAreaView>
    );
  }

  // État avec voyage actif
  if (voyageActif) {
    return (
      <SafeAreaView className="flex-1 bg-[#F7F7F5]">
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
          {/* Header Bar — White */}
          <View className="px-6 pt-4 pb-2 flex-row justify-between items-center bg-white border-b border-gray-100">
            <Text className="text-2xl font-bold">
              Mon voyage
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

          {/* Hero Card */}
          <View className="px-6 py-4">
            <TouchableOpacity
              className="rounded-3xl overflow-hidden shadow-sm"
              onPress={() => router.push(`/voyage/${voyageActif.id}` as any)}
            >
              <Image
                source={{
                  uri: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=800&auto=format&fit=crop',
                }}
                className="w-full h-64 bg-gray-200"
              />
              <View className="absolute inset-0 w-full bg-black/40 rounded-t-3xl p-6 justify-end">
                <View className="bg-primary/90 self-start px-3 py-1 rounded-full mb-3">
                  <Text className="text-white font-bold text-xs">J-23</Text>
                </View>
                <Text
                  className="text-white text-3xl font-bold mb-1"
                >
                  {voyageActif.title}
                </Text>
                <Text className="text-gray-200 text-sm">
                  {voyageActif.travelerCount} voyageurs ·{' '}
                  {new Date(voyageActif.startDate).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                  })}{' '}
                  -{' '}
                  {new Date(voyageActif.endDate).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Barre progression */}
          <View className="px-6 py-2">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="font-semibold text-gray-800">Préparation</Text>
              <Text className="text-primary font-bold text-sm">60%</Text>
            </View>
            <View className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <View className="h-full bg-primary rounded-full" style={{ width: '60%' }} />
            </View>
            <TouchableOpacity
              className="mt-4 flex-row items-center justify-between bg-gray-50 p-4 rounded-2xl"
              onPress={() => router.push(`/voyage/${voyageActif.id}` as any)}
            >
              <Text className="font-medium text-gray-700">Continuer la préparation</Text>
              <Ionicons name="arrow-forward" size={20} color="#FF6B35" />
            </TouchableOpacity>
          </View>

          {/* À faire maintenant */}
          <View className="px-6 py-4">
            <Text className="text-lg font-bold mb-3">À faire maintenant</Text>
            <TouchableOpacity
              className="bg-orange-50 p-4 rounded-2xl border border-orange-100 flex-row items-center"
              onPress={() => router.push(`/passeport/${voyageActif.id}` as any)}
            >
              <View className="w-10 h-10 bg-orange-100 rounded-full items-center justify-center mr-4">
                <Ionicons name="document-text" size={20} color="#FF6B35" />
              </View>
              <View className="flex-1">
                <Text className="font-bold text-gray-800 mb-1">Scanner votre passeport</Text>
                <Text className="text-sm text-gray-600">
                  Requis pour vérifier les règles de visa pour le Japon.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#FF6B35" />
            </TouchableOpacity>
          </View>

          {/* Inspirations */}
          <View className="py-4 mb-6">
            <View className="px-6 mb-3 flex-row justify-between items-center">
              <Text className="text-lg font-bold">Inspirations</Text>
              <TouchableOpacity onPress={() => router.push('/explorer')}>
                <Text className="text-primary font-medium text-sm">Voir tout</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="pl-6">
              {[
                {
                  id: '1',
                  title: 'Pérou',
                  img: 'https://images.unsplash.com/photo-1526392060635-9d6019884377?q=80&w=400&auto=format&fit=crop',
                },
                {
                  id: '2',
                  title: 'Vietnam',
                  img: 'https://images.unsplash.com/photo-1528127269322-539801943592?q=80&w=400&auto=format&fit=crop',
                },
                {
                  id: '3',
                  title: 'Tanzanie',
                  img: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?q=80&w=400&auto=format&fit=crop',
                },
              ].map((item, index) => (
                <TouchableOpacity key={item.id} className={`mr-4 ${index === 2 ? 'mr-12' : ''}`}>
                  <Image source={{ uri: item.img }} className="w-40 h-48 rounded-2xl bg-gray-200" />
                  <View className="absolute inset-0 w-40 bg-black/40 rounded-t-2xl p-4 justify-end">
                    <Text className="text-white font-bold text-lg">{item.title}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // État vide
  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F5]">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View className="px-6 pt-8 pb-4 flex-row justify-between items-center bg-white border-b border-gray-100">
          <Text className="text-2xl font-bold">
            Bonjour !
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

        <View className="flex-1 justify-center items-center px-8 py-10">
          <View className="w-48 h-48 bg-orange-50 rounded-full items-center justify-center mb-8 relative">
            <Ionicons name="globe-outline" size={100} color="#FF6B35" opacity={0.2} />
            <View className="absolute">
              <Ionicons
                name="airplane"
                size={60}
                color="#FF6B35"
                style={{ transform: [{ rotate: '-45deg' }] }}
              />
            </View>
          </View>

          <Text
            className="text-2xl font-bold text-center mb-3"
          >
            Prêt pour l'aventure ?
          </Text>
          <Text className="text-center text-gray-500 mb-8 leading-6">
            Vendrio crée votre programme sur mesure en moins de 60 secondes.
          </Text>

          <View className="flex-row flex-wrap justify-center mb-10">
            {['Japon ?', 'Bali ?', 'Pérou ?', 'Islande ?'].map((chip) => (
              <View
                key={chip}
                className="mr-2 mb-2 bg-gray-100 px-4 py-2 rounded-full border border-gray-200"
              >
                <Text className="text-gray-600 font-medium">{chip}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            className="w-full bg-primary py-4 rounded-full flex-row justify-center items-center mb-4 shadow-sm shadow-orange-300"
            onPress={() => router.push('/creer')}
          >
            <Ionicons name="sparkles" size={20} color="white" className="mr-2" />
            <Text className="text-white font-bold text-lg ml-2">Créer mon premier voyage</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="w-full bg-white border border-gray-200 py-4 rounded-full justify-center items-center"
            onPress={() => router.push('/explorer')}
          >
            <Text className="text-gray-700 font-bold text-lg">Explorer les destinations</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
