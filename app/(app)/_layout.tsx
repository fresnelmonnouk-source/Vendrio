import { Tabs } from 'expo-router';
import { TabBar } from '../../components/nav/TabBar';

export default function AppLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="accueil" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="explorer" options={{ title: 'Explorer' }} />
      <Tabs.Screen name="copilot" options={{ title: 'KIKO' }} />
      <Tabs.Screen name="mes-voyages" options={{ title: 'Voyages' }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages' }} />

      {/* Route conservée (tuile « Nouveau voyage » de l'accueil) mais absente de la barre */}
      <Tabs.Screen name="creer" options={{ href: null }} />
      <Tabs.Screen name="mode-planification" options={{ href: null }} />
      <Tabs.Screen name="valider-programme/[id]" options={{ href: null }} />

      {/* ── Masquer tous les sous-écrans dynamiques de la tab bar ── */}
      <Tabs.Screen name="voyage/[id]" options={{ href: null }} />
      <Tabs.Screen name="programme/[id]" options={{ href: null }} />
      <Tabs.Screen name="modifier-programme/[id]" options={{ href: null }} />
      <Tabs.Screen name="pretrip/[id]" options={{ href: null }} />
      <Tabs.Screen name="passeport/[id]" options={{ href: null }} />
      <Tabs.Screen name="bot-voyage/[id]" options={{ href: null }} />
      <Tabs.Screen name="posttrip/[id]" options={{ href: null }} />
      <Tabs.Screen name="copilot-camera" options={{ href: null }} />
      <Tabs.Screen name="copilot-voice" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="destination/[id]" options={{ href: null }} />
      <Tabs.Screen name="destination/_place" options={{ href: null }} />
      <Tabs.Screen name="vols" options={{ href: null }} />
      <Tabs.Screen name="hotels" options={{ href: null }} />
      <Tabs.Screen name="hotel/[id]" options={{ href: null }} />
      <Tabs.Screen name="mes-reservations" options={{ href: null }} />
      <Tabs.Screen name="ticket" options={{ href: null }} />
      <Tabs.Screen name="booking-flight" options={{ href: null }} />
      <Tabs.Screen name="booking-hotel" options={{ href: null }} />
      <Tabs.Screen name="wallet" options={{ href: null }} />
      <Tabs.Screen name="paiement-reussi" options={{ href: null }} />
    </Tabs>
  );
}
