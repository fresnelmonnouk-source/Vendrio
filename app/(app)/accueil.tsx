import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import {
  AirplaneTilt,
  ArrowUp,
  CaretRight,
  Compass,
  Plus,
  Scan,
  Sparkle,
  Wallet,
} from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Image, ActivityIndicator } from 'react-native';

import { withAlpha } from '../../components/explorer/alpha';
import { HomeHeader } from '../../components/home/HomeHeader';
import { QuickTile } from '../../components/home/QuickTile';
import { OfflineScreen } from '../../components/offline/OfflineScreen';
import { useConnectivity } from '../../components/offline/useConnectivity';
import { fmtRange } from '../../components/trip/format';
import { Screen, Txt, useTheme } from '../../components/ui';
import { colors, fontFamily } from '../../constants/theme';
import { explorerService, type ExplorerDestination } from '../../services/explorerService';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { useVoyageStore } from '../../stores/voyageStore';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=800&auto=format&fit=crop';

// « Bonsoir » à partir de 18 h (et la nuit), « Bonjour » sinon.
const greetingWord = () => {
  const h = new Date().getHours();
  return h >= 18 || h < 5 ? 'Bonsoir' : 'Bonjour';
};

// Durée affichée sur la carte d'idée : seulement si elle est courte (« 9 j »), sinon le nom seul.
const ideaLabel = (d: ExplorerDestination) =>
  d.duration && d.duration.length <= 10 ? `${d.name} · ${d.duration}` : d.name;

export default function AccueilScreen() {
  const router = useRouter();
  const { c, accent, accentText, onAccent } = useTheme();
  const { voyageActif, fetchVoyages, fetchVoyageActif, isLoading } = useVoyageStore();
  const { profile } = useAuthStore();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const { online, lastSync, checking, recheck } = useConnectivity();
  const [ideas, setIdeas] = useState<ExplorerDestination[]>([]);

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
      return total > 0
        ? Math.min(100, Math.max(0, Math.round(((today - created) / total) * 100)))
        : 0;
    }
    return 0;
  };
  const progressPct = calcProgress();
  const daysUntil = voyageActif
    ? Math.ceil((new Date(voyageActif.startDate).getTime() - today) / 86400000)
    : 0;

  const load = () => {
    fetchVoyages();
    fetchVoyageActif();
    explorerService
      .getTrendingDestinations()
      .then(({ data }) => setIdeas((data ?? []).slice(0, 4)));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initial =
    `${profile?.firstName?.charAt(0) ?? ''}${profile?.lastName?.charAt(0) ?? ''}`.toUpperCase() ||
    '?';
  const firstName = profile?.firstName ? `, ${profile.firstName}` : '';
  const goProfile = () => router.push('/profil');
  const goDocuments = () => router.push('/mes-reservations' as Href);

  if (!online) {
    return (
      <OfflineScreen
        lastSync={lastSync}
        checking={checking}
        onOpenDocuments={goDocuments}
        onRetry={async () => {
          if (await recheck()) load();
        }}
      />
    );
  }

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
    const openVoyage = () => router.push(`/voyage/${voyageActif.id}` as Href);
    const travelers = `${voyageActif.travelerCount} voyageur${voyageActif.travelerCount > 1 ? 's' : ''}`;

    return (
      <Screen>
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="flex-1"
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 24 }}
        >
          <View style={{ paddingHorizontal: 22 }}>
            <HomeHeader
              title={`${greetingWord()}${firstName}`}
              avatarUrl={profile?.avatarUrl}
              initial={initial}
              hasUnread={unreadCount > 0}
              onBell={() => router.push('/notifications')}
              onAvatar={goProfile}
            />
          </View>

          {/* Demander à KIKO */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Demander à KIKO"
            onPress={() => router.push('/copilot' as Href)}
            className="flex-row items-center rounded-full bg-v-surface border active:opacity-80"
            style={{
              marginTop: 16,
              marginHorizontal: 16,
              minHeight: 56,
              paddingLeft: 18,
              paddingRight: 8,
              borderColor: c.accentBorderSoft,
            }}
          >
            <Sparkle size={17} color={accentText} weight="fill" />
            <Txt
              variant="bodySm"
              tone="muted"
              className="flex-1 mx-3"
              style={{ paddingVertical: 8 }}
            >
              Où voulez-vous partir ? Demandez à KIKO
            </Txt>
            <View className="w-[40px] h-[40px] rounded-full bg-v-accent items-center justify-center">
              <ArrowUp size={18} color={onAccent} weight="regular" />
            </View>
          </Pressable>

          {/* Voyage en cours */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ouvrir le voyage ${voyageActif.title}`}
            onPress={openVoyage}
            className="rounded-[28px] overflow-hidden bg-v-surface border border-v-border active:opacity-90"
            style={{ marginTop: 14, marginHorizontal: 16 }}
          >
            <View style={{ height: 150 }} className="bg-v-border">
              <Image
                source={{ uri: voyageActif.imageUrl || FALLBACK_IMG }}
                style={{ width: '100%', height: 150, resizeMode: 'cover', opacity: 0.9 }}
              />
              <LinearGradient
                colors={[withAlpha(c.surface, 0), c.surface]}
                locations={[0.4, 1]}
                style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
              />
              {daysUntil > 0 && (
                <View
                  className="absolute rounded-full bg-v-accent"
                  style={{ top: 14, right: 14, paddingHorizontal: 11, paddingVertical: 6 }}
                >
                  <Txt
                    style={{ fontSize: 12, lineHeight: 16, fontFamily: fontFamily.bold }}
                    tone="onaccent"
                  >
                    J-{daysUntil}
                  </Txt>
                </View>
              )}
            </View>

            <View style={{ paddingHorizontal: 20, paddingBottom: 20, gap: 14 }}>
              <View>
                <Txt variant="h2" numberOfLines={2}>
                  {voyageActif.title}
                </Txt>
                <Txt variant="bodySm" tone="muted" className="mt-1">
                  {fmtRange(voyageActif.startDate, voyageActif.endDate)} · {travelers}
                </Txt>
              </View>

              {/* Préparation : 5 segments */}
              <View
                className="flex-row"
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel="Préparation"
                accessibilityValue={{ min: 0, max: 100, now: progressPct }}
              >
                {[0, 1, 2, 3, 4].map((i) => (
                  <View
                    key={i}
                    className={`flex-1 h-[4px] rounded-full ${i < 4 ? 'mr-1.5' : ''} ${i < filledSegments ? 'bg-v-accent' : 'bg-v-outline'}`}
                  />
                ))}
              </View>

              <View className="flex-row items-center justify-between">
                <Txt
                  style={{ fontSize: 13, lineHeight: 18 }}
                  tone="muted"
                  className="flex-1 mr-3"
                  numberOfLines={1}
                >
                  Préparation · <Txt style={{ fontSize: 13, lineHeight: 18 }}>{progressPct}%</Txt>
                </Txt>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  className="w-[36px] h-[36px] rounded-full items-center justify-center bg-v-inverse"
                >
                  <CaretRight size={16} color={c.inverseText} weight="regular" />
                </View>
              </View>
            </View>
          </Pressable>

          {/* Accès rapides : grille 4 colonnes */}
          <View className="flex-row" style={{ marginTop: 12, marginHorizontal: 16, gap: 8 }}>
            <QuickTile
              className="flex-1"
              icon={<AirplaneTilt size={20} color={accentText} weight="regular" />}
              title="Vols"
              subtitle="Réserver"
              onPress={() => router.push('/vols' as Href)}
            />
            <QuickTile
              className="flex-1"
              icon={<Scan size={20} color={accentText} weight="regular" />}
              title="Scanner"
              subtitle="Documents"
              onPress={() => router.push(`/passeport/${voyageActif.id}` as Href)}
            />
            <QuickTile
              className="flex-1"
              icon={<Wallet size={20} color={accentText} weight="regular" />}
              title="Wallet"
              subtitle="Billets"
              onPress={goDocuments}
            />
            <QuickTile
              className="flex-1"
              icon={<Plus size={20} color={accentText} weight="regular" />}
              title="Nouveau"
              subtitle="voyage"
              onPress={() => router.push('/creer')}
            />
          </View>

          {/* Idées de KIKO */}
          <View
            className="flex-row justify-between items-baseline"
            style={{ paddingHorizontal: 22, paddingTop: 20, paddingBottom: 10 }}
          >
            <Txt variant="section" tone="muted">
              Idées de KIKO
            </Txt>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Explorer les destinations"
              hitSlop={12}
              className="active:opacity-70"
              onPress={() => router.push('/explorer')}
            >
              <Txt variant="chip" tone="accent">
                Explorer
              </Txt>
            </Pressable>
          </View>
          {ideas.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            >
              {ideas.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Découvrir ${item.name}`}
                  onPress={() => router.push(`/destination/${item.id}` as Href)}
                  className="rounded-[20px] overflow-hidden bg-v-surface active:opacity-85"
                  style={{ width: 200, height: 110 }}
                >
                  {item.imageUrl ? (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={{ width: 200, height: 110, resizeMode: 'cover' }}
                    />
                  ) : null}
                  <LinearGradient
                    pointerEvents="none"
                    colors={[withAlpha(colors.dark.bg, 0), withAlpha(colors.dark.bg, 0.55)]}
                    style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 60 }}
                  />
                  <Txt
                    numberOfLines={1}
                    style={{
                      position: 'absolute',
                      left: 12,
                      right: 12,
                      bottom: 10,
                      fontSize: 15,
                      lineHeight: 20,
                      fontFamily: fontFamily.bold,
                      color: colors.dark.text,
                    }}
                  >
                    {ideaLabel(item)}
                  </Txt>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </ScrollView>
      </Screen>
    );
  }

  // État « premier lancement » (aucun voyage)
  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 24,
        }}
      >
        <HomeHeader title={`Bienvenue${firstName}`} heavy />

        <View className="flex-1 justify-center items-center py-8" style={{ gap: 14 }}>
          <View
            className="w-[120px] h-[120px] rounded-full items-center justify-center"
            style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.outline }}
          >
            <Compass size={44} color={accentText} weight="regular" />
          </View>

          <Txt
            variant="greeting"
            className="text-center"
            style={{ fontFamily: fontFamily.extrabold }}
            accessibilityRole="header"
          >
            Aucun voyage pour l'instant
          </Txt>
          <Txt
            variant="body"
            tone="muted"
            className="text-center"
            style={{ maxWidth: 280, lineHeight: 22 }}
          >
            Explorez une destination ou décrivez votre envie à KIKO pour créer votre premier carnet.
          </Txt>

          <View className="w-full" style={{ gap: 10, marginTop: 14 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Créer avec KIKO"
              className="h-[56px] rounded-full bg-v-accent flex-row items-center justify-center active:opacity-80"
              onPress={() => router.push('/creer')}
            >
              <Sparkle size={18} color={onAccent} weight="fill" style={{ marginRight: 6 }} />
              <Txt variant="button" tone="onaccent">
                Créer avec KIKO
              </Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Explorer des destinations"
              className="h-[56px] rounded-full items-center justify-center border active:opacity-80"
              style={{ borderColor: c.outline }}
              onPress={() => router.push('/explorer')}
            >
              <Txt style={{ fontSize: 16, lineHeight: 20, fontFamily: fontFamily.bold }}>
                Explorer des destinations
              </Txt>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
