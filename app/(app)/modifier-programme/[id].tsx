import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { claudeService } from '../../../services/claude';
import { Programme, ProgrammeDay } from '../../../types/programme';

export default function ModifierProgrammeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [programme, setProgramme] = useState<Programme | null>(null);
  const [days, setDays] = useState<ProgrammeDay[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedDay, setExpandedDay] = useState<number | null>(1);
  const [disabledActivities, setDisabledActivities] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchProgramme = async () => {
      try {
        const result = await claudeService.generateProgramme({ destination: 'Japon' });
        if (result.data && result.days) {
          setProgramme(result.data);
          setDays(result.days);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProgramme();
  }, [id]);

  const toggleActivity = (dayId: string, activityIndex: number) => {
    const key = `${dayId}-${activityIndex}`;
    setDisabledActivities((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleAddDay = () => {
    const nextDayNumber = days.length + 1;
    const newDay: ProgrammeDay = {
      id: `day-${nextDayNumber}-${Date.now()}`,
      programmeId: id || 'current-trip',
      dayNumber: nextDayNumber,
      city: days.length > 0 ? days[days.length - 1].city : 'Nouvelle destination',
      title: 'Journée personnalisée',
      date: new Date().toISOString(),
      activities: [
        {
          title: 'Activité libre',
          timeEstimate: 'Journée entière',
          description: 'Profitez de cette journée pour explorer à votre guise.',
          location: 'Centre ville',
          bookingRequired: false,
        },
      ],
      restaurants: [],
      dailyBudgetApprox: 0,
      iaNotes: 'Journée ajoutée manuellement par l\'utilisateur.',
      accommodation: days.length > 0 ? days[days.length - 1].accommodation : undefined,
    };
    setDays([...days, newDay]);
    setExpandedDay(nextDayNumber);
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center">
        <View className="mb-4">
          <ActivityIndicator size="large" color="#FF6B35" />
        </View>
        <Text className="text-gray-600 font-medium">Chargement du mode édition...</Text>
      </SafeAreaView>
    );
  }

  if (!programme) return null;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="px-6 py-4 flex-row items-center border-b border-gray-100 bg-white z-10">
        <TouchableOpacity className="mr-4 p-2 -ml-2" onPress={() => router.back()}>
          <Ionicons name="close" size={24} color="#374151" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="font-bold text-gray-800 text-lg">Modifier le programme</Text>
          <Text className="text-gray-500 text-sm">Japon • {days.length} jours</Text>
        </View>
      </View>

      <ScrollView className="flex-1 px-4 pt-4" showsVerticalScrollIndicator={false}>
        {days.map((day) => {
          const isExpanded = expandedDay === day.dayNumber;

          return (
            <TouchableOpacity
              key={day.id}
              activeOpacity={0.9}
              onPress={() => setExpandedDay(isExpanded ? null : day.dayNumber)}
              className={`mb-4 bg-white rounded-2xl border-2 transition-colors ${
                isExpanded ? 'border-primary shadow-sm' : 'border-gray-100'
              } overflow-hidden`}
            >
              {/* Day Header compressé */}
              <View className="p-4 flex-row items-center justify-between">
                <View className="flex-row items-center flex-1">
                  <View
                    className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${isExpanded ? 'bg-primary' : 'bg-gray-100'}`}
                  >
                    <Text className={`font-bold ${isExpanded ? 'text-white' : 'text-gray-600'}`}>
                      {day.dayNumber}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-gray-800">{day.city}</Text>
                    {!isExpanded && (
                      <Text className="text-gray-500 text-xs truncate" numberOfLines={1}>
                        {day.title}
                      </Text>
                    )}
                  </View>
                </View>
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#9CA3AF"
                />
              </View>

              {/* Contenu Expanded */}
              {isExpanded && (
                <View className="px-4 pb-4 border-t border-gray-50 pt-4">
                  {/* Hébergement */}
                  {day.accommodation && (
                    <View className="mb-6">
                      <Text className="font-bold text-gray-800 mb-3 text-base">Hébergement</Text>
                      <View className="bg-orange-50 rounded-xl p-3 mb-3 border border-orange-100 relative">
                        <View className="absolute -top-3 right-3 bg-primary px-2 py-0.5 rounded shadow-sm">
                          <Text className="text-white text-xs font-bold">IA recommande</Text>
                        </View>
                        <Text className="font-bold text-gray-800">{day.accommodation.name}</Text>
                        <Text className="text-gray-600 text-sm mt-1">
                          {day.accommodation.description}
                        </Text>
                      </View>

                      {/* Alternatives horizontales */}
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        className="mt-2 -mx-4 px-4 pb-2"
                      >
                        <View className="w-48 bg-white border border-gray-200 rounded-xl p-3 mr-3 shadow-sm">
                          <Text className="font-bold text-gray-800 text-sm">Hotel Zen Tokyo</Text>
                          <Text className="text-primary font-bold text-sm mt-1">120€ / nuit</Text>
                          <TouchableOpacity className="mt-2 border border-primary rounded-full py-1 items-center">
                            <Text className="text-primary text-xs font-bold">Choisir</Text>
                          </TouchableOpacity>
                        </View>
                        <View className="w-48 bg-white border border-gray-200 rounded-xl p-3 mr-3 shadow-sm">
                          <Text className="font-bold text-gray-800 text-sm">Ryokan Asakusa</Text>
                          <Text className="text-primary font-bold text-sm mt-1">150€ / nuit</Text>
                          <TouchableOpacity className="mt-2 border border-primary rounded-full py-1 items-center">
                            <Text className="text-primary text-xs font-bold">Choisir</Text>
                          </TouchableOpacity>
                        </View>
                        <View className="w-48 bg-white border border-gray-200 rounded-xl p-3 mr-3 shadow-sm">
                          <Text className="font-bold text-gray-800 text-sm">APA Hotel</Text>
                          <Text className="text-primary font-bold text-sm mt-1">90€ / nuit</Text>
                          <TouchableOpacity className="mt-2 border border-primary rounded-full py-1 items-center">
                            <Text className="text-primary text-xs font-bold">Choisir</Text>
                          </TouchableOpacity>
                        </View>
                      </ScrollView>
                    </View>
                  )}

                  {/* Activités */}
                  <View>
                    <Text className="font-bold text-gray-800 mb-3 text-base">Activités</Text>
                    {day.activities.map((act, i) => {
                      const isDisabled = disabledActivities[`${day.id}-${i}`];
                      return (
                        <View key={i} className={`mb-4 ${isDisabled ? 'opacity-50' : ''}`}>
                          <View className="flex-row items-center justify-between bg-white border border-gray-100 p-3 rounded-xl shadow-sm">
                            <View className="flex-1 pr-4">
                              <Text
                                className={`font-bold text-gray-800 ${isDisabled ? 'line-through text-gray-400' : ''}`}
                              >
                                {act.title}
                              </Text>
                              <Text className="text-gray-500 text-xs mt-1">{act.timeEstimate}</Text>
                            </View>
                            <Switch
                              value={!isDisabled}
                              onValueChange={() => toggleActivity(day.id, i)}
                              trackColor={{ false: '#E5E7EB', true: '#FF6B35' }}
                              thumbColor={'#FFFFFF'}
                            />
                          </View>

                          {/* Alternatives si désactivé */}
                          {isDisabled && (
                            <View className="mt-3 pl-2 border-l-2 border-orange-200">
                              <Text className="text-xs text-gray-500 mb-2 ml-1">
                                Alternatives suggérées :
                              </Text>
                              <View className="flex-row flex-wrap ml-1">
                                <TouchableOpacity className="mr-2 mb-2 bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-full">
                                  <Text className="text-primary text-xs font-medium">
                                    + Musée National
                                  </Text>
                                </TouchableOpacity>
                                <TouchableOpacity className="mr-2 mb-2 bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-full">
                                  <Text className="text-primary text-xs font-medium">
                                    + Marché local
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        {/* Ajout journée */}
        <TouchableOpacity
          className="border-2 border-dashed border-gray-300 rounded-2xl p-4 items-center justify-center flex-row mb-8 bg-gray-50"
          onPress={handleAddDay}
        >
          <Ionicons name="add-circle-outline" size={24} color="#9CA3AF" />
          <Text className="text-gray-500 font-bold ml-2">Ajouter une journée</Text>
        </TouchableOpacity>

        <View className="h-32" />
      </ScrollView>

      {/* Bouton Sauvegarder persistant */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 px-6 flex-row shadow-lg pb-safe">
        <TouchableOpacity
          className="flex-1 bg-primary py-4 rounded-full items-center flex-row justify-center"
          onPress={() => router.push(`/programme/${id}`)}
        >
          <Text className="text-white font-bold text-base mr-2">Sauvegarder les modifications</Text>
          <Ionicons name="checkmark-circle" size={20} color="white" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
