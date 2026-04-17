import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { authService } from '../../services/authService';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleReset = async () => {
    if (!email || !email.includes('@')) {
      setMessage('Veuillez entrer une adresse email valide');
      setStatus('error');
      return;
    }

    setStatus('loading');
    const { success, error } = await authService.resetPassword(email);

    if (success) {
      router.push({
        pathname: '/verify-recovery',
        params: { email },
      });
    } else {
      setStatus('error');
      // Amélioration du message d'erreur pour le debug réseau
      if (error?.toLowerCase().includes('fetch')) {
        setMessage("Erreur réseau : Impossible de contacter Supabase. Vérifiez l'URL dans votre fichier .env et votre connexion.");
      } else {
        setMessage(error || 'Erreur de connexion avec le serveur.');
      }
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-center px-8 relative"
      >
        {/* Navigation header minimaliste */}
        <TouchableOpacity className="absolute top-12 left-6 z-10 p-2" onPress={() => router.back()}>
          <Text className="text-primary font-bold text-[17px]">← Retour</Text>
        </TouchableOpacity>

        <View className="mb-10 mt-16">
          <Text className="font-title text-[36px] font-bold text-gray-900 mb-3 leading-tight">
            Mot de passe oublié
          </Text>
          <Text className="font-body text-gray-600 text-lg">
            Entrez votre email pour recevoir votre lien magique de réinitialisation.
          </Text>
        </View>

        {status === 'error' && (
          <View className="bg-red-50 border border-red-200 p-4 rounded-2xl mb-6">
            <Text className="text-red-600 text-center font-body">{message}</Text>
          </View>
        )}

        {status === 'success' && (
          <View className="bg-green-50 border border-green-200 p-4 rounded-2xl mb-6">
            <Text className="text-green-700 text-center font-body">{message}</Text>
          </View>
        )}

        <View className="space-y-4 mb-8">
          <View>
            <Text className="text-gray-700 font-bold text-base mb-2 px-1">Email associé</Text>
            <TextInput
              className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
              placeholder="marie.chen@example.com"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              editable={status !== 'success'}
            />
          </View>
        </View>

        {status !== 'success' ? (
          <TouchableOpacity
            className={`w-full h-[60px] rounded-full items-center justify-center shadow-md ${status === 'loading' ? 'bg-primary/80' : 'bg-primary'} active:opacity-80`}
            onPress={handleReset}
            disabled={status === 'loading'}
          >
            <Text className="text-white font-bold text-lg font-body">
              {status === 'loading' ? 'Demande en cours...' : 'Envoyer le lien'}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            className="w-full h-[60px] rounded-full border-2 border-primary items-center justify-center bg-transparent active:bg-gray-50"
            onPress={() => router.replace('/login')}
          >
            <Text className="text-primary font-bold text-lg font-body">Retour à la connexion</Text>
          </TouchableOpacity>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
