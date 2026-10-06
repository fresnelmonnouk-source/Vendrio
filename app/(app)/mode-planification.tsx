import React from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Sparkle, Compass, MapPinArea } from 'phosphor-react-native';
import type { Icon } from 'phosphor-react-native';
import { Screen, Txt, BackButton, useTheme } from '../../components/ui';

interface ModeCardProps {
  title: string;
  description: string;
  Icon: Icon;
  recommended?: boolean;
  onPress: () => void;
}

function ModeCard({ title, description, Icon: IconCmp, recommended, onPress }: ModeCardProps) {
  const { c, accent } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}${recommended ? ', recommandé' : ''}. ${description}`}
      onPress={onPress}
      className="rounded-[24px] bg-v-surface flex-row active:opacity-80"
      style={{
        padding: recommended ? 17 : 18,
        gap: 14,
        borderWidth: recommended ? 2 : 1,
        borderColor: recommended ? accent : c.border,
      }}
    >
      {recommended ? (
        <View
          className="absolute rounded-full bg-v-accent px-[10px] py-1"
          style={{ top: -13, right: 16 }}
        >
          <Txt variant="badge" tone="onaccent">
            RECOMMANDÉ
          </Txt>
        </View>
      ) : null}
      <View
        className={`w-[46px] h-[46px] rounded-[15px] items-center justify-center ${recommended ? 'bg-v-accent-tint' : 'bg-v-border'}`}
      >
        <IconCmp size={20} color={recommended ? accent : c.text} weight={recommended ? 'fill' : 'regular'} />
      </View>
      <View className="flex-1">
        <Txt variant="cardTitle" style={{ fontSize: 17, lineHeight: 22 }}>
          {title}
        </Txt>
        <Txt variant="bodySm" tone="muted" className="mt-1" style={{ lineHeight: 20.3 }}>
          {description}
        </Txt>
      </View>
    </Pressable>
  );
}

// Écran « Comment préparer ce voyage ? » (maquette planmode) : 3 modes de planification.
export default function ModePlanificationScreen() {
  const router = useRouter();

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-start">
          <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/accueil' as Href))} />
        </View>
        <Txt variant="h1" className="mt-6" style={{ lineHeight: 33 }} accessibilityRole="header">
          Comment préparer ce voyage ?
        </Txt>
        <View className="mt-6" style={{ gap: 12 }}>
          <ModeCard
            recommended
            Icon={Sparkle}
            title="Avec KIKO"
            description="KIKO analyse lieu, période et saison et compose votre carnet. Vous validez et réservez."
            onPress={() => router.push('/creer?mode=kiko' as Href)}
          />
          <ModeCard
            Icon={Compass}
            title="Moi-même"
            description="J'explore et je réserve directement hôtels, tables et activités."
            onPress={() => router.push('/explorer' as Href)}
          />
          <ModeCard
            Icon={MapPinArea}
            title="Avec un Pro local"
            description="Un guide ou un établissement sur place me conseille."
            onPress={() => router.push('/explorer' as Href)}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
