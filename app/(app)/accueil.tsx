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
import { useAuthStore } from '../../stores/authStore';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=800&auto=format&fit=crop';

export default function AccueilScreen() {
  const router = useRouter();
  const { voyageActif, voyages, fetchVoyages, fetchVoyageActif, isLoading } = useVoyageStore();
  const { profile } = useAuthStore();

  const today = Date.now();
  const calcProgress = () => {
    if (!voyageActif) return 0;
    const start = new Date(voyageActif.startDate).getTime();
    const end = new Date(voyageActif.endDate).getTime();
    const created = new Date(voyageActif.createdAt).getTime();
    if (voyageActif.status === 'active') {
      return Math.min(100, Math.max(0, Math.round(((today - start) / (end - start)) * 100)));
    }
    if (voyageActif.status === 'preparing') {
      const total = start - created;
      return total > 0 ? Math.min(100, Math.max(0, Math.round(((today - created) / total) * 100))) : 0;
    }
    return 0;
  };
  const progressPct = calcProgress();
  const daysUntil = voyageActif ? Math.ceil((new Date(voyageActif.startDate).getTime() - today) / 86400000) : 0;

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
                {profile?.avatarUrl ? (
                  <Image source={{ uri: profile.avatarUrl }} className="w-full h-full" />
                ) : (
                  <View className="w-full h-full items-center justify-center bg-primary/10">
                    <Text className="text-primary font-bold text-lg">
                      {profile?.firstName?.charAt(0)?.toUpperCase() ?? '?'}
                    </Text>
                  </View>
                )}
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
                source={{ uri: voyageActif.imageUrl || FALLBACK_IMG }}
                className="w-full h-64 bg-gray-200"
              />
              <View className="absolute inset-0 w-full bg-black/40 rounded-t-3xl p-6 justify-end">
                {daysUntil > 0 && (
                  <View className="bg-primary/90 self-start px-3 py-1 rounded-full mb-3">
                    <Text className="text-white font-bold text-xs">J-{daysUntil}</Text>
                  </View>
                )}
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
              <Text className="text-primary font-bold text-sm">{progressPct}%</Text>
            </View>
            <View className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <View className="h-full bg-primary rounded-full" style={{ width: `${progressPct}%` }} />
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
                  Requis pour vérifier les règles de visa pour {voyageActif.destination}.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#FF6B35" />
            </TouchableOpacity>
          </View>

          {/* Services Duffel */}
          <View className="px-6 py-4">
            <Text className="text-lg font-bold mb-3">Réserver</Text>
            <View className="flex-row space-x-3">
              <TouchableOpacity
                className="flex-1 bg-blue-50 rounded-2xl p-4 border border-blue-100 items-center mr-3"
                onPress={() => router.push('/vols' as any)}
              >
                <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center mb-2">
                  <Ionicons name="airplane" size={20} color="#3B82F6" />
                </View>
                <Text className="font-bold text-gray-800 text-sm">Vols</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-orange-50 rounded-2xl p-4 border border-orange-100 items-center mr-3"
                onPress={() => router.push('/hotels' as any)}
              >
                <View className="w-10 h-10 bg-orange-100 rounded-full items-center justify-center mb-2">
                  <Ionicons name="bed" size={20} color="#FF6B35" />
                </View>
                <Text className="font-bold text-gray-800 text-sm">Hôtels</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-emerald-50 rounded-2xl p-4 border border-emerald-100 items-center"
                onPress={() => router.push('/mes-reservations' as any)}
              >
                <View className="w-10 h-10 bg-emerald-100 rounded-full items-center justify-center mb-2">
                  <Ionicons name="receipt" size={20} color="#10B981" />
                </View>
                <Text className="font-bold text-gray-800 text-sm">Billets</Text>
              </TouchableOpacity>
            </View>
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
              {profile?.avatarUrl ? (
                <Image source={{ uri: profile.avatarUrl }} className="w-full h-full" />
              ) : (
                <View className="w-full h-full items-center justify-center bg-primary/10">
                  <Text className="text-primary font-bold text-lg">
                    {profile?.firstName?.charAt(0)?.toUpperCase() ?? '?'}
                  </Text>
                </View>
              )}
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
            className="w-full bg-white border border-gray-200 py-4 rounded-full justify-center items-center mb-6"
            onPress={() => router.push('/explorer')}
          >
            <Text className="text-gray-700 font-bold text-lg">Explorer les destinations</Text>
          </TouchableOpacity>

          {/* Services rapides */}
          <View className="w-full flex-row space-x-3 mb-4">
            <TouchableOpacity
              className="flex-1 bg-blue-50 rounded-2xl p-4 border border-blue-100 items-center mr-3"
              onPress={() => router.push('/vols' as any)}
            >
              <Ionicons name="airplane" size={22} color="#3B82F6" />
              <Text className="font-bold text-gray-800 text-sm mt-2">Vols</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-orange-50 rounded-2xl p-4 border border-orange-100 items-center mr-3"
              onPress={() => router.push('/hotels' as any)}
            >
              <Ionicons name="bed" size={22} color="#FF6B35" />
              <Text className="font-bold text-gray-800 text-sm mt-2">Hôtels</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-emerald-50 rounded-2xl p-4 border border-emerald-100 items-center"
              onPress={() => router.push('/mes-reservations' as any)}
            >
              <Ionicons name="receipt" size={22} color="#10B981" />
              <Text className="font-bold text-gray-800 text-sm mt-2">Billets</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
