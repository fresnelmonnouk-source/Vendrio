import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { WarningCircle, CheckCircle } from 'phosphor-react-native';
import { authService } from '../../services/authService';
import { Screen, Txt, Button, Input, BackButton, useTheme } from '../../components/ui';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { c, accent } = useTheme();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    },
    [],
  );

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
      // Redirection automatique après 2 secondes (annulée si l'écran est quitté avant)
      redirectTimer.current = setTimeout(() => {
        router.replace('/login');
      }, 2000);
    } else {
      setStatus('error');
      setMessage(error || 'Une erreur est survenue lors de la mise à jour.');
    }
  };

  const locked = status === 'success' || status === 'loading';

  return (
    <Screen keyboard>
      <View className="flex-1 px-5 pt-4 pb-6">
        <View className="items-start">
          <BackButton onPress={() => router.replace('/login')} />
        </View>

        <View className="mt-8 mb-8">
          <Txt variant="h1" className="mb-2">
            Nouveau mot de passe
          </Txt>
          <Txt variant="bodyLg" tone="muted">
            Saisissez votre nouveau mot de passe pour sécuriser votre compte.
          </Txt>
        </View>

        {status === 'error' && (
          <View
            accessibilityRole="alert"
            className="bg-v-danger-bg border border-v-danger rounded-[16px] p-4 mb-4 flex-row items-center"
          >
            <WarningCircle size={20} color={c.dangerText} weight="regular" />
            <Txt variant="bodySm" tone="danger" className="flex-1 ml-2">
              {message}
            </Txt>
          </View>
        )}

        {status === 'success' && (
          <View className="bg-v-accent-tint border border-v-accent rounded-[16px] p-4 mb-4 flex-row items-center">
            <CheckCircle size={20} color={accent} weight="regular" />
            <Txt variant="bodySm" tone="accent" className="flex-1 ml-2">
              {message}
            </Txt>
          </View>
        )}

        <Input
          label="Nouveau mot de passe"
          placeholder="••••••••"
          password
          contextMenuHidden={true}
          value={password}
          onChangeText={setPassword}
          editable={!locked}
        />
        <Input
          label="Confirmer le mot de passe"
          placeholder="••••••••"
          password
          contextMenuHidden={true}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          editable={!locked}
        />

        <View className="flex-1" />

        <Button
          label={status === 'loading' ? 'Mise à jour...' : status === 'success' ? "C'est fait !" : 'Enregistrer'}
          loading={status === 'loading'}
          disabled={status === 'success'}
          onPress={handleUpdate}
        />
        <Button
          label="Annuler et revenir"
          variant="ghost"
          className="mt-2"
          disabled={status === 'loading'}
          onPress={() => router.replace('/login')}
        />
      </View>
    </Screen>
  );
}
