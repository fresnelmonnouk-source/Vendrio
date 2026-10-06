import React, { useState, useRef, useEffect } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../stores/authStore';
import { emailService } from '../../../services/emailService';
import { useCopilotStore } from '../../../stores/copilotStore';
import { supabase } from '../../../services/supabase';
import { RELATIONSHIP_LABELS } from '../../../constants/relationships';
import { parseDob } from '../../../utils/dateUtils';
import { Screen, Txt, Button, BackButton, StepBar } from '../../../components/ui';
import { fontFamily } from '../../../constants/theme';

export default function RegisterStep3() {
  const router = useRouter();
  const { user, profile, pendingCompanions, setPendingCompanions } = useAuthStore();
  const [code, setCode] = useState(['', '', '', '', '', '', '', '']);
  const inputs = useRef<Array<TextInput | null>>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [loading, setLoading] = useState(false);
  const [emailFallback, setEmailFallback] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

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

  const complete = code.every((d) => d !== '');
  const targetEmail = user?.email || emailFallback;

  return (
    <Screen keyboard>
      <View className="flex-row items-center px-5 pt-3">
        <BackButton />
        <StepBar step={4} total={4} />
      </View>

      <View className="flex-1 px-5 pt-8">
        <Txt variant="h1" className="mb-2">
          Vérifiez votre email
        </Txt>
        <Txt variant="body" tone="muted" className="mb-8">
          Saisissez le code à 8 chiffres envoyé{targetEmail ? ' à ' : '.'}
          {targetEmail ? <Txt variant="body" tone="strong">{targetEmail}</Txt> : null}
        </Txt>

        <View className="flex-row mb-6" style={{ gap: 6 }}>
          {code.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => { inputs.current[index] = ref; }}
              accessibilityLabel={`Chiffre ${index + 1} sur 8 du code`}
              className={`flex-1 h-[54px] rounded-[12px] border text-center text-v-text ${
                focusedIndex === index
                  ? 'border-v-accent bg-v-accent-tint'
                  : digit
                  ? 'border-v-outline bg-v-surface'
                  : 'border-v-border bg-v-surface'
              }`}
              style={{ fontFamily: fontFamily.extrabold, fontSize: 22, padding: 0 }}
              keyboardType="number-pad"
              maxLength={8}
              value={digit}
              onChangeText={(text) => handleChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              onFocus={() => setFocusedIndex(index)}
              onBlur={() => setFocusedIndex((i) => (i === index ? null : i))}
              autoFocus={index === 0}
            />
          ))}
        </View>

        <View className="items-start">
          {timeLeft > 0 ? (
            <Txt variant="bodySm" tone="muted">
              Renvoyer le code dans <Txt variant="label" tone="strong">{timeLeft}s</Txt>
            </Txt>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={handleResend}
              disabled={loading}
              className={`min-h-[44px] justify-center ${loading ? 'opacity-50' : 'active:opacity-70'}`}
            >
              <Txt variant="rowTitle" tone="accent">Renvoyer le code</Txt>
            </Pressable>
          )}
        </View>
      </View>

      <View className="px-5 pb-4 pt-2">
        <Button label="Créer mon compte" loading={loading} disabled={!complete} onPress={submit} />
      </View>
    </Screen>
  );
}
