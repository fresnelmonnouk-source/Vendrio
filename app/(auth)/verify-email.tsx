import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'phosphor-react-native';
import { Screen, Txt, Button, useTheme } from '../../components/ui';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { accent } = useTheme();

  return (
    <Screen>
      <View className="flex-1 px-5 pb-6">
        <View className="flex-1 items-center justify-center">
          <View
            accessible={false}
            className="w-[96px] h-[96px] rounded-full bg-v-accent-tint border border-v-accent items-center justify-center mb-8"
          >
            <Check size={44} color={accent} weight="bold" />
          </View>
          <Txt variant="h1" className="text-center mb-3">
            Compte vérifié !
          </Txt>
          <Txt variant="bodyLg" tone="muted" className="text-center px-4">
            Votre profil Vendrio est prêt. Laissez-nous préparer votre première aventure et
            configurer votre CoPilot.
          </Txt>
        </View>

        <Button label="C'est parti" onPress={() => router.replace('/accueil')} />
      </View>
    </Screen>
  );
}
