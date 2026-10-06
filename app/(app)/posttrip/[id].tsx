import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, Alert, Platform, KeyboardAvoidingView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PlusCircle, X, Check } from 'phosphor-react-native';
import { supabase } from '../../../services/supabase';
import { useAuthStore } from '../../../stores/authStore';
import { NpsScore, ReviewDraft, BestSeason } from '../../../types/review';
import { Voyage } from '../../../types/voyage';
import { Screen, Txt, Button, Input, BackButton, IconButton, StepBar, useTheme } from '../../../components/ui';
import { StarRating } from '../../../components/trip/StarRating';
import { TextArea } from '../../../components/trip/TextArea';
import { Chip } from '../../../components/trip/Chip';

// ─── Types ────────────────────────────────────────────────────

type Step = 'nps' | 'budget' | 'tops_flops' | 'ratings' | 'conseils' | 'testimonial' | 'ai_reformulate' | 'done';

const STEPS: Step[] = ['nps', 'budget', 'tops_flops', 'ratings', 'conseils', 'testimonial', 'ai_reformulate', 'done'];

const STEP_LABELS: Record<Step, string> = {
  nps:            'Votre ressenti',
  budget:         'Budget réel',
  tops_flops:     'Tops & Flops',
  ratings:        'Évaluations',
  conseils:       'Conseils pratiques',
  testimonial:    'Votre témoignage',
  ai_reformulate: 'Reformulation IA',
  done:           'Merci !',
};

const NPS_EMOJI: Record<number, string> = {
  1:'😤', 2:'😠', 3:'😞', 4:'😕', 5:'😐',
  6:'🙂', 7:'😊', 8:'😀', 9:'🤩', 10:'🥰',
};

const NPS_LABEL = (s: number) => {
  if (s <= 3) return 'Très décevant';
  if (s <= 5) return 'Décevant';
  if (s <= 7) return 'Correct';
  if (s <= 8) return 'Bien';
  if (s === 9) return 'Excellent !';
  return 'Exceptionnel !';
};

const SEASONS: { key: BestSeason; label: string; icon: string }[] = [
  { key: 'printemps', label: 'Printemps', icon: '🌸' },
  { key: 'ete',       label: 'Été',       icon: '☀️' },
  { key: 'automne',   label: 'Automne',   icon: '🍂' },
  { key: 'hiver',     label: 'Hiver',     icon: '❄️' },
  { key: 'toute_annee', label: 'Toute l\'année', icon: '🌍' },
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
  topPlaces: ['', '', ''],
  flops: [''],
  hiddenGems: [''],
  practicalTips: '',
  bestSeason: null,
  wouldReturn: null,
  testimonial: '',
});

// ─── Sub-components ───────────────────────────────────────────

const TagInput = ({
  label, values, onChange, placeholder, max = 3,
}: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder: string; max?: number }) => {
  const { accent } = useTheme();
  return (
    <View className="mb-3">
      <Txt variant="label" tone="muted" className="mb-2 ml-1">{label}</Txt>
      {values.map((v, i) => (
        <Input
          key={i}
          value={v}
          onChangeText={(t) => { const next = [...values]; next[i] = t; onChange(next); }}
          placeholder={placeholder}
          accessibilityLabel={`${label}, ${i + 1}`}
        />
      ))}
      {values.length < max && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ajouter : ${label}`}
          onPress={() => onChange([...values, ''])}
          className="flex-row items-center min-h-[44px] -mt-2 active:opacity-70"
        >
          <PlusCircle size={22} color={accent} weight="regular" />
          <Txt variant="label" tone="accent" className="ml-2">Ajouter</Txt>
        </Pressable>
      )}
    </View>
  );
};

// Zone d'actions en bas d'étape : bouton principal + « Passer » optionnel.
const Actions = ({ onNext, skip = true, disabled = false }: { onNext: () => void; skip?: boolean; disabled?: boolean }) => (
  <View className="mt-4">
    <Button label="Continuer" disabled={disabled} onPress={onNext} />
    {skip ? <Button label="Passer" variant="ghost" small onPress={onNext} className="mt-2" /> : null}
  </View>
);

// Titre + sous-titre d'étape (h2 26, ton « text »).
const StepHeading = ({ title, subtitle, center }: { title: string; subtitle?: string; center?: boolean }) => (
  <View className="mb-6">
    <Txt variant="h2" accessibilityRole="header" className={center ? 'text-center mb-2' : 'mb-2'}>{title}</Txt>
    {subtitle ? <Txt variant="body" tone="muted" className={center ? 'text-center' : ''}>{subtitle}</Txt> : null}
  </View>
);

// ─── Screen ───────────────────────────────────────────────────

export default function PosttripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuthStore();
  const { accent, c, onAccent } = useTheme();

  const [voyage, setVoyage] = useState<Voyage | null>(null);
  const [step, setStep] = useState<Step>('nps');
  const [draft, setDraft] = useState<ReviewDraft>(INITIAL_DRAFT(id ?? ''));
  const [aiText, setAiText] = useState('');
  const [useAi, setUseAi] = useState(false);
  const [isReformulating, setIsReformulating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase.from('voyages').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      if (!data) return;
      const v = data as Voyage;
      setVoyage(v);
      const start = new Date(v.startDate);
      setDraft(d => ({
        ...d,
        destination:   v.destination,
        countries:     v.countries ?? [],
        travelMonth:   start.getMonth() + 1,
        travelYear:    start.getFullYear(),
        durationDays:  Math.ceil((new Date(v.endDate).getTime() - start.getTime()) / 86400000) + 1,
        travelerCount: v.travelerCount,
        voyageType:    v.voyageType,
        budgetEstime:  null,
      }));
    });
  }, [id]);

  const stepIndex = STEPS.indexOf(step);
  const goNext = () => { const n = STEPS[stepIndex + 1]; if (n) setStep(n); };
  const goBack = () => {
    if (stepIndex === 0) { router.back(); return; }
    const p = STEPS[stepIndex - 1]; if (p) setStep(p);
  };
  const upd = (fields: Partial<ReviewDraft>) => setDraft(d => ({ ...d, ...fields }));

  // ── Reformulation IA ──
  const handleReformulate = async () => {
    if (!draft.testimonial) return;
    setIsReformulating(true);
    try {
      const { data } = await supabase.functions.invoke('kiko-processor', {
        body: { action: 'reformulate', text: draft.testimonial },
      });
      setAiText(data?.rephrasedText || draft.testimonial);
      goNext();
    } catch {
      setAiText(draft.testimonial);
      goNext();
    } finally {
      setIsReformulating(false);
    }
  };

  // ── Sauvegarde DB ──
  const handleSubmit = async () => {
    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const finalTestimonial = useAi ? aiText : draft.testimonial;

      const { error } = await supabase.from('travel_reviews').insert({
        voyageId:             draft.voyageId || null,
        userId:               user.id,
        destination:          draft.destination,
        countries:            draft.countries,
        travelMonth:          draft.travelMonth,
        travelYear:           draft.travelYear,
        durationDays:         draft.durationDays,
        travelerCount:        draft.travelerCount,
        voyageType:           draft.voyageType,
        npsScore:             draft.npsScore,
        ratingProgramme:      draft.ratings.programme ?? null,
        ratingHebergement:    draft.ratings.hebergement ?? null,
        ratingTransport:      draft.ratings.transport ?? null,
        ratingSecurite:       draft.ratings.securite ?? null,
        ratingRapportQualite: draft.ratings.rapport_qualite ?? null,
        budgetEstime:         draft.budgetEstime,
        budgetReel:           draft.budgetReel,
        budgetCurrency:       draft.budgetCurrency,
        topPlaces:            draft.topPlaces.filter(Boolean),
        flops:                draft.flops.filter(Boolean),
        hiddenGems:           draft.hiddenGems.filter(Boolean),
        practicalTips:        draft.practicalTips || null,
        bestSeason:           draft.bestSeason,
        wouldReturn:          draft.wouldReturn,
        testimonial:          finalTestimonial || null,
        testimonialAi:        aiText || null,
        isAiReformulated:     useAi,
        isPublished:          true,
        publishedAt:          new Date().toISOString(),
      });

      if (error) throw error;

      // Mettre à jour le nps sur le voyage
      if (draft.voyageId) {
        await supabase.from('voyages').update({ nps: draft.npsScore, status: 'completed' }).eq('id', draft.voyageId);
      }

      goNext();
    } catch (err: any) {
      Alert.alert('Erreur', err.message || 'Impossible de sauvegarder votre avis.');
    } finally {
      setIsSaving(false);
    }
  };

  // ── Steps ─────────────────────────────────────────────────────

  const renderNps = () => (
    <View className="px-5 py-6">
      <StepHeading
        center
        title={`Comment s'est passé votre voyage ${voyage ? `à ${voyage.destination}` : ''} ?`}
        subtitle="De 1 (décevant) à 10 (exceptionnel)"
      />

      {draft.npsScore ? (
        <View className="items-center mb-6" accessibilityLiveRegion="polite">
          <Txt style={{ fontSize: 64, lineHeight: 76 }}>{NPS_EMOJI[draft.npsScore]}</Txt>
          <Txt variant="cardTitle" tone="accent" className="mt-1">{NPS_LABEL(draft.npsScore)}</Txt>
        </View>
      ) : null}

      <View className="flex-row flex-wrap justify-center mb-3" style={{ gap: 10 }}>
        {([1,2,3,4,5,6,7,8,9,10] as NpsScore[]).map((score) => {
          const sel = draft.npsScore === score;
          return (
            <Pressable
              key={score}
              accessibilityRole="button"
              accessibilityLabel={`Note ${score} sur 10`}
              accessibilityState={{ selected: sel }}
              onPress={() => upd({ npsScore: score })}
              className={`w-[52px] h-[52px] rounded-[16px] items-center justify-center border active:opacity-80 ${
                sel ? 'bg-v-accent border-v-accent' : 'bg-v-surface border-v-border'
              }`}
            >
              <Txt variant="cardTitle" tone={sel ? 'onaccent' : 'text'}>{score}</Txt>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-row justify-between px-2 mb-8">
        <Txt variant="meta" tone="faint">Décevant</Txt>
        <Txt variant="meta" tone="faint">Exceptionnel !</Txt>
      </View>

      <Button label="Continuer" disabled={!draft.npsScore} onPress={goNext} />
    </View>
  );

  const renderBudget = () => (
    <View className="px-5 py-6">
      <StepHeading
        title="Budget réel"
        subtitle="Combien avez-vous vraiment dépensé ? Ces données aident les futurs voyageurs à mieux planifier."
      />

      {draft.budgetEstime != null && draft.budgetEstime > 0 && (
        <View className="bg-v-accent-tint border border-v-accent rounded-[16px] px-4 py-3 mb-5">
          <Txt variant="bodySm">
            Budget estimé : <Txt variant="label" tone="accent">{draft.budgetEstime.toLocaleString('fr-FR')} {draft.budgetCurrency}</Txt>
          </Txt>
        </View>
      )}

      <Input
        label={`Budget total dépensé (${draft.budgetCurrency})`}
        value={draft.budgetReel?.toString() ?? ''}
        onChangeText={(t) => upd({ budgetReel: t ? parseFloat(t.replace(',', '.')) : null })}
        keyboardType="decimal-pad"
        placeholder="Ex : 2800"
      />
      {draft.budgetReel && draft.durationDays ? (
        <Txt variant="meta" tone="faint" className="-mt-2 mb-2 ml-1">
          ≈ {Math.round(draft.budgetReel / draft.durationDays)} {draft.budgetCurrency} / jour
        </Txt>
      ) : null}

      <Actions onNext={goNext} />
    </View>
  );

  const renderTopsFlops = () => (
    <View className="px-5 py-6">
      <StepHeading title="Tops & Flops" subtitle="Vos vraies découvertes pour aider les prochains voyageurs." />

      <TagInput
        label="Incontournables (top 3)"
        values={draft.topPlaces}
        onChange={(v) => upd({ topPlaces: v })}
        placeholder="Ex : Marché Nishiki, Mont Fuji…"
        max={5}
      />

      <TagInput
        label="Mauvaises surprises"
        values={draft.flops}
        onChange={(v) => upd({ flops: v })}
        placeholder="Ex : Trop touristique en août…"
        max={3}
      />

      <TagInput
        label="Coups de cœur cachés"
        values={draft.hiddenGems}
        onChange={(v) => upd({ hiddenGems: v })}
        placeholder="Ex : Village de Shirakawa-go…"
        max={3}
      />

      <Actions onNext={goNext} />
    </View>
  );

  const renderRatings = () => (
    <View className="px-5 py-6">
      <StepHeading title="Notez vos partenaires" subtitle="Notez les différents aspects de votre voyage." />

      <StarRating label="Programme IA Vendrio" value={draft.ratings.programme ?? 0}
        onChange={(v) => upd({ ratings: { ...draft.ratings, programme: v as any } })} />
      <StarRating label="Hébergements" value={draft.ratings.hebergement ?? 0}
        onChange={(v) => upd({ ratings: { ...draft.ratings, hebergement: v as any } })} />
      <StarRating label="Transports sur place" value={draft.ratings.transport ?? 0}
        onChange={(v) => upd({ ratings: { ...draft.ratings, transport: v as any } })} />
      <StarRating label="Sécurité" value={draft.ratings.securite ?? 0}
        onChange={(v) => upd({ ratings: { ...draft.ratings, securite: v as any } })} />
      <StarRating label="Rapport qualité / prix" value={draft.ratings.rapport_qualite ?? 0}
        onChange={(v) => upd({ ratings: { ...draft.ratings, rapport_qualite: v as any } })} />

      <Actions onNext={goNext} />
    </View>
  );

  const renderConseils = () => (
    <View className="px-5 py-6">
      <StepHeading title="Conseils pratiques" subtitle="Vos recommandations pour les futurs voyageurs." />

      <Txt variant="label" tone="muted" className="mb-2 ml-1">Meilleure saison pour y aller</Txt>
      <View className="flex-row flex-wrap mb-5" style={{ gap: 8 }}>
        {SEASONS.map(({ key, label, icon }) => (
          <Chip key={key} label={`${icon} ${label}`} accessibilityLabel={label} selected={draft.bestSeason === key}
            onPress={() => upd({ bestSeason: key })} />
        ))}
      </View>

      <Txt variant="label" tone="muted" className="mb-2 ml-1">Retourneriez-vous ?</Txt>
      <View className="flex-row mb-5" style={{ gap: 8 }}>
        {[{ v: true, label: 'Oui, sans hésiter !' }, { v: false, label: 'Non' }].map(({ v, label }) => (
          <Chip key={String(v)} label={label} className="flex-1" selected={draft.wouldReturn === v}
            onPress={() => upd({ wouldReturn: v })} />
        ))}
      </View>

      <TextArea
        label="Conseils pratiques libres"
        value={draft.practicalTips}
        onChangeText={(t) => upd({ practicalTips: t })}
        placeholder="Budget, transports, applications utiles, éviter les arnaques…"
        minHeight={100}
      />

      <Actions onNext={goNext} />
    </View>
  );

  const renderTestimonial = () => (
    <View className="px-5 py-6">
      <StepHeading title="Votre témoignage" subtitle="Racontez votre voyage. KODY peut le reformuler pour vous." />

      <TextArea
        accessibilityLabel="Votre témoignage"
        placeholder="Décrivez votre expérience, vos moments préférés, ce qui vous a surpris…"
        value={draft.testimonial}
        onChangeText={(t) => upd({ testimonial: t })}
        minHeight={140}
      />
      <Txt variant="meta" tone="faint" className="text-right mb-5">{draft.testimonial.length} / 500</Txt>

      {draft.testimonial.length >= 20 && (
        <Button
          label="Reformuler avec KODY"
          variant="outline"
          loading={isReformulating}
          onPress={handleReformulate}
          className="mb-3"
        />
      )}

      <Button label="Publier sans reformulation" loading={isSaving} onPress={handleSubmit} />
      <Button label="Passer et terminer" variant="ghost" small disabled={isSaving} onPress={handleSubmit} className="mt-2" />
    </View>
  );

  const renderAiReformulate = () => (
    <View className="px-5 py-6">
      <StepHeading title="Résultat IA" subtitle="Choisissez la version à publier" />

      {[
        { ai: true, tag: 'Version KODY', text: aiText },
        { ai: false, tag: 'Ma version', text: draft.testimonial },
      ].map(({ ai, tag, text }) => {
        const selected = useAi === ai;
        return (
          <Pressable
            key={tag}
            accessibilityRole="radio"
            accessibilityLabel={`${tag} : ${text}`}
            accessibilityState={{ selected }}
            onPress={() => setUseAi(ai)}
            className={`rounded-[20px] p-5 mb-4 border-2 active:opacity-90 ${
              selected ? 'border-v-accent bg-v-accent-tint' : 'border-v-border bg-v-surface'
            }`}
          >
            <View className="flex-row items-center justify-between mb-3">
              <View className="bg-v-border px-3 py-1 rounded-full">
                <Txt variant="badge" tone={selected ? 'accent' : 'muted'}>{tag}</Txt>
              </View>
              {selected ? (
                <View className="w-[22px] h-[22px] rounded-full bg-v-accent items-center justify-center">
                  <Check size={13} color={onAccent} weight="bold" />
                </View>
              ) : null}
            </View>
            <Txt variant="bodySm">{text}</Txt>
          </Pressable>
        );
      })}

      <Button label="Publier ce témoignage" loading={isSaving} onPress={handleSubmit} className="mt-2" />
    </View>
  );

  const renderDone = () => (
    <View className="flex-1 items-center justify-center px-5 py-10">
      <View className="w-[96px] h-[96px] rounded-full bg-v-accent-tint items-center justify-center mb-6">
        <Check size={44} color={accent} weight="bold" />
      </View>
      <Txt variant="h1" accessibilityRole="header" className="text-center mb-3">
        Merci {profile?.firstName ?? ''} !
      </Txt>
      <Txt variant="bodyLg" tone="muted" className="text-center mb-8">
        Votre avis est publié et aidera d'autres voyageurs à préparer leur aventure à {voyage?.destination ?? 'votre destination'}.
      </Txt>

      <View className="bg-v-surface rounded-[20px] border border-v-border p-5 w-full mb-8">
        <View className="flex-row items-center justify-between mb-4">
          <Txt variant="rowTitle">Votre avis</Txt>
          <View className="bg-v-accent-tint px-3 py-1 rounded-full">
            <Txt variant="badge" tone="accent">Publié</Txt>
          </View>
        </View>
        <View className="flex-row items-center">
          <View className="bg-v-accent w-[56px] h-[56px] rounded-full items-center justify-center mr-4">
            <Txt variant="otp" tone="onaccent">{draft.npsScore}</Txt>
          </View>
          <View className="flex-1">
            <Txt variant="rowTitle">{NPS_LABEL(draft.npsScore ?? 0)}</Txt>
            <Txt variant="bodySm" tone="muted">{voyage?.title ?? voyage?.destination}</Txt>
          </View>
        </View>
        {draft.budgetReel && draft.durationDays ? (
          <View className="mt-4 pt-4 border-t border-v-border flex-row justify-between">
            <Txt variant="bodySm" tone="muted">Budget réel</Txt>
            <Txt variant="rowTitle">{draft.budgetReel.toLocaleString('fr-FR')} {draft.budgetCurrency}</Txt>
          </View>
        ) : null}
        {draft.wouldReturn !== null && (
          <View className="mt-2 flex-row justify-between">
            <Txt variant="bodySm" tone="muted">Retour ?</Txt>
            <Txt variant="rowTitle" tone={draft.wouldReturn ? 'accent' : 'danger'}>
              {draft.wouldReturn ? 'Oui !' : 'Non'}
            </Txt>
          </View>
        )}
      </View>

      <Button label="Retour à l'accueil" className="w-full" onPress={() => router.replace('/accueil')} />
    </View>
  );

  const RENDER: Record<Step, () => React.JSX.Element> = {
    nps:            renderNps,
    budget:         renderBudget,
    tops_flops:     renderTopsFlops,
    ratings:        renderRatings,
    conseils:       renderConseils,
    testimonial:    renderTestimonial,
    ai_reformulate: renderAiReformulate,
    done:           renderDone,
  };

  return (
    <Screen>
      <View className="px-4 pt-4 pb-2 flex-row items-center">
        {step === 'done' ? (
          <IconButton accessibilityLabel="Fermer" onPress={goBack}>
            <X size={20} color={c.text} weight="regular" />
          </IconButton>
        ) : (
          <BackButton onPress={goBack} />
        )}
        {step !== 'done' ? (
          <View
            accessible
            accessibilityLabel={`Étape ${stepIndex + 1} sur ${STEPS.length - 1} : ${STEP_LABELS[step]}`}
            className="flex-1"
          >
            <StepBar step={stepIndex + 1} total={STEPS.length - 1} />
          </View>
        ) : null}
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {RENDER[step]()}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
