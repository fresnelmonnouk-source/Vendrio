// ─────────────────────────────────────────────────────────────
// app/(profil)/profil.tsx — TravelFlow AI V1.0
// Écran Profil utilisateur (accès depuis tab photo profil)
// ─────────────────────────────────────────────────────────────

import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// ─── Mock Data ────────────────────────────────────────────────

const MOCK_PROFILE = {
  firstName: 'Marie',
  lastName: 'Chen',
  email: 'test@travelflow.ai',
  avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80',
  copilotName: 'KIKO',
  memberSince: '2026-01-15',
  totalVoyages: 3,
  totalCountries: 8,
  totalDays: 47,
  npsAvg: 9.2,
};

const MOCK_VOYAGES_HISTORY = [
  {
    id: 'v-past-1',
    title: 'Bali Spirituel',
    destination: 'Bali · Indonésie',
    date: 'Oct 2025',
    nps: 9,
    imageUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=300&q=80',
  },
  {
    id: 'v-past-2',
    title: 'Maroc Impérial',
    destination: 'Marrakech · Fès',
    date: 'Juil 2025',
    nps: 8,
    imageUrl: 'https://images.unsplash.com/photo-1539635278303-d4002c07eae3?w=300&q=80',
  },
];

// ─── Stat Card ────────────────────────────────────────────────

const StatCard = ({
  icon,
  value,
  label,
  color,
}: {
  icon: string;
  value: string | number;
  label: string;
  color: string;
}) => (
  <View className="flex-1 items-center bg-white rounded-2xl py-4 px-2 border border-gray-100 shadow-sm mx-1">
    <Ionicons name={icon as any} size={22} color={color} />
    <Text className="font-bold text-gray-800 text-xl mt-1">{value}</Text>
    <Text className="text-gray-500 text-xs font-medium mt-0.5 text-center">{label}</Text>
  </View>
);

// ─── Menu Item ────────────────────────────────────────────────

const MenuItem = ({
  icon,
  label,
  sublabel,
  onPress,
  color = '#374151',
  badge,
}: {
  icon: string;
  label: string;
  sublabel?: string;
  onPress: () => void;
  color?: string;
  badge?: string;
}) => (
  <TouchableOpacity
    onPress={onPress}
    className="flex-row items-center py-4 border-b border-gray-50"
    activeOpacity={0.7}
  >
    <View
      className="w-9 h-9 rounded-full items-center justify-center mr-3"
      style={{ backgroundColor: color + '18' }}
    >
      <Ionicons name={icon as any} size={18} color={color} />
    </View>
    <View className="flex-1">
      <Text className="font-semibold text-gray-800">{label}</Text>
      {sublabel && <Text className="text-gray-400 text-xs mt-0.5">{sublabel}</Text>}
    </View>
    {badge && (
      <View className="bg-primary px-2 py-0.5 rounded-full mr-2">
        <Text className="text-white font-bold text-xs">{badge}</Text>
      </View>
    )}
    <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
  </TouchableOpacity>
);

// ─── Screen ───────────────────────────────────────────────────

export default function ProfilScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* ── Header gradient ── */}
        <LinearGradient
          colors={['#FF6B35', '#FF8C5A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="pt-6 pb-10 px-6 items-center"
        >
          {/* Avatar */}
          <View className="relative mb-4">
            <Image
              source={{ uri: MOCK_PROFILE.avatarUrl }}
              className="w-24 h-24 rounded-full border-4 border-white shadow-lg"
            />
            <TouchableOpacity className="absolute bottom-0 right-0 bg-white w-8 h-8 rounded-full items-center justify-center shadow-md">
              <Ionicons name="camera" size={14} color="#FF6B35" />
            </TouchableOpacity>
          </View>

          <Text className="text-white font-bold text-2xl">
            {MOCK_PROFILE.firstName} {MOCK_PROFILE.lastName}
          </Text>
          <Text className="text-white/80 font-medium mt-1">{MOCK_PROFILE.email}</Text>

          {/* CoPilot badge */}
          <View className="flex-row items-center bg-white/20 rounded-full px-4 py-2 mt-3">
            <Ionicons name="sparkles" size={14} color="white" />
            <Text className="text-white font-bold text-sm ml-1.5">
              CoPilot : {MOCK_PROFILE.copilotName}
            </Text>
          </View>
        </LinearGradient>

        {/* ── Stats ── */}
        <View className="flex-row px-4 -mt-5 mb-6">
          <StatCard
            icon="airplane"
            value={MOCK_PROFILE.totalVoyages}
            label="Voyages"
            color="#FF6B35"
          />
          <StatCard icon="globe" value={MOCK_PROFILE.totalCountries} label="Pays" color="#7C3AED" />
          <StatCard icon="calendar" value={MOCK_PROFILE.totalDays} label="Jours" color="#3B82F6" />
          <StatCard icon="star" value={MOCK_PROFILE.npsAvg} label="NPS moy." color="#F59E0B" />
        </View>

        {/* ── Voyages récents ── */}
        <View className="px-4 mb-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="font-bold text-gray-800 text-lg">Voyages passés</Text>
            <TouchableOpacity onPress={() => router.push('/historique')}>
              <Text className="text-primary font-bold text-sm">Voir tout</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
            {MOCK_VOYAGES_HISTORY.map((voyage) => (
              <TouchableOpacity
                key={voyage.id}
                className="w-44 mr-3 rounded-2xl overflow-hidden bg-white border border-gray-100 shadow-sm"
              >
                <Image
                  source={{ uri: voyage.imageUrl }}
                  className="w-full h-24"
                  resizeMode="cover"
                />
                <View className="p-3">
                  <Text className="font-bold text-gray-800 text-sm" numberOfLines={1}>
                    {voyage.title}
                  </Text>
                  <Text className="text-gray-500 text-xs mt-0.5">{voyage.date}</Text>
                  <View className="flex-row items-center mt-2">
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text className="text-gray-600 font-bold text-xs ml-1">
                      NPS {voyage.nps}/10
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ── Menu Mon Compte ── */}
        <View className="px-4 mb-4">
          <Text className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-2 px-1">
            Mon Compte
          </Text>
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4">
            <MenuItem
              icon="person-outline"
              label="Modifier mon profil"
              sublabel="Nom, prénom, photo"
              onPress={() => {}}
              color="#FF6B35"
            />
            <MenuItem
              icon="sparkles-outline"
              label="Mon CoPilot"
              sublabel={`Actuellement : ${MOCK_PROFILE.copilotName}`}
              onPress={() => {}}
              color="#7C3AED"
            />
            <MenuItem
              icon="lock-closed-outline"
              label="Sécurité"
              sublabel="Mot de passe, 2FA"
              onPress={() => {}}
              color="#374151"
            />
          </View>
        </View>

        {/* ── Menu Voyage ── */}
        <View className="px-4 mb-4">
          <Text className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-2 px-1">
            Voyage
          </Text>
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4">
            <MenuItem
              icon="time-outline"
              label="Historique de voyages"
              sublabel={`${MOCK_PROFILE.totalVoyages} voyages`}
              onPress={() => router.push('/historique')}
              color="#3B82F6"
            />
            <MenuItem
              icon="heart-outline"
              label="Mes favoris"
              sublabel="Destinations sauvegardées"
              onPress={() => router.push('/(profil)/favoris')}
              color="#EF4444"
            />
          </View>
        </View>

        {/* ── Menu Paramètres ── */}
        <View className="px-4 mb-4">
          <Text className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-2 px-1">
            Préférences
          </Text>
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4">
            <MenuItem
              icon="settings-outline"
              label="Paramètres"
              sublabel="Notifications, langue, devise"
              onPress={() => router.push('/parametres')}
              color="#6B7280"
            />
            <MenuItem
              icon="help-circle-outline"
              label="Aide & Support"
              onPress={() => {}}
              color="#6B7280"
            />
            <MenuItem
              icon="document-text-outline"
              label="CGU & Confidentialité"
              onPress={() => {}}
              color="#6B7280"
            />
          </View>
        </View>

        {/* ── Déconnexion ── */}
        <View className="px-4 mb-12">
          <TouchableOpacity
            className="bg-red-50 border border-red-200 rounded-2xl py-4 items-center flex-row justify-center"
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={20} color="#EF4444" />
            <Text className="text-red-500 font-bold text-base ml-2">Se déconnecter</Text>
          </TouchableOpacity>

          <Text className="text-gray-400 text-xs text-center mt-4">
            TravelFlow AI v1.0 · Membre depuis janv. 2026
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
