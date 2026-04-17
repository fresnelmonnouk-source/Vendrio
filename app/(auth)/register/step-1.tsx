import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../stores/authStore';

export default function RegisterStep1() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(false);

  const setUser = useAuthStore((state) => state.setUser);

  const validatePassword = (pwd: string): string | null => {
    if (pwd.length < 12)           return 'Le mot de passe doit faire au moins 12 caractères.';
    if (!/[A-Z]/.test(pwd))        return 'Le mot de passe doit contenir au moins une majuscule.';
    if (!/[a-z]/.test(pwd))        return 'Le mot de passe doit contenir au moins une minuscule.';
    if (!/[0-9]/.test(pwd))        return 'Le mot de passe doit contenir au moins un chiffre.';
    if (!/[^A-Za-z0-9]/.test(pwd)) return 'Le mot de passe doit contenir au moins un caractère spécial.';
    return null;
  };

  const handleNext = async () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('Veuillez entrer une adresse email valide.');
      return;
    }
    const pwdError = validatePassword(password);
    if (pwdError) {
      alert(pwdError);
      return;
    }
    if (password !== repeatPassword) {
      alert('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    const { success, user, error } = await authService.signUp(email, password, firstName, lastName);
    setLoading(false);

    if (success) {
      // Stocker temporairement l'user (notamment l'email) pour l'étape 3
      setUser(user as any);
      router.push('/register/step-2');
    } else {
      alert(error || "Une erreur est survenue lors de l'inscription.");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 px-8 pt-10"
      >
        <TouchableOpacity className="mb-6 self-start p-2 -ml-2" onPress={() => router.back()}>
          <Text className="text-primary font-bold text-[17px]">← Retour</Text>
        </TouchableOpacity>

        <View className="mb-8">
          <Text className="font-title text-[36px] leading-tight font-bold text-gray-900 mb-3">
            Créons votre compte
          </Text>
        </View>

        <View className="space-y-4">
          <View className="flex-row space-x-4">
            <View className="flex-1">
              <Text className="text-gray-700 font-bold mb-2 px-1">Prénom</Text>
              <TextInput
                className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
                placeholder="Marie"
                placeholderTextColor="#9CA3AF"
                value={firstName}
                onChangeText={setFirstName}
              />
            </View>
            <View className="flex-1">
              <Text className="text-gray-700 font-bold mb-2 px-1">Nom</Text>
              <TextInput
                className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
                placeholder="Chen"
                placeholderTextColor="#9CA3AF"
                value={lastName}
                onChangeText={setLastName}
              />
            </View>
          </View>
          <View>
            <Text className="text-gray-700 font-bold mb-2 px-1">Email</Text>
            <TextInput
              className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
              placeholder="marie.chen@example.com"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>
          <View>
            <Text className="text-gray-700 font-bold mb-2 px-1">Mot de passe</Text>
            <TextInput
              className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
              placeholder="••••••••"
              secureTextEntry
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={setPassword}
            />
          </View>
          <View>
            <Text className="text-gray-700 font-bold mb-2 px-1">Répéter le mot de passe</Text>
            <TextInput
              className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
              placeholder="••••••••"
              secureTextEntry
              placeholderTextColor="#9CA3AF"
              value={repeatPassword}
              onChangeText={setRepeatPassword}
            />
          </View>
        </View>

        <TouchableOpacity
          className={`w-full h-[60px] rounded-full items-center justify-center mt-10 shadow-md active:opacity-80 ${(!email || !password || password !== repeatPassword || loading) ? 'bg-primary/50' : 'bg-primary'}`}
          onPress={handleNext}
          disabled={!email || !password || password !== repeatPassword || loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-bold text-lg font-body">Étape suivante →</Text>
          )}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
