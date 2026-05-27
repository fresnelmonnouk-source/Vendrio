import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../../services/supabase';
import { useAuthStore } from '../../../stores/authStore';
import { NpsScore, ReviewDraft, BestSeason } from '../../../types/review';
import { Voyage } from '../../../types/voyage';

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
  return 'Exceptionnel ! 🎉';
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

const StarRating = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
  <View className="mb-5">
    <Text className="text-gray-700 font-semibold mb-2">{label}</Text>
    <View className="flex-row">
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity key={star} onPress={() => onChange(star)} className="mr-2">
          <Ionicons name={star <= value ? 'star' : 'star-outline'} size={32}
            color={star <= value ? '#FF6B35' : '#D1D5DB'} />
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

const TagInput = ({
  label, values, onChange, placeholder, max = 3,
}: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder: string; max?: number }) => (
  <View className="mb-5">
    <Text className="text-gray-700 font-semibold mb-2">{label}</Text>
    {values.map((v, i) => (
      <View key={i} className="flex-row items-center mb-2">
        <View className="w-6 h-6 rounded-full bg-primary/10 items-center justify-center mr-2">
          <Text className="text-primary font-bold text-xs">{i + 1}</Text>
        </View>
        <TextInput
          value={v}
          onChangeText={(t) => { const next = [...values]; next[i] = t; onChange(next); }}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-gray-800"
        />
      </View>
    ))}
    {values.length < max && (
      <TouchableOpacity onPress={() => onChange([...values, ''])} className="flex-row items-center mt-1">
        <Ionicons name="add-circle-outline" size={20} color="#FF6B35" />
        <Text className="text-primary font-medium ml-1 text-sm">Ajouter</Text>
      </TouchableOpacity>
    )}
  </View>
);

// ─── Screen ───────────────────────────────────────────────────

export default function PosttripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuthStore();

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
    <View className="px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-2 text-center">
        Comment s'est passé votre voyage {voyage ? `à ${voyage.destination}` : ''} ?
      </Text>
      <Text className="text-gray-500 text-center mb-8">De 1 (décevant) à 10 (exceptionnel)</Text>

      {draft.npsScore && (
        <View className="items-center mb-8">
          <Text style={{ fontSize: 64 }}>{NPS_EMOJI[draft.npsScore]}</Text>
          <Text className="text-primary font-bold text-xl mt-2">{NPS_LABEL(draft.npsScore)}</Text>
        </View>
      )}

      <View className="flex-row flex-wrap justify-center gap-3 mb-4">
        {([1,2,3,4,5,6,7,8,9,10] as NpsScore[]).map((score) => {
          const sel = draft.npsScore === score;
          const bg = score <= 4 ? (sel ? '#EF4444' : '#FEE2E2')
                   : score <= 7 ? (sel ? '#F59E0B' : '#FEF3C7')
                   : (sel ? '#10B981' : '#D1FAE5');
          return (
            <TouchableOpacity key={score} onPress={() => upd({ npsScore: score })}
              style={{ backgroundColor: bg, borderWidth: sel ? 0 : 1, borderColor: '#E5E7EB' }}
              className="w-14 h-14 rounded-2xl items-center justify-center">
              <Text className="font-bold text-xl" style={{ color: sel ? 'white' : '#374151' }}>{score}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View className="flex-row justify-between px-4 mb-10">
        <Text className="text-red-400 text-xs font-medium">Décevant</Text>
        <Text className="text-green-500 text-xs font-medium">Exceptionnel !</Text>
      </View>

      <TouchableOpacity onPress={goNext} disabled={!draft.npsScore}
        className={`rounded-2xl py-4 items-center ${draft.npsScore ? 'bg-primary' : 'bg-gray-200'}`}>
        <Text className={`font-bold text-base ${draft.npsScore ? 'text-white' : 'text-gray-400'}`}>Continuer →</Text>
      </TouchableOpacity>
    </View>
  );

  const renderBudget = () => (
    <View className="px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-1">Budget réel</Text>
      <Text className="text-gray-500 mb-8">Combien avez-vous vraiment dépensé ? Ces données aident les futurs voyageurs à mieux planifier.</Text>

      {draft.budgetEstime != null && draft.budgetEstime > 0 && (
        <View className="bg-orange-50 border border-orange-100 rounded-xl p-4 mb-6 flex-row items-center">
          <Ionicons name="information-circle-outline" size={20} color="#FF6B35" />
          <Text className="text-gray-600 text-sm ml-2">Budget estimé : <Text className="font-bold text-primary">{draft.budgetEstime.toLocaleString('fr-FR')} {draft.budgetCurrency}</Text></Text>
        </View>
      )}

      <View className="mb-5">
        <Text className="text-gray-700 font-semibold mb-2">Budget total dépensé ({draft.budgetCurrency})</Text>
        <TextInput
          value={draft.budgetReel?.toString() ?? ''}
          onChangeText={(t) => upd({ budgetReel: t ? parseFloat(t.replace(',', '.')) : null })}
          keyboardType="decimal-pad"
          placeholder="Ex : 2800"
          placeholderTextColor="#9CA3AF"
          className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-800 text-lg font-bold"
        />
        {draft.budgetReel && draft.durationDays && (
          <Text className="text-gray-400 text-xs mt-1">
            ≈ {Math.round(draft.budgetReel / draft.durationDays)} {draft.budgetCurrency} / jour
          </Text>
        )}
      </View>

      <TouchableOpacity onPress={goNext}
        className="bg-primary rounded-2xl py-4 items-center mt-4">
        <Text className="text-white font-bold text-base">Continuer →</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={goNext} className="py-3 items-center mt-2">
        <Text className="text-gray-400 font-medium">Passer</Text>
      </TouchableOpacity>
    </View>
  );

  const renderTopsFlops = () => (
    <View className="px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-1">Tops & Flops</Text>
      <Text className="text-gray-500 mb-8">Vos vraies découvertes pour aider les prochains voyageurs.</Text>

      <TagInput
        label="🏆 Incontournables (top 3)"
        values={draft.topPlaces}
        onChange={(v) => upd({ topPlaces: v })}
        placeholder="Ex : Marché Nishiki, Mont Fuji…"
        max={5}
      />

      <TagInput
        label="👎 Mauvaises surprises"
        values={draft.flops}
        onChange={(v) => upd({ flops: v })}
        placeholder="Ex : Trop touristique en août…"
        max={3}
      />

      <TagInput
        label="💎 Coups de cœur cachés"
        values={draft.hiddenGems}
        onChange={(v) => upd({ hiddenGems: v })}
        placeholder="Ex : Village de Shirakawa-go…"
        max={3}
      />

      <TouchableOpacity onPress={goNext}
        className="bg-primary rounded-2xl py-4 items-center mt-2">
        <Text className="text-white font-bold text-base">Continuer →</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={goNext} className="py-3 items-center mt-1">
        <Text className="text-gray-400 font-medium">Passer</Text>
      </TouchableOpacity>
    </View>
  );

  const renderRatings = () => (
    <View className="px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-1">Évaluations</Text>
      <Text className="text-gray-500 mb-8">Notez les différents aspects de votre voyage.</Text>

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

      <TouchableOpacity onPress={goNext}
        className="bg-primary rounded-2xl py-4 items-center mt-4">
        <Text className="text-white font-bold text-base">Continuer →</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={goNext} className="py-3 items-center mt-1">
        <Text className="text-gray-400 font-medium">Passer</Text>
      </TouchableOpacity>
    </View>
  );

  const renderConseils = () => (
    <View className="px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-1">Conseils pratiques</Text>
      <Text className="text-gray-500 mb-8">Vos recommandations pour les futurs voyageurs.</Text>

      <Text className="text-gray-700 font-semibold mb-3">Meilleure saison pour y aller</Text>
      <View className="flex-row flex-wrap mb-6">
        {SEASONS.map(({ key, label, icon }) => (
          <TouchableOpacity key={key} onPress={() => upd({ bestSeason: key })}
            className={`mr-2 mb-2 px-4 py-2 rounded-full border flex-row items-center ${
              draft.bestSeason === key ? 'bg-primary border-primary' : 'bg-white border-gray-200'
            }`}>
            <Text className="mr-1">{icon}</Text>
            <Text className={`font-medium text-sm ${draft.bestSeason === key ? 'text-white' : 'text-gray-600'}`}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text className="text-gray-700 font-semibold mb-3">Retourneriez-vous ?</Text>
      <View className="flex-row mb-6">
        {[{ v: true, label: 'Oui, sans hésiter !', color: '#10B981' }, { v: false, label: 'Non', color: '#EF4444' }].map(({ v, label, color }) => (
          <TouchableOpacity key={String(v)} onPress={() => upd({ wouldReturn: v })}
            className={`flex-1 mr-2 py-3 rounded-xl border items-center ${
              draft.wouldReturn === v ? 'border-0' : 'border-gray-200 bg-white'
            }`}
            style={draft.wouldReturn === v ? { backgroundColor: color } : {}}>
            <Text className={`font-bold ${draft.wouldReturn === v ? 'text-white' : 'text-gray-600'}`}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text className="text-gray-700 font-semibold mb-2">Conseils pratiques libres</Text>
      <TextInput
        multiline
        numberOfLines={4}
        value={draft.practicalTips}
        onChangeText={(t) => upd({ practicalTips: t })}
        placeholder="Budget, transports, applications utiles, éviter les arnaques…"
        placeholderTextColor="#9CA3AF"
        className="bg-white border border-gray-200 rounded-2xl p-4 text-gray-800 mb-6"
        style={{ minHeight: 100, textAlignVertical: 'top' }}
      />

      <TouchableOpacity onPress={goNext}
        className="bg-primary rounded-2xl py-4 items-center">
        <Text className="text-white font-bold text-base">Continuer →</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={goNext} className="py-3 items-center mt-1">
        <Text className="text-gray-400 font-medium">Passer</Text>
      </TouchableOpacity>
    </View>
  );

  const renderTestimonial = () => (
    <View className="px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-2">Votre témoignage</Text>
      <Text className="text-gray-500 mb-6">Racontez votre voyage. KODY peut le reformuler pour vous ✨</Text>

      <View className="bg-white border border-gray-200 rounded-2xl p-4 mb-2 shadow-sm">
        <TextInput multiline numberOfLines={6}
          placeholder="Décrivez votre expérience, vos moments préférés, ce qui vous a surpris…"
          placeholderTextColor="#9CA3AF"
          value={draft.testimonial}
          onChangeText={(t) => upd({ testimonial: t })}
          className="text-gray-800 text-sm leading-relaxed"
          style={{ minHeight: 140, textAlignVertical: 'top' }}
        />
      </View>
      <Text className="text-gray-400 text-xs text-right mb-6">{draft.testimonial.length} / 500</Text>

      {draft.testimonial.length >= 20 && (
        <TouchableOpacity onPress={handleReformulate}
          className="bg-purple-600 rounded-2xl py-4 items-center mb-3" disabled={isReformulating}>
          {isReformulating
            ? <ActivityIndicator color="white" />
            : <View className="flex-row items-center">
                <Ionicons name="sparkles" size={18} color="white" />
                <Text className="text-white font-bold text-base ml-2">Reformuler avec KODY</Text>
              </View>
          }
        </TouchableOpacity>
      )}

      <TouchableOpacity onPress={handleSubmit}
        disabled={isSaving}
        className={`rounded-2xl py-4 items-center ${draft.testimonial.length >= 10 || isSaving ? 'bg-primary' : 'bg-gray-200'}`}>
        {isSaving
          ? <ActivityIndicator color="white" />
          : <Text className={`font-bold text-base ${draft.testimonial.length >= 10 ? 'text-white' : 'text-gray-400'}`}>
              Publier sans reformulation
            </Text>
        }
      </TouchableOpacity>
      <TouchableOpacity onPress={handleSubmit} disabled={isSaving} className="py-3 items-center mt-1">
        <Text className="text-gray-400 font-medium">Passer et terminer</Text>
      </TouchableOpacity>
    </View>
  );

  const renderAiReformulate = () => (
    <View className="px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-2">Résultat IA ✨</Text>
      <Text className="text-gray-500 mb-6">Choisissez la version à publier</Text>

      <TouchableOpacity onPress={() => setUseAi(true)}
        className={`bg-white rounded-2xl p-5 mb-4 border-2 ${useAi ? 'border-purple-500' : 'border-gray-100'} shadow-sm`}>
        <View className="flex-row items-center mb-3">
          <View className="bg-purple-100 px-3 py-1 rounded-full flex-row items-center">
            <Ionicons name="sparkles" size={12} color="#7C3AED" />
            <Text className="text-purple-700 font-bold text-xs ml-1">Version KODY</Text>
          </View>
          {useAi && <Ionicons name="checkmark-circle" size={20} color="#7C3AED" style={{ marginLeft: 'auto' }} />}
        </View>
        <Text className="text-gray-700 leading-relaxed text-sm">{aiText}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setUseAi(false)}
        className={`bg-white rounded-2xl p-5 mb-8 border-2 ${!useAi ? 'border-primary' : 'border-gray-100'} shadow-sm`}>
        <View className="flex-row items-center mb-3">
          <View className="bg-orange-100 px-3 py-1 rounded-full">
            <Text className="text-primary font-bold text-xs">Ma version</Text>
          </View>
          {!useAi && <Ionicons name="checkmark-circle" size={20} color="#FF6B35" style={{ marginLeft: 'auto' }} />}
        </View>
        <Text className="text-gray-700 leading-relaxed text-sm">{draft.testimonial}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={handleSubmit} disabled={isSaving}
        className="bg-primary rounded-2xl py-4 items-center">
        {isSaving
          ? <ActivityIndicator color="white" />
          : <Text className="text-white font-bold text-base">Publier ce témoignage</Text>
        }
      </TouchableOpacity>
    </View>
  );

  const renderDone = () => (
    <View className="flex-1 items-center justify-center px-6 py-10">
      <Text style={{ fontSize: 80 }} className="mb-6">🌍</Text>
      <Text className="font-bold text-gray-800 text-3xl text-center mb-4">
        Merci {profile?.firstName ?? ''} !
      </Text>
      <Text className="text-gray-500 text-center text-base leading-relaxed mb-10">
        Votre avis est publié et aidera d'autres voyageurs à préparer leur aventure à {voyage?.destination ?? 'votre destination'}.
      </Text>

      <View className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 w-full mb-8">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-bold text-gray-800">Votre avis</Text>
          <View className="bg-green-100 px-3 py-1 rounded-full">
            <Text className="text-green-700 font-bold text-sm">Publié ✓</Text>
          </View>
        </View>
        <View className="flex-row items-center">
          <View className="bg-primary w-14 h-14 rounded-full items-center justify-center mr-4">
            <Text className="text-white font-bold text-2xl">{draft.npsScore}</Text>
          </View>
          <View className="flex-1">
            <Text className="font-bold text-gray-800 text-base">{NPS_LABEL(draft.npsScore ?? 0)}</Text>
            <Text className="text-gray-500 text-sm">{voyage?.title ?? voyage?.destination}</Text>
          </View>
        </View>
        {draft.budgetReel && draft.durationDays && (
          <View className="mt-4 pt-4 border-t border-gray-50 flex-row justify-between">
            <Text className="text-gray-500 text-sm">Budget réel</Text>
            <Text className="font-bold text-gray-800">{draft.budgetReel.toLocaleString('fr-FR')} {draft.budgetCurrency}</Text>
          </View>
        )}
        {draft.wouldReturn !== null && (
          <View className="mt-2 flex-row justify-between">
            <Text className="text-gray-500 text-sm">Retour ?</Text>
            <Text className={`font-bold ${draft.wouldReturn ? 'text-green-600' : 'text-red-500'}`}>
              {draft.wouldReturn ? 'Oui !' : 'Non'}
            </Text>
          </View>
        )}
      </View>

      <TouchableOpacity onPress={() => router.replace('/accueil')}
        className="bg-primary rounded-2xl py-4 px-12 items-center shadow-md w-full">
        <Text className="text-white font-bold text-base">Retour à l'accueil</Text>
      </TouchableOpacity>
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
    <SafeAreaView className="flex-1 bg-gray-50">
      <LinearGradient colors={['#FF6B35', '#FF8C5A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        className="px-6 pt-4 pb-5">
        <View className="flex-row items-center justify-between mb-4">
          <TouchableOpacity onPress={goBack}
            className="w-9 h-9 bg-white/20 rounded-full items-center justify-center">
            <Ionicons name={step === 'done' ? 'close' : 'arrow-back'} size={20} color="white" />
          </TouchableOpacity>
          <Text className="text-white font-bold text-base">{STEP_LABELS[step]}</Text>
          <View className="w-9" />
        </View>
        {step !== 'done' && (
          <View className="flex-row justify-center gap-2">
            {STEPS.slice(0, -1).map((s, i) => (
              <View key={s} className={`h-1.5 rounded-full ${i <= stepIndex ? 'bg-white' : 'bg-white/30'}`}
                style={{ width: i <= stepIndex ? 24 : 8 }} />
            ))}
          </View>
        )}
      </LinearGradient>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {RENDER[step]()}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
