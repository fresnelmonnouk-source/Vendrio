import React from 'react';
import { View, Text, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function VerifyEmailScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-background justify-center items-center px-8">
      <View className="bg-green-100 rounded-full w-24 h-24 mb-8 items-center justify-center border-4 border-green-200">
        <Ionicons name="checkmark" size={50} color="#166534" />
      </View>
      <Text className="font-title text-4xl text-center font-bold text-gray-900 mb-4">
        Compte vérifié !
      </Text>
      <Text className="font-body text-center text-gray-600 text-lg mb-12 px-4 leading-relaxed">
        Votre profil TravelFlow AI est prêt. Laissez-nous préparer votre première aventure et
        configurer votre CoPilot.
      </Text>

      <TouchableOpacity
        className="bg-primary w-full h-[60px] rounded-full items-center justify-center shadow-lg active:opacity-80"
        onPress={() => router.replace('/accueil')}
      >
        <Text className="text-white font-bold text-lg font-body">C'est parti →</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
