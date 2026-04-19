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
import { authService } from '../../services/authService';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMsg('Veuillez remplir tous les champs');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    const { success, error } = await authService.signInWithEmail(email, password);
    setIsLoading(false);

    if (!success) {
      setErrorMsg(error || 'Identifiants invalides ou erreur système.');
    } else {
      router.replace('/accueil');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-center px-8"
      >
        <View className="mb-12">
          <Text className="font-title text-[40px] leading-tight font-bold text-gray-900 mb-3">
            Bon retour
          </Text>
          <Text className="font-body text-gray-600 text-lg">
            Prêt pour votre prochaine aventure ?
          </Text>
        </View>

        {errorMsg ? (
          <View className="bg-red-50 border border-red-200 p-4 rounded-2xl mb-6">
            <Text className="text-red-600 text-center font-body font-medium">{errorMsg}</Text>
          </View>
        ) : null}

        <View className="space-y-5 mb-10">
          <View>
            <Text className="text-gray-700 font-bold text-base mb-2 px-1">Email</Text>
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
            <Text className="text-gray-700 font-bold text-base mb-2 px-1">Mot de passe</Text>
            <TextInput
              className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
              placeholder="••••••••"
              placeholderTextColor="#9CA3AF"
              secureTextEntry
              contextMenuHidden={true}
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <TouchableOpacity
            className="self-end mt-3 px-1 py-1"
            onPress={() => router.push('/forgot-password')}
          >
            <Text className="text-primary font-bold text-base">Mot de passe oublié ?</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          className={`w-full h-[60px] rounded-full flex-row items-center justify-center shadow-md ${isLoading ? 'bg-primary/80' : 'bg-primary'} active:opacity-80`}
          onPress={handleLogin}
          disabled={isLoading}
        >
          {isLoading ? <ActivityIndicator color="white" className="mr-2" /> : null}
          <Text className="text-white font-bold text-lg font-body">
            {isLoading ? 'Connexion...' : 'Se connecter'}
          </Text>
        </TouchableOpacity>

        <View className="flex-row justify-center mt-10">
          <Text className="text-gray-600 text-base font-body">Nouveau voyageur ? </Text>
          <TouchableOpacity onPress={() => router.replace('/register/step-1')}>
            <Text className="text-primary font-bold text-base">Créer un compte</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
