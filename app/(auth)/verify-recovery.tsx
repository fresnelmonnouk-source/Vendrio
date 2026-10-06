import React, { useState, useRef, useEffect } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { WarningCircle } from 'phosphor-react-native';
import { authService } from '../../services/authService';
import { Screen, Txt, Button, BackButton, useTheme } from '../../components/ui';
import { fontFamily } from '../../constants/theme';

export default function VerifyRecoveryScreen() {
  const router = useRouter();
  const { c } = useTheme();
  const { email } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState(['', '', '', '', '', '', '', '']);
  const inputs = useRef<Array<TextInput | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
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

  const complete = code.every((d) => d !== '');
  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, '0');

  return (
    <Screen keyboard>
      <View className="flex-1 px-5 pt-4 pb-6">
        <View className="items-start">
          <BackButton />
        </View>

        <View className="mt-8 mb-8">
          <Txt variant="h1" className="mb-2">
            Vérifiez votre email
          </Txt>
          <Txt variant="bodyLg" tone="muted">
            Code à 8 chiffres envoyé à <Txt variant="bodyLg" tone="strong">{email}</Txt>
          </Txt>
        </View>

        {errorMsg ? (
          <View
            accessibilityRole="alert"
            className="bg-v-danger-bg border border-v-danger rounded-[16px] p-4 mb-4 flex-row items-center"
          >
            <WarningCircle size={20} color={c.dangerText} weight="regular" />
            <Txt variant="bodySm" tone="danger" className="flex-1 ml-2">
              {errorMsg}
            </Txt>
          </View>
        ) : null}

        <View className="flex-row justify-between mb-6">
          {code.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => {
                inputs.current[index] = ref;
              }}
              accessibilityLabel={`Chiffre ${index + 1} sur 8`}
              className={`w-[40px] h-[56px] rounded-[14px] text-center text-v-strong border ${
                focusedIndex === index
                  ? 'border-v-accent bg-v-accent-tint'
                  : digit
                    ? 'border-v-accent bg-v-surface'
                    : 'border-v-border bg-v-surface'
              }`}
              style={{ fontFamily: fontFamily.extrabold, fontSize: 22 }}
              keyboardType="number-pad"
              maxLength={8}
              value={digit}
              selectionColor={c.text}
              onFocus={() => setFocusedIndex(index)}
              onBlur={() => setFocusedIndex((f) => (f === index ? null : f))}
              onChangeText={(text) => handleChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              autoFocus={index === 0}
            />
          ))}
        </View>

        <View className="items-start">
          {timeLeft > 0 ? (
            <Txt variant="bodySm" tone="muted">
              Renvoyer le code dans{' '}
              <Txt variant="label" tone="strong">
                {mm}:{ss}
              </Txt>
            </Txt>
          ) : (
            <Pressable
              accessibilityRole="button"
              className="min-h-[44px] justify-center active:opacity-70"
              onPress={handleResend}
            >
              <Txt variant="label" tone="accent">
                Renvoyer le code
              </Txt>
            </Pressable>
          )}
        </View>

        <View className="flex-1" />

        <Button label="Vérifier" loading={loading} disabled={!complete} onPress={handleVerify} />
      </View>
    </Screen>
  );
}
