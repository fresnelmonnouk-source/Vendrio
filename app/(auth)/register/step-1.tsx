import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';

export default function RegisterStep1() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const handleNext = () => {
    router.push('/(auth)/register/step-2');
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 px-8 pt-10">
        <TouchableOpacity className="mb-6 self-start p-2 -ml-2" onPress={() => router.back()}>
          <Text className="text-primary font-bold text-[17px]">← Retour</Text>
        </TouchableOpacity>

        <View className="mb-8">
          <Text className="font-title text-[36px] leading-tight font-bold text-gray-900 mb-3">
            Créons votre compte
          </Text>
          <View className="bg-green-100 self-start px-3 py-1.5 rounded-full border border-green-200">
            <Text className="text-green-800 font-bold font-body text-sm">C'est gratuit, pour toujours ✨</Text>
          </View>
        </View>

        <View className="space-y-4">
          <View className="flex-row space-x-4">
            <View className="flex-1">
              <Text className="text-gray-700 font-bold mb-2 px-1">Prénom</Text>
              <TextInput
                className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
                placeholder="Marie"
                placeholderTextColor="#9CA3AF"
                value={firstName} onChangeText={setFirstName}
              />
            </View>
            <View className="flex-1">
              <Text className="text-gray-700 font-bold mb-2 px-1">Nom</Text>
              <TextInput
                className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
                placeholder="Chen"
                placeholderTextColor="#9CA3AF"
                value={lastName} onChangeText={setLastName}
              />
            </View>
          </View>
          <View>
            <Text className="text-gray-700 font-bold mb-2 px-1">Email</Text>
            <TextInput
              className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
              placeholder="marie.chen@example.com"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none" keyboardType="email-address"
              value={email} onChangeText={setEmail}
            />
          </View>
          <View>
            <Text className="text-gray-700 font-bold mb-2 px-1">Mot de passe</Text>
            <TextInput
              className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
              placeholder="••••••••" secureTextEntry
              placeholderTextColor="#9CA3AF"
              value={password} onChangeText={setPassword}
            />
          </View>
        </View>

        <TouchableOpacity 
          className="bg-primary w-full h-[60px] rounded-full items-center justify-center mt-10 shadow-md active:opacity-80"
          onPress={handleNext}
        >
          <Text className="text-white font-bold text-lg font-body">Étape suivante →</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
