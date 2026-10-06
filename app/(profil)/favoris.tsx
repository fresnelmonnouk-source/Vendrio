import { useRouter, type Href } from 'expo-router';
import { Heart } from 'phosphor-react-native';
import React, { useState } from 'react';
import { View, ScrollView } from 'react-native';

import { Screen, Txt, Button, BackButton, useTheme } from '../../components/ui';

export default function FavorisScreen() {
  const router = useRouter();
  const { accent } = useTheme();
  const [favoris] = useState<unknown[]>([]); // En V1, les favoris sont locaux ou vides au démarrage

  return (
    <Screen>
      <View className="flex-row items-center px-[18px] pt-2" style={{ gap: 12 }}>
        <BackButton />
        <View className="flex-1">
          <Txt variant="pageTitle" accessibilityRole="header">
            Mes favoris
          </Txt>
          <Txt variant="label" tone="muted">{`${favoris.length} destinations`}</Txt>
        </View>
      </View>

      {favoris.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-[88px] h-[88px] rounded-full bg-v-accent-tint items-center justify-center mb-6">
            <Heart size={40} color={accent} weight="regular" />
          </View>
          <Txt variant="cardTitle" className="mb-2 text-center">
            Aucun favori
          </Txt>
          <Txt variant="body" tone="muted" className="text-center mb-8">
            Sauvegardez des destinations depuis l'onglet Explorer pour les retrouver ici.
          </Txt>
          <Button
            label="Explorer les destinations"
            className="px-8"
            onPress={() => router.push('/explorer' as Href)}
          />
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4" showsVerticalScrollIndicator={false}>
          <View className="flex-row items-center mb-4 px-1" style={{ gap: 6 }}>
            <Heart size={14} color={accent} weight="fill" />
            <Txt variant="meta" tone="muted">
              Appuyez sur le cœur pour retirer des favoris
            </Txt>
          </View>
          {/* Les cartes de favoris seront rendues ici une fois connectées au store */}
          <View className="h-12" />
        </ScrollView>
      )}
    </Screen>
  );
}
