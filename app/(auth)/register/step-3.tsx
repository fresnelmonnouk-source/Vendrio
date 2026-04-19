import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../stores/authStore';
import { emailService } from '../../../services/emailService';
import { useCopilotStore } from '../../../stores/copilotStore';
import { ActivityIndicator } from 'react-native';
import { supabase } from '../../../services/supabase';
import { RELATIONSHIP_LABELS } from '../../../constants/relationships';
import { parseDob } from '../../../utils/dateUtils';

export default function RegisterStep3() {
  const router = useRouter();
  const [code, setCode] = useState(['', '', '', '', '', '', '', '']);
  const inputs = useRef<Array<TextInput | null>>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [loading, setLoading] = useState(false);
  const [emailFallback, setEmailFallback] = useState<string | null>(null);

  useEffect(() => {
    if (timeLeft > 0) {
      const timerId = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timerId);
    }
  }, [timeLeft]);

  useEffect(() => {
    const checkEmail = async () => {
      if (user?.email) {
        await AsyncStorage.setItem('@vendrio_pending_email', user.email);
        setEmailFallback(user.email);
      } else {
        const stored = await AsyncStorage.getItem('@vendrio_pending_email');
        if (stored) setEmailFallback(stored);
      }
    };
    checkEmail();
  }, [user]);

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && index > 0 && code[index] === '') {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleChange = (text: string, index: number) => {
    if (text.length > 1) {
      const pastedCode = text
        .replace(/[^0-9]/g, '')
        .slice(0, 8)
        .split('');
      const newCode = [...code];
      pastedCode.forEach((char, i) => {
        if (i < 8) newCode[i] = char;
      });
      setCode(newCode);
      if (pastedCode.length === 8) {
        inputs.current[7]?.focus();
      }
      return;
    }

    const newCode = [...code];
    newCode[index] = text;
    setCode(newCode);

    if (text !== '' && index < 7) {
      inputs.current[index + 1]?.focus();
    }
  };

  const { user, profile, pendingCompanions, setPendingCompanions } = useAuthStore();
  const submit = async () => {
    const fullCode = code.join('');
    if (fullCode.length < 8) return;

    if (!user?.email) {
      alert('Erreur : Email manquant. Recommencez l’inscription.');
      router.replace('/register/step-1');
      return;
    }

    setLoading(true);
    const { success, data, error } = await authService.verifyOtp(user.email, fullCode);
    setLoading(false);

    if (success) {
      // 1. Récupérer le profil complet (frais du trigger Supabase)
      if (data?.user?.id) {
        await authService.fetchProfile(data.user.id);
      } else if (user?.id) {
        await authService.fetchProfile(user.id);
      }

      // 2. Appliquer le nom du compagnon choisi lors de l'onboarding
      try {
        const savedName = await AsyncStorage.getItem('@vendrio_companion_name');
        if (savedName) {
          useCopilotStore.getState().setBotName(savedName);
        }
      } catch (_e) {
        // Nom du compagnon non trouvé — valeur par défaut conservée
      }

      // 2. Envoi de l'email de bienvenue (transactionnel)
      await emailService.sendWelcomeEmail(user.email, profile?.firstName || 'Voyageur');

      // 3. Sauvegarde des proches si présents
      if (pendingCompanions.length > 0) {
        try {
          const rows = pendingCompanions.map((c) => ({
            userId:          user.id,
            relationship:    c.relationship,
            firstName:       c.firstName,
            lastName:        c.lastName,
            dateOfBirth:     parseDob(c.dateOfBirth) ?? null,
            consentDeclared: true,
            consentText:     RELATIONSHIP_LABELS[c.relationship].consent,
            consentAt:       new Date().toISOString(),
          }));

          const { error: companionError } = await supabase.from('travel_companions').insert(rows);
          if (companionError) throw companionError;
          setPendingCompanions([]); // Nettoyer
        } catch (err: any) {
          console.warn('[RegisterStep3] Erreur sauvegarde proches post-OTP:', err.message);
        }
      }

      router.replace('/accueil');
    }
  };

  const handleResend = async () => {
    const targetEmail = user?.email || emailFallback;
    if (!targetEmail) {
      alert('Email manquant. Recommencez l’inscription.');
      router.replace('/register/step-1');
      return;
    }
    
    setLoading(true);
    const { success, error: resendError } = await authService.resendOtp(targetEmail);
    setLoading(false);
    
    if (success) {
      alert('Un nouveau code vous a été envoyé.');
      setTimeLeft(60);
    } else {
      alert(resendError || 'Erreur lors de l’envoi du code.');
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

        <View className="mb-10">
          <Text className="font-title text-[36px] leading-tight font-bold text-gray-900 mb-3">
            Vérification
          </Text>
          <Text className="font-body text-gray-600 text-lg leading-relaxed">
            Saisissez le code à 8 chiffres envoyé.
          </Text>
        </View>

        <View className="flex-row justify-center space-x-1.5 mb-10 w-full">
          {code.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => (inputs.current[index] = ref)}
              className={`w-[36px] h-[54px] bg-white border-2 ${digit ? 'border-primary' : 'border-gray-200'} rounded-lg text-center text-xl font-bold text-gray-900 shadow-sm`}
              keyboardType="number-pad"
              maxLength={8}
              value={digit}
              onChangeText={(text) => handleChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              autoFocus={index === 0}
            />
          ))}
        </View>

        <View className="items-center mb-10">
          {timeLeft > 0 ? (
            <Text className="text-gray-500 font-body text-base">
              Renvoyer le code dans <Text className="font-bold text-gray-700">{timeLeft}s</Text>
            </Text>
          ) : (
            <TouchableOpacity 
              onPress={handleResend} 
              className={`p-2 ${loading ? 'opacity-50' : 'active:opacity-70'}`}
              disabled={loading}
            >
              <Text className="text-primary font-bold text-base">Renvoyer le code</Text>
            </TouchableOpacity>
          )}
        </View>

        <View className="flex-1 justify-end pb-10">
          <TouchableOpacity
            className={`w-full h-[60px] rounded-full items-center justify-center shadow-md ${code.every((d) => d !== '') && !loading ? 'bg-primary active:opacity-80' : 'bg-primary/50'}`}
            disabled={!code.every((d) => d !== '') || loading}
            onPress={submit}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-lg font-body">Créer mon compte</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
