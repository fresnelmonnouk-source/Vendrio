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
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../services/authService';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleUpdate = async () => {
    if (!password || password.length < 6) {
      setMessage('Le mot de passe doit faire au moins 6 caractères');
      setStatus('error');
      return;
    }

    if (password !== confirmPassword) {
      setMessage('Les mots de passe ne correspondent pas');
      setStatus('error');
      return;
    }

    setStatus('loading');
    const { success, error } = await authService.updatePassword(password);

    if (success) {
      setStatus('success');
      setMessage('Mot de passe mis à jour avec succès !');
      // Redirection automatique après 2 secondes
      setTimeout(() => {
        router.replace('/login');
      }, 2000);
    } else {
      setStatus('error');
      setMessage(error || 'Une erreur est survenue lors de la mise à jour.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-center px-8"
      >
        <View className="mb-10">
          <View className="w-16 h-16 bg-primary/10 rounded-2xl items-center justify-center mb-6">
            <Ionicons name="lock-open" size={32} color="#FF6B35" />
          </View>
          <Text className="font-title text-[32px] font-bold text-gray-900 mb-2 leading-tight">
            Nouveau mot de passe
          </Text>
          <Text className="font-body text-gray-600 text-lg">
            Saisissez votre nouveau mot de passe pour sécuriser votre compte.
          </Text>
        </View>

        {status === 'error' && (
          <View className="bg-red-50 border border-red-200 p-4 rounded-2xl mb-6 flex-row items-center">
            <Ionicons name="alert-circle" size={20} color="#DC2626" className="mr-2" />
            <Text className="text-red-600 font-body flex-1">{message}</Text>
          </View>
        )}

        {status === 'success' && (
          <View className="bg-green-50 border border-green-200 p-4 rounded-2xl mb-6 flex-row items-center">
            <Ionicons name="checkmark-circle" size={20} color="#059669" className="mr-2" />
            <Text className="text-green-700 font-body flex-1">{message}</Text>
          </View>
        )}

        <View className="space-y-4 mb-8">
          <View>
            <Text className="text-gray-700 font-bold text-base mb-2 px-1">Nouveau mot de passe</Text>
            <TextInput
              className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
              placeholder="••••••••"
              placeholderTextColor="#9CA3AF"
              secureTextEntry
              contextMenuHidden={true}
              value={password}
              onChangeText={setPassword}
              editable={status !== 'success' && status !== 'loading'}
            />
          </View>

          <View>
            <Text className="text-gray-700 font-bold text-base mb-2 px-1">Confirmer le mot de passe</Text>
            <TextInput
              className="w-full h-[60px] bg-white border border-gray-200 focus:border-primary rounded-2xl px-5 text-gray-900 font-body text-base"
              placeholder="••••••••"
              placeholderTextColor="#9CA3AF"
              secureTextEntry
              contextMenuHidden={true}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={status !== 'success' && status !== 'loading'}
            />
          </View>
        </View>

        <TouchableOpacity
          className={`w-full h-[60px] rounded-full items-center justify-center shadow-md ${
            status === 'loading' ? 'bg-primary/80' : status === 'success' ? 'bg-green-500' : 'bg-primary'
          } active:opacity-80`}
          onPress={handleUpdate}
          disabled={status === 'loading' || status === 'success'}
        >
          {status === 'loading' ? (
            <View className="flex-row items-center">
              <Text className="text-white font-bold text-lg font-body mr-2">Mise à jour...</Text>
            </View>
          ) : (
            <Text className="text-white font-bold text-lg font-body">
              {status === 'success' ? 'C\'est fait !' : 'Mettre à jour'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          className="mt-6 items-center" 
          onPress={() => router.replace('/login')}
          disabled={status === 'loading'}
        >
          <Text className="text-gray-500 font-medium font-body">Annuler et revenir</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
