import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Platform, TextInput } from 'react-native';
import { useCopilotStore } from '../../../stores/copilotStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

export default function RegisterStep2() {
  const router = useRouter();
  const setBotNameStore = useCopilotStore((state) => state.setBotName);
  const [selectedAgent, setSelectedAgent] = useState('KIKO');
  const [customName, setCustomName] = useState('KIKO');

  // Mettre à jour le nom par défaut quand on change d'agent
  useEffect(() => {
    setCustomName(selectedAgent);
  }, [selectedAgent]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 px-8 pt-10">
        <TouchableOpacity className="mb-6 self-start p-2 -ml-2" onPress={() => router.back()}>
          <Text className="text-primary font-bold text-[17px]">← Retour</Text>
        </TouchableOpacity>

        <View className="mb-10">
          <Text className="font-title text-[36px] leading-tight font-bold text-gray-900 mb-3">
            Votre CoPilot
          </Text>
          <Text className="font-body text-gray-600 text-lg">
            Choisissez l'IA qui vous accompagnera pour traduire votre monde.
          </Text>
        </View>

        <View className="flex-row flex-wrap mb-10">
          {['KIKO', 'NOVA', 'ATLAS'].map((agent) => (
            <TouchableOpacity
              key={agent}
              onPress={() => setSelectedAgent(agent)}
              className={`mr-4 mb-4 px-6 py-3 rounded-full border-2 ${
                selectedAgent === agent
                  ? 'border-secondary bg-secondary shadow-md'
                  : 'border-gray-200 bg-white'
              }`}
            >
              <Text
                className={`font-bold font-body text-base ${
                  selectedAgent === agent ? 'text-white' : 'text-gray-500'
                }`}
              >
                {agent}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {selectedAgent === 'KIKO' && (
          <View className="bg-green-100 border border-green-300 p-5 rounded-2xl shadow-sm">
            <Text className="text-green-800 font-body font-bold text-base leading-relaxed">
              Excellent choix ! KIKO est le spécialiste de la traduction en temps réel et de la
              culture locale.
            </Text>
          </View>
        )}

        <View className="mt-8">
          <Text className="text-gray-700 font-bold mb-2 px-1">Nommez votre CoPilot</Text>
          <TextInput
            className="w-full h-[60px] bg-white border border-gray-200 focus:border-secondary rounded-2xl px-5 text-gray-900 font-body text-base shadow-sm"
            placeholder="Ex: KIKO, Jean, Jarvis..."
            placeholderTextColor="#9CA3AF"
            value={customName}
            onChangeText={setCustomName}
          />
        </View>

        <View className="flex-1 justify-end pb-10">
          <TouchableOpacity
            className="bg-primary w-full h-[60px] rounded-full items-center justify-center shadow-md active:opacity-80"
            onPress={() => {
              setBotNameStore(customName || selectedAgent);
              router.push('/register/step-3');
            }}
          >
            <Text className="text-white font-bold text-lg font-body">Dernière étape →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
