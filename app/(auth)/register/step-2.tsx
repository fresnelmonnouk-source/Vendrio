import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Platform, TextInput } from 'react-native';
import { useCopilotStore } from '../../../stores/copilotStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

export default function RegisterStep2() {
  const router = useRouter();
  const setBotNameStore = useCopilotStore((state) => state.setBotName);
  const [customName, setCustomName] = useState('');

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 px-8 pt-10">
        <TouchableOpacity className="mb-6 self-start p-2 -ml-2" onPress={() => router.back()}>
          <Text className="text-primary font-bold text-[17px]">← Retour</Text>
        </TouchableOpacity>

        <View className="mb-10">
          <Text className="font-title text-[36px] leading-tight font-bold text-gray-900 mb-3">
            Votre Assistant
          </Text>
          <Text className="font-body text-gray-600 text-lg">
            Donnez un nom à l'IA qui vous accompagnera tout au long de votre voyage.
          </Text>
        </View>

        <View className="mt-4">
          <Text className="text-gray-700 font-bold mb-3 px-1">Nommez votre assistant</Text>
          <TextInput
            className="w-full h-[66px] bg-white border border-gray-200 focus:border-secondary rounded-2xl px-6 text-gray-900 font-body text-lg shadow-sm"
            placeholder="Ex: Jarvis, Mon Assistant, KIKO..."
            placeholderTextColor="#9CA3AF"
            value={customName}
            onChangeText={setCustomName}
            autoFocus
          />
          <Text className="text-gray-400 text-sm mt-3 px-1 italic">
            Vous pourrez changer ce nom à tout moment dans les réglages.
          </Text>
        </View>

        <View className="flex-1 justify-end pb-10">
          <TouchableOpacity
            disabled={!customName.trim()}
            className={`w-full h-[60px] rounded-full items-center justify-center shadow-md active:opacity-80 ${
              customName.trim() ? 'bg-primary' : 'bg-gray-300'
            }`}
            onPress={() => {
              setBotNameStore(customName.trim());
              router.push('/register/step-2b');
            }}
          >
            <Text className="text-white font-bold text-lg font-body">Dernière étape →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
