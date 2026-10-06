import React, { useState, useEffect } from 'react';
import { View, ScrollView, Image, ActivityIndicator, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PencilSimple, Sparkle, ArrowLeft } from 'phosphor-react-native';
import { useProgrammeStore } from '../../../stores/programmeStore';
import { supabase } from '../../../services/supabase';
import { Programme, ProgrammeDay } from '../../../types/programme';
import { Screen, Txt, Button, useTheme } from '../../../components/ui';
import { DayCard } from '../../../components/planning/DayCard';
import { PrimaryCta } from '../../../components/planning/PrimaryCta';

function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <View className="flex-1 rounded-[16px] bg-v-surface p-3">
      <Txt variant="meta" tone="muted">
        {label}
      </Txt>
      <Txt
        variant="rowTitle"
        tone={accent ? 'accent' : 'text'}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontSize: 18, lineHeight: 24 }}
      >
        {value}
      </Txt>
    </View>
  );
}

interface VoyageInfo {
  destination?: string | null;
  travelerCount?: number | null;
}

export default function ProgrammeScreen() {
  const { id, genSec, dest } = useLocalSearchParams<{ id: string; genSec?: string; dest?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c, accent, theme } = useTheme();

  const [isLoading, setIsLoading] = useState(false);
  const [dbProgramme, setDbProgramme] = useState<Programme | null>(null);
  const [dbDays, setDbDays] = useState<ProgrammeDay[]>([]);
  const [voyage, setVoyage] = useState<VoyageInfo | null>(null);
  const [editDay, setEditDay] = useState(1);

  const cached = useProgrammeStore((s) => s.getProgramme(id ?? ''));

  // Fallback : charge depuis Supabase si non trouvé dans le store
  // L'id peut être un programme ID ou un voyage ID
  useEffect(() => {
    if (cached || !id) return;
    const fetchFromDb = async () => {
      setIsLoading(true);
      // Essai 1 : id = programme ID
      let { data: prog } = await supabase.from('programmes').select('*').eq('id', id).maybeSingle();

      // Essai 2 : id = voyage ID
      if (!prog) {
        const { data } = await supabase.from('programmes').select('*').eq('voyageId', id).maybeSingle();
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
  const voyageId = programme?.voyageId;

  // Infos du voyage (destination, voyageurs) : lecture seule, silencieuse en cas d'échec
  useEffect(() => {
    if (!voyageId) return;
    let alive = true;
    (async () => {
      try {
        const { data } = await supabase
          .from('voyages')
          .select('destination, travelerCount')
          .eq('id', voyageId)
          .maybeSingle();
        if (alive && data) setVoyage(data as VoyageInfo);
      } catch {
        /* pas de voyage en base (programme en mémoire) */
      }
    })();
    return () => {
      alive = false;
    };
  }, [voyageId]);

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
  const title = (dest && decodeURIComponent(dest)) || voyage?.destination || 'Votre carnet';
  const travelers = voyage?.travelerCount ?? null;
  const perPerson =
    programme.totalBudgetApprox && travelers
      ? `${Math.round(programme.totalBudgetApprox / travelers).toLocaleString('fr-FR')} €`
      : '—';
  const seconds = genSec ? Number(genSec) : NaN;
  const badge = Number.isFinite(seconds) && seconds > 0 ? `Composé avec KIKO en ${seconds} s` : 'Composé avec KIKO';

  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero plein cadre 300 px, dégradé vers le fond, titre en surimpression */}
        <View style={{ height: 300 }} className="bg-v-surface">
          {heroUrl ? (
            <Image
              source={{ uri: heroUrl }}
              accessibilityIgnoresInvertColors
              style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
            />
          ) : null}
          <LinearGradient
            pointerEvents="none"
            colors={[withAlpha(c.bg, 0.4), withAlpha(c.bg, 0), c.bg]}
            locations={[0, 0.35, 1]}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
          <View style={{ position: 'absolute', left: 22, right: 22, bottom: 10 }}>
            <View
              className="self-start flex-row items-center rounded-full border px-[10px] py-[5px]"
              style={{ borderColor: 'rgba(94,211,192,0.4)' }}
            >
              <Sparkle size={12} color={accent} weight="fill" />
              <Txt variant="label" tone="accent" className="ml-[6px]" style={{ fontSize: 12, lineHeight: 16, fontFamily: 'Manrope_700Bold' }}>
                {badge}
              </Txt>
            </View>
            <Txt variant="h1Hero" className="mt-[10px]" numberOfLines={2} accessibilityRole="header">
              {title}
            </Txt>
          </View>
        </View>

        {/* Statistiques : durée, voyageurs, budget par personne */}
        <View className="flex-row mx-4 mt-[10px]" style={{ gap: 8 }}>
          <Stat label="Durée" value={`${days.length} j`} />
          <Stat label="Voyageurs" value={travelers ? String(travelers) : '—'} />
          <Stat label="Par pers." value={perPerson} accent />
        </View>

        <View className="mx-4">
          {days.map((day, index) => (
            <DayCard
              key={day.id}
              day={day}
              defaultExpanded={index === 0}
              faded={index >= 2}
              onOpen={setEditDay}
            />
          ))}
        </View>
      </ScrollView>

      {router.canGoBack() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retour"
          hitSlop={2}
          onPress={() => router.back()}
          className="absolute items-center justify-center rounded-full active:opacity-70"
          style={{ top: insets.top + 12, left: 18, width: 40, height: 40, backgroundColor: withAlpha(c.bg, 0.6) }}
        >
          <ArrowLeft size={18} color={c.text} weight="regular" />
        </Pressable>
      ) : null}

      {/* Actions : modifier (crayon 56) + valider */}
      <View className="absolute left-4 right-4 flex-row items-center" style={{ bottom: 30, gap: 10 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Modifier le carnet"
          onPress={() => router.push(`/modifier-programme/${programme.id}?day=${editDay}` as Href)}
          className="w-[56px] h-[56px] rounded-full border border-v-outline bg-v-bg items-center justify-center active:opacity-70"
        >
          <PencilSimple size={18} color={c.text} weight="regular" />
        </Pressable>
        <PrimaryCta
          label="Valider le carnet"
          height={56}
          className="flex-1"
          onPress={() => router.push(`/valider-programme/${programme.id}` as Href)}
        />
      </View>
    </View>
  );
}
