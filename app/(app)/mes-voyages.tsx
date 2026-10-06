import React, { useState, useCallback, useMemo } from 'react';
import { View, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Airplane } from 'phosphor-react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useVoyageStore } from '../../stores/voyageStore';
import { Screen, Txt, Button, useTheme } from '../../components/ui';
import { VoyageCard } from '../../components/trip/VoyageCard';
import { Segmented } from '../../components/trip/Segmented';
import { Chip } from '../../components/trip/Chip';
import { plural } from '../../components/trip/format';

type TabType = 'en_cours' | 'a_venir' | 'passes';

const TABS: { key: TabType; label: string }[] = [
  { key: 'en_cours', label: 'En cours' },
  { key: 'a_venir', label: 'À venir' },
  { key: 'passes', label: 'Passés' },
];

// Filtre de l'onglet « Passés » : tout, à noter, ou une année.
type PastFilter = 'all' | 'unrated' | string;

export default function MesVoyagesScreen() {
  const router = useRouter();
  const { accent } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('en_cours');
  const [pastFilter, setPastFilter] = useState<PastFilter>('all');
  const { voyages, fetchVoyages, isLoading, deleteVoyage } = useVoyageStore();

  useFocusEffect(
    useCallback(() => {
      fetchVoyages();
    }, [])
  );

  const getFilteredVoyages = () => {
    switch (activeTab) {
      case 'en_cours':
        return voyages.filter((v) => v.status === 'active' || v.status === 'preparing');
      case 'a_venir':
        return voyages.filter((v) => v.status === 'draft'); // Ou selon la date
      case 'passes':
        return voyages.filter((v) => v.status === 'completed');
      default:
        return [];
    }
  };

  const filteredVoyages = getFilteredVoyages();

  // Vue « Passés » : récap, années disponibles, filtre, regroupement par année (récents d'abord).
  const past = useMemo(() => {
    const list = voyages
      .filter((v) => v.status === 'completed')
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    const years = Array.from(new Set(list.map((v) => String(new Date(v.startDate).getFullYear()))));
    const countries = new Set(list.flatMap((v) => v.countries ?? [])).size;
    return { list, years, countries };
  }, [voyages]);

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
      ]
    );
  };

  const emptyText =
    activeTab === 'en_cours'
      ? "Vous n'avez pas de voyage en préparation."
      : activeTab === 'a_venir'
        ? "Vous n'avez pas de voyage planifié."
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

  const showPastView = activeTab === 'passes' && filteredVoyages.length > 0;

  return (
    <Screen>
      <View className="px-4 pt-4 pb-3 flex-row items-center">
        <Txt variant="h2" accessibilityRole="header" className="mr-3">
          Voyages
        </Txt>
        <Segmented
          className="flex-1"
          items={TABS}
          value={activeTab}
          onChange={(k) => {
            setActiveTab(k);
            setPastFilter('all');
          }}
        />
      </View>

      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={accent} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 32 }}
        >
          {showPastView ? (
            <>
              <Txt variant="body" tone="muted" className="mb-3 px-1">
                {plural(past.list.length, 'voyage', 'voyages')}
                {past.countries > 0 ? ` · ${plural(past.countries, 'pays', 'pays')}` : ''}
              </Txt>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mb-4 -mx-4"
                contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
              >
                <Chip label="Tous" selected={pastFilter === 'all'} onPress={() => setPastFilter('all')} />
                {past.years.map((y) => (
                  <Chip key={y} label={y} selected={pastFilter === y} onPress={() => setPastFilter(y)} />
                ))}
                <Chip label="À noter" selected={pastFilter === 'unrated'} onPress={() => setPastFilter('unrated')} />
              </ScrollView>
              {pastShown.length === 0 ? (
                <Txt variant="body" tone="muted" className="text-center py-10">
                  Aucun voyage pour ce filtre.
                </Txt>
              ) : (
                pastShown.map((g) => (
                  <View key={g.year} className="mb-3">
                    <Txt variant="section" tone="faint" className="mb-3 px-1">
                      {g.year}
                    </Txt>
                    {g.items.map((voyage) => (
                      <VoyageCard
                        key={voyage.id}
                        voyage={voyage}
                        onPress={() => router.push(`/voyage/${voyage.id}` as any)}
                        onReview={() => router.push(`/posttrip/${voyage.id}` as any)}
                        onDelete={() => confirmDelete(voyage.id, voyage.title)}
                      />
                    ))}
                  </View>
                ))
              )}
            </>
          ) : filteredVoyages.length > 0 ? (
            filteredVoyages.map((voyage) => (
              <VoyageCard
                key={voyage.id}
                voyage={voyage}
                onPress={() => router.push(`/voyage/${voyage.id}` as any)}
                onDelete={() => confirmDelete(voyage.id, voyage.title)}
              />
            ))
          ) : (
            renderEmpty()
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
