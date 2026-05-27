import React, { useState, useRef, useEffect } from 'react';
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../services/authService';

export default function VerifyRecoveryScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState(['', '', '', '', '', '', '', '']);
  const inputs = useRef<Array<TextInput | null>>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (timeLeft > 0) {
      const timerId = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timerId);
    }
  }, [timeLeft]);

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && index > 0 && code[index] === '') {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleChange = (text: string, index: number) => {
    if (text.length > 1) {
      const pastedCode = text.replace(/[^0-9]/g, '').slice(0, 8).split('');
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

  const handleVerify = async () => {
    const fullCode = code.join('');
    if (fullCode.length < 8) return;

    if (!email) {
      setErrorMsg('Email manquant. Veuillez recommencer.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    const { success, error } = await authService.verifyOtp(email, fullCode, 'recovery');
    setLoading(false);

    if (success) {
      router.replace('/reset-password');
    } else {
      setErrorMsg(error || 'Code invalide ou expiré.');
    }
  };

  const handleResend = async () => {
    if (!email) return;
    setLoading(true);
    const { success, error } = await authService.resetPassword(email);
    setLoading(false);
    if (success) {
      setTimeLeft(60);
      setErrorMsg('');
    } else {
      setErrorMsg(error || 'Erreur lors de l’envoi.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 px-5 pt-10"
      >
        <TouchableOpacity className="mb-6 self-start p-2 -ml-2" onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FF6B35" />
        </TouchableOpacity>

        <View className="mb-10">
          <Text className="font-title text-[36px] leading-tight font-bold text-gray-900 mb-3">
            Vérification
          </Text>
          <Text className="font-body text-gray-600 text-lg leading-relaxed">
            Saisissez le code à 8 chiffres envoyé par e-mail à :
            <Text className="font-bold text-gray-800"> {email}</Text>
          </Text>
        </View>

        {errorMsg ? (
          <View className="bg-red-50 p-4 rounded-xl mb-6 flex-row items-center border border-red-100">
            <Ionicons name="alert-circle" size={20} color="#DC2626" />
            <Text className="text-red-600 ml-2 font-medium">{errorMsg}</Text>
          </View>
        ) : null}

        <View className="flex-row justify-between mb-10 w-full">
          {code.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => { inputs.current[index] = ref; }}
              className={`w-[36px] h-[58px] bg-white border-2 ${digit ? 'border-primary' : 'border-gray-200'} rounded-xl text-center text-xl font-bold text-gray-900 shadow-sm`}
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
            <TouchableOpacity onPress={handleResend} className="p-2">
              <Text className="text-primary font-bold text-base">Renvoyer le code</Text>
            </TouchableOpacity>
          )}
        </View>

        <View className="flex-1 justify-end pb-10">
          <TouchableOpacity
            className={`w-full h-[60px] rounded-full items-center justify-center shadow-md ${code.every((d) => d !== '') && !loading ? 'bg-primary' : 'bg-primary/50'}`}
            disabled={!code.every((d) => d !== '') || loading}
            onPress={handleVerify}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-lg font-body">Continuer</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
