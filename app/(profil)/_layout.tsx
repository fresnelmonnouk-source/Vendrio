// ─────────────────────────────────────────────────────────────
// app/(profil)/_layout.tsx — TravelFlow AI V1.0
// Layout du groupe de routes Profil (Stack sans header)
// ─────────────────────────────────────────────────────────────

import { Stack } from 'expo-router';

export default function ProfilLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="profil" />
      <Stack.Screen name="parametres" />
      <Stack.Screen name="historique" />
      <Stack.Screen name="favoris" />
    </Stack>
  );
}
