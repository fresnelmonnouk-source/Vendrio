import React, { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { authService } from '../../services/authService';
import { Screen, Txt, Button, Input, BackButton } from '../../components/ui';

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

        {errorMsg ? (
          <View
            accessibilityRole="alert"
            className="bg-v-danger-bg border border-v-danger rounded-[16px] p-4 mb-4"
          >
            <Txt variant="bodySm" tone="danger">
              {errorMsg}
            </Txt>
          </View>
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
