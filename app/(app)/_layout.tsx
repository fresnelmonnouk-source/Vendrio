import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCopilotStore } from '../../stores/copilotStore';

export default function AppLayout() {
  const botName = useCopilotStore((state) => state.botName);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#FF6B35',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#F3F4F6',
          height: 65,
          paddingBottom: 10,
          paddingTop: 8,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 5,
        },
        tabBarLabelStyle: {
          fontFamily: 'Inter',
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="accueil"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="explorer"
        options={{
          title: 'Explorer',
          tabBarIcon: ({ color }) => <Ionicons name="compass" size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="creer"
        options={{
          title: 'Créer',
          tabBarIcon: ({ color }) => (
            <View className="bg-primary w-14 h-14 rounded-full items-center justify-center -mt-6 shadow-lg">
              <Ionicons name="add" size={32} color="white" />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="mes-voyages"
        options={{
          title: 'Voyages',
          tabBarIcon: ({ color }) => <Ionicons name="airplane" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="copilot"
        options={{
          title: botName || 'Assistant',
          tabBarIcon: ({ color }) => <Ionicons name="sparkles" size={24} color={color} />,
        }}
      />

      {/* ── Masquer tous les sous-écrans dynamiques de la tab bar ── */}
      <Tabs.Screen name="voyage/[id]" options={{ href: null }} />
      <Tabs.Screen name="programme/[id]" options={{ href: null }} />
      <Tabs.Screen name="modifier-programme/[id]" options={{ href: null }} />
      <Tabs.Screen name="pretrip/[id]" options={{ href: null }} />
      <Tabs.Screen name="passeport/[id]" options={{ href: null }} />
      <Tabs.Screen name="bot-voyage/[id]" options={{ href: null }} />
      <Tabs.Screen name="posttrip/[id]" options={{ href: null }} />
      <Tabs.Screen name="copilot-camera" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="destination/[id]" options={{ href: null }} />
      <Tabs.Screen name="destination/_place" options={{ href: null }} />
      <Tabs.Screen name="vols" options={{ href: null }} />
      <Tabs.Screen name="hotels" options={{ href: null }} />
      <Tabs.Screen name="mes-reservations" options={{ href: null }} />
      <Tabs.Screen name="ticket" options={{ href: null }} />
      <Tabs.Screen name="booking-flight" options={{ href: null }} />
      <Tabs.Screen name="booking-hotel" options={{ href: null }} />
    </Tabs>
  );
}
