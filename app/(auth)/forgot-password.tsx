import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { EnvelopeSimple } from 'phosphor-react-native';
import { authService } from '../../services/authService';
import { Screen, Txt, Button, Input, BackButton, useTheme } from '../../components/ui';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { accent } = useTheme();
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
    <Screen keyboard>
      <View className="flex-1 px-5 pt-4 pb-6">
        <View className="items-start">
          <BackButton />
        </View>

        <View
          accessible={false}
          className="w-[64px] h-[64px] rounded-[20px] bg-v-accent-tint items-center justify-center mt-8"
        >
          <EnvelopeSimple size={28} color={accent} weight="regular" />
        </View>

        <View className="mt-6 mb-8">
          <Txt variant="h1" className="mb-2">
            Mot de passe oublié
          </Txt>
          <Txt variant="bodyLg" tone="muted">
            Saisissez votre email, nous vous envoyons un lien de réinitialisation.
          </Txt>
        </View>

        {status === 'error' && (
          <View
            accessibilityRole="alert"
            className="bg-v-danger-bg border border-v-danger rounded-[16px] p-4 mb-4"
          >
            <Txt variant="bodySm" tone="danger">
              {message}
            </Txt>
          </View>
        )}

        {status === 'success' && (
          <View className="bg-v-accent-tint border border-v-accent rounded-[16px] p-4 mb-4">
            <Txt variant="bodySm" tone="accent">
              {message}
            </Txt>
          </View>
        )}

        <Input
          label="Email"
          placeholder="marie.chen@example.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          editable={status !== 'success'}
        />

        <View className="flex-1" />

        {status !== 'success' ? (
          <Button
            label={status === 'loading' ? 'Demande en cours...' : 'Envoyer le lien'}
            loading={status === 'loading'}
            onPress={handleReset}
          />
        ) : (
          <Button label="Retour à la connexion" variant="outline" onPress={() => router.replace('/login')} />
        )}
      </View>
    </Screen>
  );
}
