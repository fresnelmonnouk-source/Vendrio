// ─────────────────────────────────────────────────────────────
// app/(app)/posttrip/[id].tsx — TravelFlow AI V1.0
// Écran PostTrip : NPS multi-étapes + témoignage + reformulation IA
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NpsScore, ReviewDraft, ReviewRatings } from '../../../types/review';

// ─── Constants ────────────────────────────────────────────────

type Step = 'nps' | 'ratings' | 'testimonial' | 'ai_reformulate' | 'done';

const STEP_LABELS: Record<Step, string> = {
  nps: 'Recommanderiez-vous ?',
  ratings: 'Évaluations',
  testimonial: 'Votre témoignage',
  ai_reformulate: 'Reformulation IA',
  done: 'Merci !',
};

const STEPS: Step[] = ['nps', 'ratings', 'testimonial', 'ai_reformulate', 'done'];

const NPS_EMOJI: Record<number, string> = {
  1: '😤',
  2: '😠',
  3: '😞',
  4: '😕',
  5: '😐',
  6: '🙂',
  7: '😊',
  8: '😀',
  9: '🤩',
  10: '🥰',
};

const NPS_LABEL = (score: number): string => {
  if (score <= 3) return 'Très décevant';
  if (score <= 5) return 'Décevant';
  if (score <= 7) return 'Correct';
  if (score <= 8) return 'Bien';
  if (score === 9) return 'Excellent !';
  return 'Exceptionnel ! 🎉';
};

// ─── Star Rating Component ────────────────────────────────────

const StarRating = ({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
}) => (
  <View className="mb-5">
    <Text className="text-gray-700 font-semibold mb-2">{label}</Text>
    <View className="flex-row">
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity key={star} onPress={() => onChange(star)} className="mr-2">
          <Ionicons
            name={star <= value ? 'star' : 'star-outline'}
            size={32}
            color={star <= value ? '#FF6B35' : '#D1D5DB'}
          />
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

// ─── Mock AI reformulation ────────────────────────────────────

const mockReformulate = async (text: string): Promise<string> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        `Un voyage absolument inoubliable au cœur du Japon authentique. ` +
          `Le programme TravelFlow m'a guidée avec précision entre les temples de Kyoto, ` +
          `les néons d'Osaka et la frénésie tokyoïte, tout en laissant de l'espace ` +
          `pour les découvertes spontanées. Une expérience que je recommande les yeux fermés. ✨`,
      );
    }, 2000);
  });
};

// ─── Screen ───────────────────────────────────────────────────

export default function PosttripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState<Step>('nps');
  const [draft, setDraft] = useState<ReviewDraft>({
    voyageId: id ?? 'v-1',
    npsScore: null,
    testimonial: '',
    ratings: {},
    step: 'nps',
  });
  const [aiReformulated, setAiReformulated] = useState<string>('');
  const [isReformulating, setIsReformulating] = useState(false);
  const [useAiVersion, setUseAiVersion] = useState(false);

  const stepIndex = STEPS.indexOf(currentStep);
  const progress = (stepIndex / (STEPS.length - 1)) * 100;

  const goNext = () => {
    const next = STEPS[stepIndex + 1];
    if (next) setCurrentStep(next);
  };

  const goBack = () => {
    if (stepIndex === 0) {
      router.back();
      return;
    }
    const prev = STEPS[stepIndex - 1];
    if (prev) setCurrentStep(prev);
  };

  const handleNpsSelect = (score: NpsScore) => {
    setDraft((d) => ({ ...d, npsScore: score }));
  };

  const handleRating = (key: keyof ReviewRatings, value: number) => {
    setDraft((d) => ({ ...d, ratings: { ...d.ratings, [key]: value } }));
  };

  const handleReformulate = async () => {
    setIsReformulating(true);
    const result = await mockReformulate(draft.testimonial);
    setAiReformulated(result);
    setIsReformulating(false);
    goNext();
  };

  const handleSubmit = () => {
    // En production : appel Edge Function posttrip-trigger → Supabase insert
    goNext();
  };

  // ── Step NPS ──
  const renderStepNps = () => (
    <View className="flex-1 px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-2 text-center">
        Comment s'est passé votre voyage au Japon ?
      </Text>
      <Text className="text-gray-500 text-center mb-10">De 0 (pas du tout) à 10 (absolument)</Text>

      {/* Score sélectionné */}
      {draft.npsScore && (
        <View className="items-center mb-8">
          <Text style={{ fontSize: 64 }}>{NPS_EMOJI[draft.npsScore]}</Text>
          <Text className="text-primary font-bold text-xl mt-2">{NPS_LABEL(draft.npsScore)}</Text>
        </View>
      )}

      {/* Grille NPS 1-10 */}
      <View className="flex-row flex-wrap justify-center gap-3 mb-4">
        {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as NpsScore[]).map((score) => {
          const isSelected = draft.npsScore === score;
          const getColor = () => {
            if (score <= 4) return isSelected ? '#EF4444' : '#FEE2E2';
            if (score <= 7) return isSelected ? '#F59E0B' : '#FEF3C7';
            return isSelected ? '#10B981' : '#D1FAE5';
          };
          return (
            <TouchableOpacity
              key={score}
              onPress={() => handleNpsSelect(score)}
              style={{
                backgroundColor: getColor(),
                borderWidth: isSelected ? 0 : 1,
                borderColor: '#E5E7EB',
              }}
              className="w-14 h-14 rounded-2xl items-center justify-center shadow-sm"
              activeOpacity={0.7}
            >
              <Text
                className="font-bold text-xl"
                style={{ color: isSelected ? 'white' : '#374151' }}
              >
                {score}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Légende */}
      <View className="flex-row justify-between px-4 mt-2 mb-12">
        <Text className="text-red-400 text-xs font-medium">Pas du tout</Text>
        <Text className="text-green-500 text-xs font-medium">Absolument !</Text>
      </View>

      {/* CTA */}
      <TouchableOpacity
        onPress={goNext}
        disabled={!draft.npsScore}
        className={`rounded-2xl py-4 items-center ${draft.npsScore ? 'bg-primary' : 'bg-gray-200'}`}
        activeOpacity={0.85}
      >
        <Text className={`font-bold text-base ${draft.npsScore ? 'text-white' : 'text-gray-400'}`}>
          Continuer →
        </Text>
      </TouchableOpacity>
    </View>
  );

  // ── Step Ratings ──
  const renderStepRatings = () => (
    <View className="flex-1 px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-2">Vos évaluations</Text>
      <Text className="text-gray-500 mb-8">Aidez-nous à améliorer TravelFlow</Text>

      <StarRating
        label="Qualité du programme IA"
        value={draft.ratings.programme ?? 0}
        onChange={(v) => handleRating('programme', v)}
      />
      <StarRating
        label="Hébergements recommandés"
        value={draft.ratings.hebergements ?? 0}
        onChange={(v) => handleRating('hebergements', v)}
      />
      <StarRating
        label="Rapport qualité / prix"
        value={draft.ratings.rapport_qualite ?? 0}
        onChange={(v) => handleRating('rapport_qualite', v)}
      />

      <TouchableOpacity
        onPress={goNext}
        className="bg-primary rounded-2xl py-4 items-center mt-6"
        activeOpacity={0.85}
      >
        <Text className="text-white font-bold text-base">Continuer →</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={goNext} className="py-3 items-center mt-2">
        <Text className="text-gray-400 font-medium">Passer cette étape</Text>
      </TouchableOpacity>
    </View>
  );

  // ── Step Testimonial ──
  const renderStepTestimonial = () => (
    <View className="flex-1 px-6 py-8">
      <Text className="font-bold text-gray-800 text-2xl mb-2">Votre témoignage</Text>
      <Text className="text-gray-500 mb-6">
        Racontez votre voyage en quelques mots. KODY peut le reformuler pour vous ✨
      </Text>

      <View className="bg-white border border-gray-200 rounded-2xl p-4 mb-4 shadow-sm">
        <TextInput
          multiline
          numberOfLines={6}
          placeholder="Décrivez votre expérience, vos moments préférés, ce qui vous a surpris…"
          placeholderTextColor="#9CA3AF"
          value={draft.testimonial}
          onChangeText={(t) => setDraft((d) => ({ ...d, testimonial: t }))}
          className="text-gray-800 text-sm leading-relaxed"
          style={{ minHeight: 140, textAlignVertical: 'top' }}
        />
      </View>

      <Text className="text-gray-400 text-xs text-right mb-6">
        {draft.testimonial.length} / 500 caractères
      </Text>

      {/* CTA Reformulation IA */}
      {draft.testimonial.length >= 20 && (
        <TouchableOpacity
          onPress={handleReformulate}
          className="bg-purple-600 rounded-2xl py-4 items-center mb-3"
          activeOpacity={0.85}
        >
          <View className="flex-row items-center">
            <Ionicons name="sparkles" size={18} color="white" />
            <Text className="text-white font-bold text-base ml-2">Reformuler avec l'IA</Text>
          </View>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        onPress={handleSubmit}
        className={`rounded-2xl py-4 items-center ${draft.testimonial.length >= 10 ? 'bg-primary' : 'bg-gray-200'}`}
        activeOpacity={0.85}
      >
        <Text
          className={`font-bold text-base ${draft.testimonial.length >= 10 ? 'text-white' : 'text-gray-400'}`}
        >
          Publier sans reformulation
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={handleSubmit} className="py-3 items-center mt-1">
        <Text className="text-gray-400 font-medium">Passer</Text>
      </TouchableOpacity>
    </View>
  );

  // ── Step AI Reformulate ──
  const renderStepAiReformulate = () => (
    <View className="flex-1 px-6 py-8">
      {isReformulating ? (
        <View className="flex-1 items-center justify-center">
          <Ionicons name="sparkles" size={48} color="#7C3AED" />
          <Text className="font-bold text-gray-800 text-xl mt-6 mb-2">KODY reformule…</Text>
          <Text className="text-gray-500 text-center">
            L'IA améliore votre témoignage pour lui donner plus d'impact
          </Text>
          <ActivityIndicator size="large" color="#7C3AED" style={{ marginTop: 24 }} />
        </View>
      ) : (
        <>
          <Text className="font-bold text-gray-800 text-2xl mb-2">Résultat IA ✨</Text>
          <Text className="text-gray-500 mb-6">Choisissez la version à publier</Text>

          {/* Version IA */}
          <TouchableOpacity
            onPress={() => setUseAiVersion(true)}
            className={`bg-white rounded-2xl p-5 mb-4 border-2 ${useAiVersion ? 'border-purple-500' : 'border-gray-100'} shadow-sm`}
          >
            <View className="flex-row items-center mb-3">
              <View className="bg-purple-100 px-3 py-1 rounded-full flex-row items-center">
                <Ionicons name="sparkles" size={12} color="#7C3AED" />
                <Text className="text-purple-700 font-bold text-xs ml-1">Version IA</Text>
              </View>
              {useAiVersion && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color="#7C3AED"
                  style={{ marginLeft: 'auto' }}
                />
              )}
            </View>
            <Text className="text-gray-700 leading-relaxed text-sm">{aiReformulated}</Text>
          </TouchableOpacity>

          {/* Version originale */}
          <TouchableOpacity
            onPress={() => setUseAiVersion(false)}
            className={`bg-white rounded-2xl p-5 mb-8 border-2 ${!useAiVersion ? 'border-primary' : 'border-gray-100'} shadow-sm`}
          >
            <View className="flex-row items-center mb-3">
              <View className="bg-orange-100 px-3 py-1 rounded-full">
                <Text className="text-primary font-bold text-xs">Ma version</Text>
              </View>
              {!useAiVersion && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color="#FF6B35"
                  style={{ marginLeft: 'auto' }}
                />
              )}
            </View>
            <Text className="text-gray-700 leading-relaxed text-sm">{draft.testimonial}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSubmit}
            className="bg-primary rounded-2xl py-4 items-center"
            activeOpacity={0.85}
          >
            <Text className="text-white font-bold text-base">Publier ce témoignage</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );

  // ── Step Done ──
  const renderStepDone = () => (
    <View className="flex-1 items-center justify-center px-6">
      <Text style={{ fontSize: 80 }} className="mb-6">
        🎌
      </Text>
      <Text className="font-bold text-gray-800 text-3xl text-center mb-4">Merci, Marie !</Text>
      <Text className="text-gray-500 text-center text-base leading-relaxed mb-10">
        Votre avis est publié. Il aidera d'autres voyageurs à préparer leur aventure japonaise.
      </Text>

      {/* Score résumé */}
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
            <Text className="font-bold text-gray-800 text-base">
              {NPS_LABEL(draft.npsScore ?? 0)}
            </Text>
            <Text className="text-gray-500 text-sm">NPS · Japon Authentique</Text>
          </View>
        </View>
      </View>

      {/* Suggestion prochain voyage */}
      <View className="bg-orange-50 border border-orange-100 rounded-2xl p-5 w-full mb-8">
        <View className="flex-row items-center mb-2">
          <Ionicons name="sparkles" size={18} color="#FF6B35" />
          <Text className="font-bold text-gray-800 ml-2">Prochaine aventure ?</Text>
        </View>
        <Text className="text-gray-600 text-sm leading-relaxed">
          Basé sur votre amour du Japon, KODY vous suggère :{' '}
          <Text className="font-bold text-primary">Corée du Sud</Text> ou{' '}
          <Text className="font-bold text-primary">Taiwan</Text>. Deux destinations aux saveurs
          asiatiques inoubliables.
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => router.push('/accueil')}
        className="bg-primary rounded-2xl py-4 px-12 items-center shadow-md"
        activeOpacity={0.85}
      >
        <Text className="text-white font-bold text-base">Retour à l'accueil</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* ── Header + Progress ── */}
      <LinearGradient
        colors={['#FF6B35', '#FF8C5A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        className="px-6 pt-4 pb-5"
      >
        <View className="flex-row items-center justify-between mb-4">
          <TouchableOpacity
            onPress={goBack}
            className="w-9 h-9 bg-white/20 rounded-full items-center justify-center"
          >
            <Ionicons
              name={currentStep === 'done' ? 'close' : 'arrow-back'}
              size={20}
              color="white"
            />
          </TouchableOpacity>
          <Text className="text-white font-bold text-base">{STEP_LABELS[currentStep]}</Text>
          <View className="w-9" />
        </View>

        {/* Step progress dots */}
        {currentStep !== 'done' && (
          <View className="flex-row justify-center gap-2">
            {STEPS.slice(0, -1).map((step, idx) => (
              <View
                key={step}
                className={`h-1.5 rounded-full ${idx <= stepIndex ? 'bg-white' : 'bg-white/30'}`}
                style={{ width: idx <= stepIndex ? 24 : 8 }}
              />
            ))}
          </View>
        )}
      </LinearGradient>

      {/* ── Steps Content ── */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {currentStep === 'nps' && renderStepNps()}
        {currentStep === 'ratings' && renderStepRatings()}
        {currentStep === 'testimonial' && renderStepTestimonial()}
        {currentStep === 'ai_reformulate' && renderStepAiReformulate()}
        {currentStep === 'done' && renderStepDone()}
      </ScrollView>
    </SafeAreaView>
  );
}
