import React, { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../../services/authService';
import { Screen, Txt, Button, Input, BackButton, Alert } from '../../components/ui';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setErrorMsg('Veuillez remplir tous les champs');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    setNeedsConfirmation(false);
    try {
      const { success, error, needsConfirmation } = await authService.signInWithEmail(email, password);
      if (!success) {
        setErrorMsg(error || 'Identifiants invalides ou erreur système.');
        setNeedsConfirmation(!!needsConfirmation);
      } else {
        router.replace('/accueil');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Compte créé mais jamais confirmé : renvoie le code et reprend l'inscription à l'étape de vérification
  const handleResumeConfirmation = async () => {
    const target = email.trim();
    setIsLoading(true);
    setErrorMsg('');
    try {
      const { success, error } = await authService.resendOtp(target);
      if (!success) {
        setErrorMsg(error || "Impossible d'envoyer le code. Veuillez réessayer.");
        return;
      }
      await AsyncStorage.setItem('@vendrio_pending_email', target);
      router.push('/register/step-3');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen keyboard>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="items-start">
          <BackButton />
        </View>

        <View className="mt-8 mb-8">
          <Txt variant="h1" style={{ fontSize: 32, lineHeight: 35 }} className="mb-2">
            Bon retour
          </Txt>
          <Txt variant="bodyLg" tone="muted">
            Connectez-vous pour retrouver vos voyages.
          </Txt>
        </View>

        {errorMsg ? <Alert message={errorMsg} className="mb-4" /> : null}
        {needsConfirmation ? (
          <Button
            label="Recevoir un nouveau code"
            variant="outline"
            small
            loading={isLoading}
            onPress={handleResumeConfirmation}
            className="mb-4"
          />
        ) : null}

        <Input
          label="Email"
          placeholder="marie.chen@example.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Input
          label="Mot de passe"
          placeholder="••••••••"
          password
          contextMenuHidden={true}
          value={password}
          onChangeText={setPassword}
        />

        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Mot de passe oublié"
          className="self-end min-h-[44px] justify-center mb-2 active:opacity-70"
          onPress={() => router.push('/forgot-password')}
        >
          <Txt variant="label" tone="accent">
            Mot de passe oublié ?
          </Txt>
        </Pressable>

        <Button
          label={isLoading ? 'Connexion...' : 'Se connecter'}
          loading={isLoading}
          onPress={handleLogin}
        />

        <View className="flex-1" />

        <View className="flex-row flex-wrap justify-center items-center mt-10">
          <Txt variant="bodySm" tone="muted">
            Pas encore de compte ?{' '}
          </Txt>
          <Pressable
            accessibilityRole="link"
            className="min-h-[44px] justify-center active:opacity-70"
            onPress={() => router.replace('/register/step-1')}
          >
            <Txt variant="label" tone="accent">
              Créer un compte
            </Txt>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}
