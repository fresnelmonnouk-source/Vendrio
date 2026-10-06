import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft } from 'phosphor-react-native';
import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Image,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SectionLabel } from '../../../components/trip/SectionLabel';
import { StarRating } from '../../../components/trip/StarRating';
import { TextArea } from '../../../components/trip/TextArea';
import { diffDays, plural } from '../../../components/trip/format';
import { Txt, Button, useTheme } from '../../../components/ui';
import { supabase } from '../../../services/supabase';
import { NpsScore, ReviewDraft } from '../../../types/review';
import { Voyage } from '../../../types/voyage';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=800&auto=format&fit=crop';

type RatingKey = 'programme' | 'hebergement' | 'transport' | 'securite' | 'rapport_qualite';

// Aspects notés (colonnes existantes de travel_reviews) présentés comme des « partenaires ».
const PARTNERS: { key: RatingKey; label: string; subtitle: string }[] = [
  { key: 'programme', label: 'Programme IA Vendrio', subtitle: 'Itinéraire' },
  { key: 'hebergement', label: 'Hébergements', subtitle: 'Hôtels et logements' },
  { key: 'transport', label: 'Transports sur place', subtitle: 'Déplacements' },
  { key: 'securite', label: 'Sécurité', subtitle: 'Sérénité sur place' },
  { key: 'rapport_qualite', label: 'Rapport qualité / prix', subtitle: 'Budget' },
];

const INITIAL_DRAFT = (voyageId: string): ReviewDraft => ({
  voyageId,
  destination: '',
  countries: [],
  travelMonth: null,
  travelYear: null,
  durationDays: null,
  travelerCount: null,
  voyageType: null,
  npsScore: null,
  ratings: {},
  budgetEstime: null,
  budgetReel: null,
  budgetCurrency: 'EUR',
  topPlaces: [''],
  flops: [''],
  hiddenGems: [''],
  practicalTips: '',
  bestSeason: null,
  wouldReturn: null,
  testimonial: '',
});

// « Après voyage » (maquette « Post-voyage et avis ») : page unique — héro, 3 stats,
// notes par partenaire, CTA « Publier mes avis ».
export default function PosttripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c } = useTheme();

  const [voyage, setVoyage] = useState<Voyage | null>(null);
  const [draft, setDraft] = useState<ReviewDraft>(INITIAL_DRAFT(id ?? ''));
  const [activeKey, setActiveKey] = useState<RatingKey>('programme');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase
      .from('voyages')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        const v = data as Voyage;
        setVoyage(v);
        const start = new Date(v.startDate);
        setDraft((d) => ({
          ...d,
          destination: v.destination,
          countries: v.countries ?? [],
          travelMonth: start.getMonth() + 1,
          travelYear: start.getFullYear(),
          durationDays: Math.ceil((new Date(v.endDate).getTime() - start.getTime()) / 86400000) + 1,
          travelerCount: v.travelerCount,
          voyageType: v.voyageType,
          budgetEstime: null,
        }));
      });
  }, [id]);

  const rated = PARTNERS.filter((p) => draft.ratings[p.key]);
  const average = rated.length
    ? rated.reduce((sum, p) => sum + (draft.ratings[p.key] ?? 0), 0) / rated.length
    : 0;
  // Le score global (1–10) se déduit de la moyenne des étoiles (1–5).
  const npsScore = rated.length
    ? (Math.min(10, Math.max(1, Math.round(average * 2))) as NpsScore)
    : null;

  const setRating = (key: RatingKey, value: number) =>
    setDraft((d) => ({ ...d, ratings: { ...d.ratings, [key]: value as 1 | 2 | 3 | 4 | 5 } }));

  // ── Sauvegarde DB ──
  const handleSubmit = async () => {
    setIsSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { error } = await supabase.from('travel_reviews').insert({
        voyageId: draft.voyageId || null,
        userId: user.id,
        destination: draft.destination,
        countries: draft.countries,
        travelMonth: draft.travelMonth,
        travelYear: draft.travelYear,
        durationDays: draft.durationDays,
        travelerCount: draft.travelerCount,
        voyageType: draft.voyageType,
        npsScore,
        ratingProgramme: draft.ratings.programme ?? null,
        ratingHebergement: draft.ratings.hebergement ?? null,
        ratingTransport: draft.ratings.transport ?? null,
        ratingSecurite: draft.ratings.securite ?? null,
        ratingRapportQualite: draft.ratings.rapport_qualite ?? null,
        budgetEstime: draft.budgetEstime,
        budgetReel: draft.budgetReel,
        budgetCurrency: draft.budgetCurrency,
        topPlaces: draft.topPlaces.filter(Boolean),
        flops: draft.flops.filter(Boolean),
        hiddenGems: draft.hiddenGems.filter(Boolean),
        practicalTips: draft.practicalTips || null,
        bestSeason: draft.bestSeason,
        wouldReturn: draft.wouldReturn,
        testimonial: draft.testimonial || null,
        testimonialAi: null,
        isAiReformulated: false,
        isPublished: true,
        publishedAt: new Date().toISOString(),
      });

      if (error) throw error;

      // Mettre à jour le nps sur le voyage
      if (draft.voyageId) {
        await supabase
          .from('voyages')
          .update({ nps: npsScore, status: 'completed' })
          .eq('id', draft.voyageId);
      }
      router.replace('/accueil');
    } catch (err: any) {
      Alert.alert('Erreur', err.message || 'Impossible de sauvegarder votre avis.');
    } finally {
      setIsSaving(false);
    }
  };

  const days = voyage ? diffDays(voyage.startDate, voyage.endDate) + 1 : 0;
  const stats = [
    { value: voyage ? String(days) : '–', label: days > 1 ? 'jours de voyage' : 'jour de voyage' },
    {
      value: voyage ? String(voyage.travelerCount) : '–',
      label: voyage && voyage.travelerCount > 1 ? 'voyageurs' : 'voyageur',
    },
    { value: `${rated.length}/${PARTNERS.length}`, label: 'notés' },
  ];

  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          {/* ── Héro 220 ── */}
          <View style={{ height: 220 }}>
            <Image
              source={{ uri: voyage?.imageUrl || FALLBACK_IMAGE }}
              style={{ width: '100%', height: 220, resizeMode: 'cover' }}
              accessibilityIgnoresInvertColors
            />
            <LinearGradient
              colors={[`${c.bg}66`, `${c.bg}00`, c.bg]}
              locations={[0, 0.35, 1]}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retour"
              hitSlop={2}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/mes-voyages'))}
              className="absolute left-[18px] w-[40px] h-[40px] rounded-full items-center justify-center active:opacity-70"
              style={{ top: insets.top + 12, backgroundColor: `${c.bg}99` }}
            >
              <ArrowLeft size={18} color={c.text} weight="regular" />
            </Pressable>
            <View className="absolute left-[22px] right-[22px] bottom-2">
              <Txt variant="section" tone="accent" style={{ fontSize: 12 }}>
                Bon retour
              </Txt>
              <Txt
                variant="h1"
                accessibilityRole="header"
                numberOfLines={2}
                style={{ fontSize: 28, lineHeight: 32, letterSpacing: -0.84 }}
              >
                {voyage ? `${voyage.destination}, ${plural(days, 'jour', 'jours')}` : ' '}
              </Txt>
            </View>
          </View>

          {/* ── 3 stats ── */}
          <View className="flex-row mx-4 mt-[10px]" style={{ gap: 8 }}>
            {stats.map((s) => (
              <View
                key={s.label}
                accessible
                accessibilityLabel={`${s.value} ${s.label}`}
                className="flex-1 rounded-[16px] bg-v-surface p-3"
              >
                <Txt variant="price">{s.value}</Txt>
                <Txt variant="meta" tone="muted">
                  {s.label}
                </Txt>
              </View>
            ))}
          </View>

          {/* ── Notes par partenaire ── */}
          <SectionLabel className="px-[22px] pt-5 pb-[10px]">Notez vos partenaires</SectionLabel>
          <View className="px-4" style={{ gap: 8 }}>
            {PARTNERS.map((p) => {
              const active = activeKey === p.key;
              return (
                <StarRating
                  key={p.key}
                  label={p.label}
                  subtitle={p.subtitle}
                  value={draft.ratings[p.key] ?? 0}
                  onChange={(v) => {
                    setRating(p.key, v);
                    setActiveKey(p.key);
                  }}
                  active={active}
                  onPressRow={() => setActiveKey(p.key)}
                >
                  {active ? (
                    <TextArea
                      compact
                      accessibilityLabel="Votre avis"
                      placeholder="Votre avis aide les prochains voyageurs…"
                      value={draft.testimonial}
                      onChangeText={(t) => setDraft((d) => ({ ...d, testimonial: t }))}
                    />
                  ) : null}
                </StarRating>
              );
            })}
          </View>
        </ScrollView>

        <View className="px-4 pb-[30px]">
          <Button
            label="Publier mes avis"
            loading={isSaving}
            disabled={!npsScore}
            onPress={handleSubmit}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
