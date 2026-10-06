import React, { useEffect } from 'react';
import { View, ScrollView, Pressable, Image, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AirplaneTilt,
  ArrowRight,
  ArrowUp,
  Bed,
  Compass,
  Plus,
  Receipt,
  Scan,
  Sparkle,
} from 'phosphor-react-native';
import { useVoyageStore } from '../../stores/voyageStore';
import { useAuthStore } from '../../stores/authStore';
import { Screen, Txt, Button, useTheme } from '../../components/ui';
import { HomeHeader } from '../../components/home/HomeHeader';
import { QuickTile } from '../../components/home/QuickTile';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=800&auto=format&fit=crop';

const INSPIRATIONS = [
  {
    id: '1',
    title: 'Pérou',
    img: 'https://images.unsplash.com/photo-1526392060635-9d6019884377?q=80&w=400&auto=format&fit=crop',
  },
  {
    id: '2',
    title: 'Vietnam',
    img: 'https://images.unsplash.com/photo-1528127269322-539801943592?q=80&w=400&auto=format&fit=crop',
  },
  {
    id: '3',
    title: 'Tanzanie',
    img: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?q=80&w=400&auto=format&fit=crop',
  },
];

export default function AccueilScreen() {
  const router = useRouter();
  const { c, accent, accentText, onAccent } = useTheme();
  const { voyageActif, voyages, fetchVoyages, fetchVoyageActif, isLoading } = useVoyageStore();
  const { profile } = useAuthStore();

  const today = Date.now();
  const calcProgress = () => {
    if (!voyageActif) return 0;
    const start = new Date(voyageActif.startDate).getTime();
    const end = new Date(voyageActif.endDate).getTime();
    const created = new Date(voyageActif.createdAt).getTime();
    if (voyageActif.status === 'active') {
      return Math.min(100, Math.max(0, Math.round(((today - start) / (end - start)) * 100)));
    }
    if (voyageActif.status === 'preparing') {
      const total = start - created;
      return total > 0 ? Math.min(100, Math.max(0, Math.round(((today - created) / total) * 100))) : 0;
    }
    return 0;
  };
  const progressPct = calcProgress();
  const daysUntil = voyageActif ? Math.ceil((new Date(voyageActif.startDate).getTime() - today) / 86400000) : 0;

  useEffect(() => {
    fetchVoyages();
    fetchVoyageActif();
  }, []);

  const voyagesPasses = voyages.filter((v) => v.status === 'completed');

  const initial = profile?.firstName?.charAt(0)?.toUpperCase() ?? '?';
  const firstName = profile?.firstName ? `, ${profile.firstName}` : '';
  const goProfile = () => router.push('/profil');

  if (isLoading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={accent} />
        </View>
      </Screen>
    );
  }

  // État avec voyage actif
  if (voyageActif) {
    const filledSegments = Math.round(progressPct / 20);
    const fmt = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    const openVoyage = () => router.push(`/voyage/${voyageActif.id}` as any);

    return (
      <Screen>
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 }}
        >
          <HomeHeader
            title={`Bonjour${firstName}`}
            avatarUrl={profile?.avatarUrl}
            initial={initial}
            onBell={() => router.push('/notifications')}
            onAvatar={goProfile}
          />

          {/* Demander à KIKO */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Demander à KIKO"
            onPress={() => router.push('/copilot' as any)}
            className="mt-5 flex-row items-center h-[56px] rounded-full bg-v-surface border border-v-border pl-4 pr-2 active:opacity-80"
          >
            <Sparkle size={18} color={accentText} weight="fill" />
            <Txt variant="bodySm" tone="muted" numberOfLines={1} className="flex-1 mx-3">
              Où voulez-vous partir ? Demandez à KIKO
            </Txt>
            <View className="w-[40px] h-[40px] rounded-full bg-v-accent items-center justify-center">
              <ArrowUp size={18} color={onAccent} weight="bold" />
            </View>
          </Pressable>

          {/* Voyage en cours */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ouvrir le voyage ${voyageActif.title}`}
            onPress={openVoyage}
            className="mt-4 rounded-[28px] overflow-hidden bg-v-surface border border-v-border active:opacity-90"
          >
            <View style={{ height: 190 }} className="bg-v-border">
              <Image
                source={{ uri: voyageActif.imageUrl || FALLBACK_IMG }}
                style={{ width: '100%', height: 190, resizeMode: 'cover' }}
              />
              <LinearGradient
                colors={[`${c.surface}00`, c.surface]}
                style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 100 }}
              />
              {daysUntil > 0 && (
                <View className="absolute top-3.5 right-3.5 bg-v-accent px-3 h-[28px] rounded-full justify-center">
                  <Txt variant="badge" tone="onaccent">
                    J-{daysUntil}
                  </Txt>
                </View>
              )}
            </View>

            <View className="px-5 pb-5 -mt-3">
              <Txt variant="h2" numberOfLines={2}>
                {voyageActif.title}
              </Txt>
              <Txt variant="bodySm" tone="muted" className="mt-1">
                {fmt(voyageActif.startDate)} – {fmt(voyageActif.endDate)} · {voyageActif.travelerCount} voyageur
                {voyageActif.travelerCount > 1 ? 's' : ''}
              </Txt>

              {/* Préparation : 5 segments */}
              <View
                className="flex-row mt-4"
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel="Préparation"
                accessibilityValue={{ min: 0, max: 100, now: progressPct }}
              >
                {[0, 1, 2, 3, 4].map((i) => (
                  <View
                    key={i}
                    className={`flex-1 h-[4px] rounded-full ${i < 4 ? 'mr-1.5' : ''} ${i < filledSegments ? 'bg-v-accent' : 'bg-v-border'}`}
                  />
                ))}
              </View>

              <View className="flex-row items-center justify-between mt-4">
                <Txt variant="bodySm" tone="muted" className="flex-1 mr-3" numberOfLines={1}>
                  Préparation · <Txt variant="label">{progressPct}%</Txt>
                </Txt>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  className="w-[44px] h-[44px] rounded-full items-center justify-center bg-v-inverse-bg"
                >
                  <ArrowRight size={18} color={c.inverseText} weight="bold" />
                </View>
              </View>
            </View>
          </Pressable>

          {/* Accès rapides */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-4 -mx-4"
            contentContainerStyle={{ paddingHorizontal: 16 }}
          >
            <QuickTile
              className="w-[96px] mr-2.5"
              icon={<AirplaneTilt size={22} color={accentText} weight="regular" />}
              title="Vols"
              subtitle="Réserver"
              onPress={() => router.push('/vols' as any)}
            />
            <QuickTile
              className="w-[96px] mr-2.5"
              icon={<Bed size={22} color={accentText} weight="regular" />}
              title="Hôtels"
              subtitle="Réserver"
              onPress={() => router.push('/hotels' as any)}
            />
            <QuickTile
              className="w-[96px] mr-2.5"
              icon={<Scan size={22} color={accentText} weight="regular" />}
              title="Scanner"
              subtitle="Passeport"
              onPress={() => router.push(`/passeport/${voyageActif.id}` as any)}
            />
            <QuickTile
              className="w-[96px] mr-2.5"
              icon={<Receipt size={22} color={accentText} weight="regular" />}
              title="Billets"
              subtitle="Réservations"
              onPress={() => router.push('/mes-reservations' as any)}
            />
            <QuickTile
              className="w-[96px]"
              icon={<Plus size={22} color={accentText} weight="regular" />}
              title="Nouveau"
              subtitle="voyage"
              onPress={() => router.push('/creer')}
            />
          </ScrollView>

          {/* Idées de KIKO */}
          <View className="mt-7 mb-3 flex-row justify-between items-center">
            <Txt variant="section" tone="muted">
              Idées de KIKO
            </Txt>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Explorer les destinations"
              className="min-h-[44px] justify-center active:opacity-70"
              onPress={() => router.push('/explorer')}
            >
              <Txt variant="label" tone="accent">
                Explorer
              </Txt>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="-mx-4"
            contentContainerStyle={{ paddingHorizontal: 16 }}
          >
            {INSPIRATIONS.map((item, index) => (
              <View
                key={item.id}
                className={`w-[160px] h-[120px] rounded-[20px] overflow-hidden bg-v-surface ${index < INSPIRATIONS.length - 1 ? 'mr-3' : ''}`}
              >
                <Image source={{ uri: item.img }} style={{ width: 160, height: 120, resizeMode: 'cover' }} />
                <LinearGradient
                  colors={['rgba(5,6,7,0)', 'rgba(5,6,7,0.7)']}
                  style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 70 }}
                />
                <Txt
                  variant="rowTitle"
                  style={{ position: 'absolute', left: 12, bottom: 10, color: '#F3EFE7' }}
                >
                  {item.title}
                </Txt>
              </View>
            ))}
          </ScrollView>
        </ScrollView>
      </Screen>
    );
  }

  // État vide (aucun voyage)
  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 }}
      >
        <HomeHeader
          title={`Bienvenue${firstName}`}
          avatarUrl={profile?.avatarUrl}
          initial={initial}
          onBell={() => router.push('/notifications')}
          onAvatar={goProfile}
        />

        <View className="flex-1 justify-center items-center py-8">
          <View
            className="w-[120px] h-[120px] rounded-full items-center justify-center mb-8"
            style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.outline }}
          >
            <Compass size={40} color={accentText} weight="regular" />
          </View>

          <Txt variant="h2" className="text-center mb-3">
            Aucun voyage pour l'instant
          </Txt>
          <Txt variant="body" tone="muted" className="text-center mb-8 px-4">
            Explorez une destination ou décrivez votre envie à KIKO pour créer votre premier carnet.
          </Txt>

          <View className="w-full">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Créer avec KIKO"
              className="h-[56px] rounded-full bg-v-accent flex-row items-center justify-center mb-3 active:opacity-80"
              onPress={() => router.push('/creer')}
            >
              <Sparkle size={18} color={onAccent} weight="fill" />
              <Txt variant="button" tone="onaccent" className="ml-2">
                Créer avec KIKO
              </Txt>
            </Pressable>
            <Button label="Explorer des destinations" variant="outline" onPress={() => router.push('/explorer')} />
          </View>

          {/* Services rapides */}
          <View className="w-full flex-row mt-6">
            <QuickTile
              className="flex-1 mr-2.5"
              icon={<AirplaneTilt size={22} color={accentText} weight="regular" />}
              title="Vols"
              subtitle="Réserver"
              onPress={() => router.push('/vols' as any)}
            />
            <QuickTile
              className="flex-1 mr-2.5"
              icon={<Bed size={22} color={accentText} weight="regular" />}
              title="Hôtels"
              subtitle="Réserver"
              onPress={() => router.push('/hotels' as any)}
            />
            <QuickTile
              className="flex-1"
              icon={<Receipt size={22} color={accentText} weight="regular" />}
              title="Billets"
              subtitle="Réservations"
              onPress={() => router.push('/mes-reservations' as any)}
            />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
