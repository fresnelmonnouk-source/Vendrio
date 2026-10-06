// app/(profil)/_layout.tsx — Vendrio
// Groupe Profil : pile sans en-tête. L'écran « profil » affiche la barre d'onglets (maquette) ;
// ce groupe est hors du navigateur Tabs, on réutilise donc la TabBar avec un état/navigation minimal.

import { Stack, useRouter, useSegments, type Href } from 'expo-router';
import { useMemo, type ComponentProps } from 'react';
import { View } from 'react-native';

import { TabBar } from '../../components/nav/TabBar';
import { useTheme } from '../../components/ui';

const TAB_ROUTES = ['accueil', 'explorer', 'copilot', 'mes-voyages', 'messages'] as const;

export default function ProfilLayout() {
  const router = useRouter();
  const segments = useSegments() as string[];
  const { c } = useTheme();
  const showBar = segments[segments.length - 1] === 'profil';

  const state = useMemo(
    () => ({
      index: TAB_ROUTES.length,
      routes: [...TAB_ROUTES, 'profil'].map((name) => ({ key: name, name })),
    }),
    [],
  );
  const navigation = useMemo(
    () => ({
      emit: () => ({ defaultPrevented: false }),
      navigate: (name: string) => router.navigate(`/${name}` as Href),
    }),
    [router],
  );

  return (
    <View className="flex-1" style={{ backgroundColor: c.bg }}>
      <View className="flex-1">
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
          <Stack.Screen name="profil" />
          <Stack.Screen name="parametres" />
          <Stack.Screen name="mot-de-passe" />
          <Stack.Screen name="historique" />
          <Stack.Screen name="favoris" />
          <Stack.Screen name="mes-proches" />
        </Stack>
      </View>
      {showBar ? (
        <TabBar {...({ state, navigation } as unknown as ComponentProps<typeof TabBar>)} />
      ) : null}
    </View>
  );
}
