import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, Image, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PencilSimple, Sparkle, MapPin, Bed, Star } from 'phosphor-react-native';
import { useProgrammeStore } from '../../../stores/programmeStore';
import { supabase } from '../../../services/supabase';
import { Programme, ProgrammeDay } from '../../../types/programme';
import { Screen, Txt, Button, BackButton, IconButton, useTheme } from '../../../components/ui';
import { DayCard } from '../../../components/planning/DayCard';
import { KikoNote } from '../../../components/planning/KikoNote';

type Tab = 'programme' | 'budget' | 'hotels' | 'activites';

const TAB_LABELS: Record<Tab, string> = {
  programme: 'Programme',
  budget: 'Budget',
  hotels: 'Hôtels',
  activites: 'Activités',
};

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <View className="flex-1 rounded-[16px] border border-v-border bg-v-surface px-3 py-3">
      <Txt variant="meta" tone="muted">
        {label}
      </Txt>
      <Txt variant="cardTitle" tone={accent ? 'accent' : 'text'} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
    </View>
  );
}

export default function ProgrammeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c, accent } = useTheme();

  const [activeTab, setActiveTab] = useState<Tab>('programme');
  const [isLoading, setIsLoading] = useState(false);
  const [dbProgramme, setDbProgramme] = useState<Programme | null>(null);
  const [dbDays, setDbDays] = useState<ProgrammeDay[]>([]);

  const cached = useProgrammeStore(s => s.getProgramme(id ?? ''));

  // Fallback : charge depuis Supabase si non trouvé dans le store
  // L'id peut être un programme ID ou un voyage ID
  useEffect(() => {
    if (cached || !id) return;
    const fetchFromDb = async () => {
      setIsLoading(true);
      // Essai 1 : id = programme ID
      let { data: prog } = await supabase
        .from('programmes')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      // Essai 2 : id = voyage ID
      if (!prog) {
        const { data } = await supabase
          .from('programmes')
          .select('*')
          .eq('voyageId', id)
          .maybeSingle();
        prog = data;
      }

      if (prog) {
        const { data: days } = await supabase
          .from('programme_days')
          .select('*')
          .eq('programmeId', prog.id)
          .order('dayNumber', { ascending: true });
        setDbProgramme(prog as Programme);
        setDbDays((days ?? []) as ProgrammeDay[]);
      }
      setIsLoading(false);
    };
    fetchFromDb();
  }, [id, cached]);

  const programme = cached?.programme ?? dbProgramme;
  const days = cached?.days ?? dbDays;

  if (isLoading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={accent} />
          <Txt variant="bodyLg" tone="muted" className="mt-4" accessibilityLiveRegion="polite">
            Chargement du programme...
          </Txt>
        </View>
      </Screen>
    );
  }

  if (!programme) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <Txt variant="h2" className="mb-6 text-center">
            Programme introuvable
          </Txt>
          <Button label="Retour" onPress={() => router.back()} className="self-stretch" />
        </View>
      </Screen>
    );
  }

  const heroUrl = days.find((d) => !!d.photoSuggestionUrl)?.photoSuggestionUrl;
  const cities = Array.from(new Set(days.map((d) => d.city).filter(Boolean)));

  const renderTabProgramme = () => (
    <View>
      {days.map((day, index) => (
        <DayCard key={day.id} day={day} defaultExpanded={index === 0} />
      ))}
    </View>
  );

  const renderTabBudget = () => {
    const totalActivites = days.reduce(
      (sum, day) => sum + (day.activities ?? []).reduce((s, a) => s + (a.priceApprox ?? 0), 0),
      0,
    );
    const maxDaily = Math.max(...days.map((d) => d.dailyBudgetApprox ?? 0), 1);
    const totalJours = days.reduce((sum, d) => sum + (d.dailyBudgetApprox ?? 0), 0);

    return (
      <View>
        {/* Total */}
        <View className="rounded-[24px] border border-v-border bg-v-surface p-5 mb-3 items-center">
          <Txt variant="section" tone="muted" className="mb-2">
            Budget total estimé
          </Txt>
          <Txt variant="h1" tone="accent">
            {programme.totalBudgetApprox} €
          </Txt>
          <Txt variant="bodySm" tone="muted" className="mt-1">
            {days.length} jour{days.length > 1 ? 's' : ''} · {days[0]?.city ?? ''}
          </Txt>
        </View>

        {/* Barres par jour */}
        <View className="rounded-[24px] border border-v-border bg-v-surface p-5 mb-3">
          <Txt variant="section" tone="muted" className="mb-4">
            Budget par jour
          </Txt>
          {days.map((day) => {
            const pct = maxDaily > 0 ? (day.dailyBudgetApprox ?? 0) / maxDaily : 0;
            return (
              <View key={day.id} className="mb-3">
                <View className="flex-row justify-between mb-1.5">
                  <Txt variant="bodySm" tone="strong" className="flex-1 mr-2" numberOfLines={1}>
                    Jour {day.dayNumber} · {day.city}
                  </Txt>
                  <Txt variant="rowTitle">{day.dailyBudgetApprox ?? 0} €</Txt>
                </View>
                <View className="h-[10px] rounded-[5px] bg-v-outline overflow-hidden">
                  <View
                    className="h-full rounded-[5px] bg-v-accent"
                    style={{ width: `${Math.round(pct * 100)}%` }}
                  />
                </View>
              </View>
            );
          })}
          <View className="mt-2 pt-3 border-t border-v-border flex-row justify-between">
            <Txt variant="rowTitle">Total sur place</Txt>
            <Txt variant="price" style={{ fontSize: 16 }}>
              {totalJours} €
            </Txt>
          </View>
        </View>

        {/* Activités */}
        {totalActivites > 0 && (
          <View className="rounded-[24px] border border-v-border bg-v-surface p-5 mb-3">
            <Txt variant="section" tone="muted" className="mb-3">
              Activités incluses
            </Txt>
            {days.flatMap((day) =>
              (day.activities ?? [])
                .filter((a) => (a.priceApprox ?? 0) > 0)
                .map((act, i) => (
                  <View key={`${day.id}-${i}`} className="flex-row justify-between mb-2">
                    <Txt variant="bodySm" tone="strong" className="flex-1 mr-2" numberOfLines={1}>
                      {act.title}
                    </Txt>
                    <Txt variant="rowTitle">{act.priceApprox} €</Txt>
                  </View>
                )),
            )}
            <View className="mt-2 pt-3 border-t border-v-border flex-row justify-between">
              <Txt variant="rowTitle">Total activités</Txt>
              <Txt variant="rowTitle" tone="accent">
                {totalActivites} €
              </Txt>
            </View>
          </View>
        )}

        {/* Conseils budget */}
        {(programme.generalTips ?? []).length > 0 && (
          <KikoNote label="Conseils de KIKO">
            <View>
              {(programme.generalTips ?? []).map((tip, i) => (
                <View key={i} className="flex-row mb-1">
                  <Txt variant="bodySm" tone="accent" className="mr-2">
                    •
                  </Txt>
                  <Txt variant="bodySm" tone="strong" className="flex-1">
                    {tip}
                  </Txt>
                </View>
              ))}
            </View>
          </KikoNote>
        )}
      </View>
    );
  };

  const renderTabHotels = () => (
    <View>
      {days.map((day) =>
        day.accommodation ? (
          <View
            key={day.id}
            className="rounded-[24px] border border-v-border bg-v-surface overflow-hidden mb-3"
          >
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&q=80',
              }}
              accessibilityIgnoresInvertColors
              style={{ width: '100%', height: 150, resizeMode: 'cover' }}
            />
            <View className="p-4">
              <View className="flex-row justify-between items-start mb-1">
                <Txt variant="cardTitle" className="flex-1" style={{ fontSize: 17 }}>
                  {day.accommodation.name}
                </Txt>
                <View className="flex-row items-center ml-2 rounded-full bg-v-accent-tint px-2 py-1">
                  <Star size={12} color={accent} weight="fill" />
                  <Txt variant="badge" tone="accent" className="ml-1">
                    4.0
                  </Txt>
                </View>
              </View>
              <View className="flex-row items-center mb-3">
                <MapPin size={16} color={c.textMuted} weight="regular" />
                <Txt variant="meta" tone="muted" className="ml-1 flex-1">
                  {day.accommodation.address}
                </Txt>
              </View>
              {!!day.accommodation.description && (
                <Txt variant="bodySm" tone="strong" className="mb-4">
                  {day.accommodation.description}
                </Txt>
              )}
              <View className="flex-row justify-between items-center pt-3 border-t border-v-border">
                <Txt variant="rowTitle" tone="muted">
                  Nuit {day.dayNumber}
                </Txt>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Réserver ${day.accommodation.name}, nuit ${day.dayNumber}`}
                  className="h-[44px] px-5 rounded-full bg-v-accent flex-row items-center active:opacity-80"
                  onPress={() => router.push({
                    pathname: '/hotels',
                    params: {
                      checkIn: day.date || '',
                      checkOut: days[Math.min(days.indexOf(day) + 1, days.length - 1)]?.date || '',
                      city: day.city || '',
                      hotelName: day.accommodation?.name || '',
                    }
                  } as any)}
                >
                  <Bed size={16} color="#0E0F12" weight="regular" />
                  <Txt variant="buttonSm" tone="onaccent" className="ml-2">
                    Réserver
                  </Txt>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null,
      )}
    </View>
  );

  const renderTabActivites = () => (
    <View>
      {days.map((day) => (
        <View key={`act-${day.id}`} className="mb-5">
          <Txt variant="section" tone="muted" className="mb-3">
            Jour {day.dayNumber} · {day.city}
          </Txt>
          <View className="flex-row flex-wrap">
            {day.activities.map((act, i) => (
              <View
                key={i}
                className="mr-2 mb-2 min-h-[36px] justify-center rounded-full border border-v-outline px-4"
              >
                <Txt variant="chip">{act.title}</Txt>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 112 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-start">
          <BackButton />
        </View>

        {/* Hero : image issue des données, puis badge KIKO + titre (maquette 28) */}
        {!!heroUrl && (
          <Image
            source={{ uri: heroUrl }}
            accessibilityIgnoresInvertColors
            style={{ width: '100%', height: 180, borderRadius: 24, marginTop: 16, resizeMode: 'cover' }}
          />
        )}
        <View
          className="self-start flex-row items-center rounded-full border border-v-accent px-3 py-1.5 mt-4 mb-3"
          style={{ borderColor: 'rgba(94,211,192,0.4)' }}
        >
          <Sparkle size={13} color={accent} weight="fill" />
          <Txt variant="label" tone="accent" className="ml-2">
            Composé avec KIKO
          </Txt>
        </View>
        <Txt variant="h1" className="mb-4" numberOfLines={3}>
          Votre voyage
        </Txt>

        <View className="flex-row mb-4" style={{ gap: 8 }}>
          <Stat label="Durée" value={`${days.length} j`} />
          <Stat label="Étapes" value={String(cities.length)} />
          <Stat
            label="Budget estimé"
            value={programme.totalBudgetApprox != null ? `${programme.totalBudgetApprox} €` : '—'}
            accent
          />
        </View>

        {/* Onglets */}
        <View className="flex-row border-b border-v-border mb-4" accessibilityRole="tablist">
          {(['programme', 'budget', 'hotels', 'activites'] as Tab[]).map((tab) => {
            const selected = activeTab === tab;
            return (
              <Pressable
                key={tab}
                accessibilityRole="tab"
                accessibilityLabel={TAB_LABELS[tab]}
                accessibilityState={{ selected }}
                className={`flex-1 min-h-[48px] items-center justify-center border-b-2 ${selected ? 'border-v-accent' : 'border-transparent'}`}
                onPress={() => setActiveTab(tab)}
              >
                <Txt variant="chip" tone={selected ? 'accent' : 'faint'} style={selected ? undefined : { color: c.textMuted }}>
                  {TAB_LABELS[tab]}
                </Txt>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'programme' && renderTabProgramme()}
        {activeTab === 'budget' && renderTabBudget()}
        {activeTab === 'hotels' && renderTabHotels()}
        {activeTab === 'activites' && renderTabActivites()}
      </ScrollView>

      {/* Actions persistantes : modifier (crayon) + valider */}
      <View className="absolute bottom-0 left-0 right-0 bg-v-bg px-4 pt-3 pb-5 flex-row items-center">
        <IconButton
          accessibilityLabel="Modifier le programme"
          onPress={() => router.push(`/modifier-programme/${id}`)}
        >
          <PencilSimple size={20} color={c.text} weight="regular" />
        </IconButton>
        <Button
          label="Sauvegarder"
          className="flex-1 ml-3"
          onPress={() => router.push(`/voyage/${id}`)}
        />
      </View>
    </Screen>
  );
}
