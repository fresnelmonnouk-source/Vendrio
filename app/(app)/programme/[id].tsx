import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { claudeService } from '../../../services/claude';
import { Programme, ProgrammeDay } from '../../../types/programme';

type Tab = 'programme' | 'budget' | 'hotels' | 'activites';

export default function ProgrammeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>('programme');
  const [programme, setProgramme] = useState<Programme | null>(null);
  const [days, setDays] = useState<ProgrammeDay[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulation of fetching programme data
    const fetchProgramme = async () => {
      setIsLoading(true);
      try {
        const result = await claudeService.generateProgramme({ destination: 'Japon' });
        if (result.data && result.days) {
          setProgramme(result.data);
          setDays(result.days);
        }
      } catch (error) {
        console.error('[ProgrammeScreen] Erreur fetch:', error);
      } finally {
        setTimeout(() => setIsLoading(false), 300);
      }
    };
    
    if (id) {
      fetchProgramme();
    }
  }, [id]);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center">
        <View className="mb-4">
          <ActivityIndicator size="large" color="#FF6B35" />
        </View>
        <Text className="text-gray-600 font-medium">Chargement du programme...</Text>
      </SafeAreaView>
    );
  }

  if (!programme) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center">
        <Text className="text-gray-800 text-lg font-bold mb-4">Programme introuvable</Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-full"
          onPress={() => router.back()}
        >
          <Text className="text-white font-bold">Retour</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const renderTabProgramme = () => (
    <View className="p-6 pt-2">
      {days.map((day, index) => (
        <View key={day.id} className="mb-8 flex-row relative">
          {/* Ligne verticale de la timeline */}
          {index < days.length - 1 && (
            <View className="absolute left-[11px] top-8 bottom-[-40px] w-0.5 bg-orange-200" />
          )}

          {/* Point de la timeline */}
          <View className="w-6 h-6 rounded-full bg-primary items-center justify-center mt-1 z-10 border-4 border-white">
            <View className="w-2 h-2 rounded-full bg-white" />
          </View>

          <View className="flex-1 pl-4">
            <Text className="text-gray-800 font-bold text-xl mb-1">
              Jour {day.dayNumber} — {day.city}
            </Text>
            <Text className="text-gray-500 mb-4">{day.title}</Text>

            {!!day.photoSuggestionUrl && (
              <Image
                source={{ uri: day.photoSuggestionUrl }}
                className="w-full h-40 rounded-2xl mb-4"
                resizeMode="cover"
              />
            )}

            <View className="bg-orange-50 rounded-2xl p-4 mb-4 border border-orange-100">
              <View className="flex-row items-start mb-2">
                <View className="mr-2 mt-0.5">
                  <Ionicons name="bulb" size={20} color="#FF6B35" />
                </View>
                <Text className="text-primary font-medium flex-1">Conseil de l'Assistant</Text>
              </View>
              <Text className="text-orange-800 leading-5">{day.iaNotes}</Text>
            </View>

            {day.activities.map((act, i) => (
              <View key={i} className="mb-3 flex-row">
                <Text className="text-gray-400 font-medium w-14 mt-0.5 text-xs">
                  {act.timeEstimate.split(' - ')[0]}
                </Text>
                <View className="flex-1">
                  <Text className="text-gray-800 font-bold text-base">{act.title}</Text>
                  <Text className="text-gray-500 mt-1">{act.description}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );

  const renderTabBudget = () => (
    <View className="p-6">
      <View className="items-center mb-8 mt-4">
        {/* Placeholder Donut Chart */}
        <View className="w-48 h-48 rounded-full border-8 border-gray-100 items-center justify-center relative">
          <View
            className="absolute top-0 right-0 w-24 h-48 border-r-8 border-t-8 border-b-8 border-primary rounded-r-full"
            style={{ transform: [{ translateX: -4 }] }}
          />
          <View
            className="absolute bottom-0 left-0 w-48 h-24 border-l-8 border-b-8 border-r-8 border-violet-500 rounded-b-full"
            style={{ transform: [{ translateY: -4 }] }}
          />

          <Text className="text-gray-500 font-medium">Total estimé</Text>
          <Text className="text-gray-800 font-bold text-2xl">{programme.totalBudgetApprox}€</Text>
        </View>
      </View>

      <View className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6">
        <Text className="font-bold text-gray-800 mb-4 text-lg">Répartition par personne</Text>
        <View className="flex-row justify-between mb-4 items-center">
          <View className="flex-row items-center">
            <View className="w-3 h-3 rounded-full bg-primary mr-3" />
            <Text className="text-gray-700 font-medium">Vols</Text>
          </View>
          <Text className="text-gray-800 font-bold">800€</Text>
        </View>
        <View className="flex-row justify-between mb-4 items-center">
          <View className="flex-row items-center">
            <View className="w-3 h-3 rounded-full bg-violet-500 mr-3" />
            <Text className="text-gray-700 font-medium">Hébergements</Text>
          </View>
          <Text className="text-gray-800 font-bold">500€</Text>
        </View>
        <View className="flex-row justify-between mb-4 items-center">
          <View className="flex-row items-center">
            <View className="w-3 h-3 rounded-full bg-green-500 mr-3" />
            <Text className="text-gray-700 font-medium">Repas</Text>
          </View>
          <Text className="text-gray-800 font-bold">300€</Text>
        </View>
        <View className="flex-row justify-between items-center">
          <View className="flex-row items-center">
            <View className="w-3 h-3 rounded-full bg-yellow-400 mr-3" />
            <Text className="text-gray-700 font-medium">Activités</Text>
          </View>
          <Text className="text-gray-800 font-bold">200€</Text>
        </View>
      </View>
    </View>
  );

  const renderTabHotels = () => (
    <View className="p-6 pt-4">
      {days.map((day) =>
        day.accommodation ? (
          <View
            key={day.id}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-6"
          >
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&q=80',
              }}
              className="w-full h-48"
              resizeMode="cover"
            />
            <View className="p-4">
              <View className="flex-row justify-between items-start mb-1">
                <Text className="font-bold text-gray-800 text-lg flex-1">
                  {day.accommodation.name}
                </Text>
                <View className="bg-orange-50 px-2 py-1 rounded flex-row items-center ml-2">
                  <Ionicons name="star" size={14} color="#FF6B35" />
                  <Text className="text-primary font-bold ml-1 text-xs">4.0</Text>
                </View>
              </View>
              <View className="flex-row items-center mb-3">
                <Ionicons name="location" size={16} color="#9CA3AF" />
                <Text className="text-gray-500 ml-1 text-sm">{day.accommodation.address}</Text>
              </View>
              <Text className="text-gray-600 leading-5 mb-4">{day.accommodation.description}</Text>
              <View className="flex-row justify-between items-center pt-4 border-t border-gray-100">
                <Text className="text-gray-500 font-medium">Nuit {day.dayNumber}</Text>
                <TouchableOpacity
                  className="bg-primary px-4 py-2 rounded-full flex-row items-center"
                  onPress={() => router.push({
                    pathname: '/hotels',
                    params: {
                      checkIn: day.date || '',
                      checkOut: days[Math.min(days.indexOf(day) + 1, days.length - 1)]?.date || '',
                    }
                  } as any)}
                >
                  <Ionicons name="bed-outline" size={14} color="white" />
                  <Text className="text-white font-bold text-xs ml-1">Réserver</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : null,
      )}
    </View>
  );

  const renderTabActivites = () => (
    <View className="p-6 pt-4">
      {days.map((day) => (
        <View key={`act-${day.id}`} className="mb-6">
          <Text className="font-bold text-gray-800 text-lg mb-3">
            Jour {day.dayNumber} — {day.city}
          </Text>
          <View className="flex-row flex-wrap">
            {day.activities.map((act, i) => (
              <TouchableOpacity
                key={i}
                className="mr-2 mb-2 bg-orange-50 px-4 py-2.5 rounded-full border border-orange-100"
              >
                <Text className="text-primary font-medium">{act.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-6 py-4 flex-row items-center border-b border-gray-100 bg-white z-10">
        <TouchableOpacity className="mr-4 p-2 -ml-2" onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <View className="flex-1">
          <View className="flex-row items-center mb-1">
            <View className="bg-orange-100 px-2 py-0.5 rounded mr-2">
              <Text className="text-primary font-bold text-xs">Programme IA</Text>
            </View>
            <Text className="text-gray-500 text-xs font-medium">{'< 60s'}</Text>
          </View>
          <Text className="font-bold text-gray-800 text-lg">Votre voyage</Text>
        </View>
      </View>

      {/* Custom Tabs */}
      <View className="flex-row border-b border-gray-100 bg-white z-10">
        {(['programme', 'budget', 'hotels', 'activites'] as Tab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            className={`flex-1 py-4 items-center border-b-2 ${activeTab === tab ? 'border-primary' : 'border-transparent'}`}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              className={`font-semibold capitalize ${activeTab === tab ? 'text-primary' : 'text-gray-500'}`}
            >
              {tab === 'hotels' ? 'Hôtels' : tab === 'activites' ? 'Activités' : tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView className="flex-1 bg-gray-50" showsVerticalScrollIndicator={false}>
        {activeTab === 'programme' && renderTabProgramme()}
        {activeTab === 'budget' && renderTabBudget()}
        {activeTab === 'hotels' && renderTabHotels()}
        {activeTab === 'activites' && renderTabActivites()}
        {/* Spacer for bottom buttons */}
        <View className="h-24" />
      </ScrollView>

      {/* Bottom Actions */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 px-6 flex-row shadow-lg pb-safe">
        <TouchableOpacity
          className="flex-1 bg-gray-100 py-3.5 rounded-full mr-3 items-center"
          onPress={() => router.push(`/modifier-programme/${id}`)}
        >
          <Text className="text-gray-700 font-bold">Modifier</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 bg-primary py-3.5 rounded-full items-center flex-row justify-center"
          onPress={() => router.push(`/voyage/${id}`)}
        >
          <Text className="text-white font-bold mr-2">Sauvegarder</Text>
          <Ionicons name="checkmark" size={18} color="white" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
