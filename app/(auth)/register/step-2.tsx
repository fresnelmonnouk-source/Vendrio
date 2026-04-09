import React, { useState } from 'react';
import { View, Text, TouchableOpacity, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';

export default function RegisterStep2() {
  const router = useRouter();
  const [selectedAgent, setSelectedAgent] = useState('KIKO');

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

        <View className="flex-row flex-wrap gap-4 mb-10">
          {['KIKO', 'NOVA', 'ATLAS'].map((agent) => (
            <TouchableOpacity 
              key={agent}
              onPress={() => setSelectedAgent(agent)}
              className={`px-6 py-3 rounded-full border-2 transition-all ${
                selectedAgent === agent 
                  ? 'border-secondary bg-secondary shadow-md' 
                  : 'border-gray-200 bg-white'
              }`}
            >
              <Text className={`font-bold font-body text-base ${
                selectedAgent === agent ? 'text-white' : 'text-gray-500'
              }`}>
                {agent}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {selectedAgent === 'KIKO' && (
          <View className="bg-green-100 border border-green-300 p-5 rounded-2xl shadow-sm">
            <Text className="text-green-800 font-body font-bold text-base leading-relaxed">
              ✨ Excellent choix ! KIKO est le spécialiste de la traduction en temps réel et de la culture locale.
            </Text>
          </View>
        )}

        <View className="flex-1 justify-end pb-10">
          <TouchableOpacity 
            className="bg-primary w-full h-[60px] rounded-full items-center justify-center shadow-md active:opacity-80"
            onPress={() => router.push('/(auth)/register/step-3')}
          >
            <Text className="text-white font-bold text-lg font-body">Dernière étape →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
