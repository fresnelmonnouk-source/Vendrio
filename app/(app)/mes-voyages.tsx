import { useRouter, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Airplane, CaretRight, Star } from 'phosphor-react-native';
import React, { useState, useCallback, useMemo } from 'react';
import { View, ScrollView, ActivityIndicator, Alert, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterPill } from '../../components/trip/FilterPill';
import { Segmented } from '../../components/trip/Segmented';
import { TripOverview } from '../../components/trip/TripOverview';
import { VoyageCard } from '../../components/trip/VoyageCard';
import { onPhoto, plural } from '../../components/trip/format';
import { Txt, Button, useTheme } from '../../components/ui';
import { useVoyageStore } from '../../stores/voyageStore';

type TabType = 'a_venir' | 'passes';

const TABS: { key: TabType; label: string }[] = [
  { key: 'a_venir', label: 'À venir' },
  { key: 'passes', label: 'Passés' },
];

// Filtre de l'onglet « Passés » : tout, à noter, ou une année.
type PastFilter = 'all' | 'unrated' | string;

export default function MesVoyagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { accent, accentText } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('a_venir');
  const [pastFilter, setPastFilter] = useState<PastFilter>('all');
  const { voyages, fetchVoyages, isLoading, deleteVoyage } = useVoyageStore();

  useFocusEffect(
    useCallback(() => {
      fetchVoyages();
    }, []),
  );

  // À venir = en cours + en préparation + brouillons, du plus proche au plus lointain.
  const upcoming = useMemo(
    () =>
      voyages
        .filter((v) => v.status === 'active' || v.status === 'preparing' || v.status === 'draft')
        .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()),
    [voyages],
  );
  const next = upcoming[0];
  const others = upcoming.slice(1);

  // Vue « Passés » : récap, années disponibles, filtre, regroupement par année (récents d'abord).
  const past = useMemo(() => {
    const list = voyages
      .filter((v) => v.status === 'completed')
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    const years = Array.from(new Set(list.map((v) => String(new Date(v.startDate).getFullYear()))));
    const countries = new Set(list.flatMap((v) => v.countries ?? [])).size;
    return { list, years, countries };
  }, [voyages]);

  const toReview = past.list.find((v) => v.nps == null);

  const pastShown = useMemo(() => {
    const base =
      pastFilter === 'all'
        ? past.list
        : pastFilter === 'unrated'
          ? past.list.filter((v) => v.nps == null)
          : past.list.filter((v) => String(new Date(v.startDate).getFullYear()) === pastFilter);
    const groups: { year: string; items: typeof base }[] = [];
    base.forEach((v) => {
      const year = String(new Date(v.startDate).getFullYear());
      const g = groups.find((x) => x.year === year);
      if (g) g.items.push(v);
      else groups.push({ year, items: [v] });
    });
    return groups;
  }, [past, pastFilter]);

  const confirmDelete = (id: string, title: string) => {
    Alert.alert(
      'Supprimer ce voyage',
      `Voulez-vous vraiment supprimer "${title}" ? Cette action est irréversible.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => deleteVoyage(id) },
      ],
    );
  };

  const onTab = (k: TabType) => {
    setActiveTab(k);
    setPastFilter('all');
  };

  // Titre « Voyages » + segment (posés sur la photo quand le héro est affiché).
  const titleRow = (
    <View className="flex-row items-center" style={{ gap: 12 }}>
      <Txt
        variant="h2Heavy"
        accessibilityRole="header"
        style={{
          fontSize: 24,
          lineHeight: 28,
          letterSpacing: -0.72,
          color: onPhoto.text,
          textShadowColor: 'rgba(0,0,0,0.4)',
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 8,
        }}
      >
        Voyages
      </Txt>
      <Segmented className="flex-1" items={TABS} value={activeTab} onChange={onTab} />
    </View>
  );

  const emptyText =
    activeTab === 'a_venir'
      ? "Vous n'avez pas de voyage à venir."
      : "Vous n'avez pas encore terminé de voyage.";

  const renderEmpty = () => (
    <View className="items-center py-16 px-4">
      <View className="w-[88px] h-[88px] rounded-full bg-v-accent-tint items-center justify-center mb-6">
        <Airplane size={40} color={accent} weight="regular" />
      </View>
      <Txt variant="cardTitle" className="mb-2 text-center">
        Aucun voyage
      </Txt>
      <Txt variant="body" tone="muted" className="text-center mb-8">
        {emptyText}
      </Txt>
      <Button label="Créer un voyage" className="px-8" onPress={() => router.push('/creer')} />
    </View>
  );

  const reviewCard = toReview ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${toReview.destination}, voyage terminé, donnez votre avis`}
      onPress={() => router.push(`/posttrip/${toReview.id}` as Href)}
      className="mx-4 mt-[6px] min-h-[44px] flex-row items-center rounded-[20px] border border-v-border bg-v-surface px-4 py-[14px] active:opacity-80"
      style={{ gap: 12 }}
    >
      <Star size={18} color={accentText} weight="fill" />
      <View className="flex-1">
        <Txt variant="rowTitle">
          {`${toReview.destination} · ${new Date(toReview.endDate).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`}
        </Txt>
        <Txt variant="meta" tone="muted">
          Voyage terminé · donnez votre avis
        </Txt>
      </View>
      <CaretRight size={16} weight="regular" color={accentText} />
    </Pressable>
  ) : null;

  const showHero = activeTab === 'a_venir' && !!next && !isLoading;

  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style={showHero ? 'light' : undefined} />
      {isLoading && voyages.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={accent} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
        >
          {showHero ? (
            <>
              <TripOverview key={next.id} voyageId={next.id} header={titleRow} />
              {others.length > 0 ? (
                <View className="px-4 mt-5">
                  {others.map((voyage) => (
                    <VoyageCard
                      key={voyage.id}
                      voyage={voyage}
                      onPress={() => router.push(`/voyage/${voyage.id}` as Href)}
                      onDelete={() => confirmDelete(voyage.id, voyage.title)}
                    />
                  ))}
                </View>
              ) : null}
              {reviewCard}
            </>
          ) : (
            <View style={{ paddingTop: insets.top + 10 }}>
              <View className="px-4 pb-3">
                {/* Titre sans photo : couleur du thème */}
                <View className="flex-row items-center" style={{ gap: 12 }}>
                  <Txt
                    variant="h2Heavy"
                    accessibilityRole="header"
                    style={{ fontSize: 24, lineHeight: 28, letterSpacing: -0.72 }}
                  >
                    Voyages
                  </Txt>
                  <Segmented className="flex-1" items={TABS} value={activeTab} onChange={onTab} />
                </View>
              </View>
              {activeTab === 'passes' && past.list.length > 0 ? (
                <View className="px-4">
                  <Txt variant="body" tone="muted" className="mb-3 px-1">
                    {plural(past.list.length, 'voyage', 'voyages')}
                    {past.countries > 0 ? ` · ${plural(past.countries, 'pays', 'pays')}` : ''}
                  </Txt>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="mb-4 -mx-4"
                    contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: 'center' }}
                  >
                    <FilterPill
                      label="Tous"
                      accessibilityLabel="Tous les voyages"
                      selected={pastFilter === 'all'}
                      onPress={() => setPastFilter('all')}
                    />
                    {past.years.map((y) => (
                      <FilterPill
                        key={y}
                        label={y}
                        accessibilityLabel={`Voyages de ${y}`}
                        selected={pastFilter === y}
                        onPress={() => setPastFilter(y)}
                      />
                    ))}
                    <FilterPill
                      label="À noter"
                      accessibilityLabel="Voyages à noter"
                      selected={pastFilter === 'unrated'}
                      onPress={() => setPastFilter('unrated')}
                    />
                  </ScrollView>
                  {pastShown.length === 0 ? (
                    <Txt variant="body" tone="muted" className="text-center py-10">
                      Aucun voyage pour ce filtre.
                    </Txt>
                  ) : (
                    pastShown.map((g) => (
                      <View key={g.year} className="mb-3">
                        <Txt variant="section" tone="muted" className="mb-3 px-1">
                          {g.year}
                        </Txt>
                        {g.items.map((voyage) => (
                          <VoyageCard
                            key={voyage.id}
                            voyage={voyage}
                            onPress={() => router.push(`/voyage/${voyage.id}` as Href)}
                            onReview={() => router.push(`/posttrip/${voyage.id}` as Href)}
                            onDelete={() => confirmDelete(voyage.id, voyage.title)}
                          />
                        ))}
                      </View>
                    ))
                  )}
                </View>
              ) : (
                renderEmpty()
              )}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}
