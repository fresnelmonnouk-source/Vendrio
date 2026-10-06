import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, ScrollView, TextInput, ActivityIndicator, Pressable } from 'react-native';
import { Sparkle, MapPin, PaperPlaneRight } from 'phosphor-react-native';
import { Screen, Txt, Alert, BackButton, useTheme } from '../../components/ui';
import { ChatBubble } from '../../components/planning/ChatBubble';
import { OptionChip } from '../../components/planning/OptionChip';
import { BudgetSlider } from '../../components/planning/BudgetSlider';
import { PrimaryCta } from '../../components/planning/PrimaryCta';
import { Redirect, useRouter, useLocalSearchParams, useFocusEffect, type Href } from 'expo-router';
import { claudeService } from '../../services/claude';
import { googlePlacesService, PlaceSuggestion } from '../../services/googlePlacesService';
import { explorerService } from '../../services/explorerService';
import { useProgrammeStore } from '../../stores/programmeStore';

// Brief en 4 étapes (maquette brief) : 1 lieu/dates, 2 centres d'intérêt, 3 budget, 4 génération.
const TOTAL_STEPS = 4;
const INTERESTS = ['Culture', 'Gastronomie', 'Nature', 'Plage', 'Aventure', 'Artisanat', 'Vie nocturne', 'Bien-être'];
const BUDGET_MIN = 500;
const BUDGET_MAX = 8000;
const BUDGET_STEP = 100;
const BUDGET_DEFAULT = 2500;

// --- Traduction des réponses du brief vers le format attendu par claudeService (inchangé) ---

function parseDuree(text: string): string {
  const range = text.match(/du\s+(\d{1,2})\s+au\s+(\d{1,2})/i);
  if (range) {
    const n = Number(range[2]) - Number(range[1]) + 1;
    if (n > 0) return String(n);
  }
  const days = text.match(/(\d{1,3})\s*(jours?|j\b|nuits?)/i);
  if (days) return days[1];
  const weeks = text.match(/(\d{1,2})\s*semaines?/i);
  if (weeks) return String(Number(weeks[1]) * 7);
  return '7';
}

function parseDestination(text: string): string {
  const head = text.split(',')[0].trim();
  const cut = head.replace(/\s+(du|le|pour|en|avec|à|\d).*$/i, '').trim();
  return cut || head || text.trim();
}

function parseComposition(text: string): string | undefined {
  if (/seul|solo/i.test(text)) return 'Seul(e)';
  if (/famille|enfant/i.test(text)) return 'En famille';
  if (/amis|groupe/i.test(text)) return 'Entre amis';
  if (/couple|deux|\b2\b/i.test(text)) return 'En couple';
  return undefined;
}

function budgetBucket(v: number): string {
  if (v < 2000) return '< 2 000€';
  if (v < 4000) return '2 000-4 000€';
  if (v < 7000) return '4 000-7 000€';
  return '+ 7 000€';
}

export default function CreerScreen() {
  const router = useRouter();
  const { c, accent, onAccent } = useTheme();
  const { prefilledDestination, mode } = useLocalSearchParams<{ prefilledDestination?: string; mode?: string }>();
  const scrollViewRef = useRef<ScrollView>(null);
  const setProgramme = useProgrammeStore((s) => s.setProgramme);

  const [answerText, setAnswerText] = useState('');
  const [step1Done, setStep1Done] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [budget, setBudget] = useState(BUDGET_DEFAULT);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);

  // Reset complet à chaque fois que l'écran prend le focus
  useFocusEffect(
    useCallback(() => {
      setAnswerText(prefilledDestination ?? '');
      setStep1Done(false);
      setInterests([]);
      setBudget(BUDGET_DEFAULT);
      setIsGenerating(false);
      setErrorMessage(null);
      setSuggestions([]);
    }, [prefilledDestination]),
  );

  // Scroll to bottom when the conversation grows
  useEffect(() => {
    const t = setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    return () => clearTimeout(t);
  }, [step1Done, isGenerating, errorMessage]);

  // Autocomplétion de destination (étape 1)
  useEffect(() => {
    if (!step1Done && answerText.length >= 3 && !answerText.includes(',')) {
      const timer = setTimeout(async () => {
        setIsSearchingPlaces(true);
        const results = await googlePlacesService.getSuggestions(answerText);
        setSuggestions(results);
        setIsSearchingPlaces(false);
      }, 500);
      return () => clearTimeout(timer);
    }
    setSuggestions([]);
  }, [answerText, step1Done]);

  const submitStep1 = () => {
    if (!answerText.trim()) return;
    setSuggestions([]);
    setStep1Done(true);
  };

  const toggleInterest = (label: string) =>
    setInterests((prev) => (prev.includes(label) ? prev.filter((i) => i !== label) : [...prev, label]));

  const generateProgramme = async () => {
    const text = answerText.trim();
    const answers: Record<string, any> = {
      destination: parseDestination(text),
      duree: parseDuree(text),
      composition: parseComposition(text),
      experience: interests.join(', '),
      budget: budgetBucket(budget),
      contraintes: ['Aucune'],
    };
    setErrorMessage(null);
    setIsGenerating(true);
    const startedAt = Date.now();

    try {
      const result = await claudeService.generateProgramme(answers);
      if (result.data && result.days) {
        setProgramme(result.data, result.days);
        if (answers.destination) {
          explorerService.recordProgramCreation(answers.destination);
        }
        const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        router.replace(
          `/programme/${result.data.id}?genSec=${seconds}&dest=${encodeURIComponent(String(answers.destination))}` as Href,
        );
      } else {
        setIsGenerating(false);
        setErrorMessage(
          result.error === 'timeout'
            ? 'La génération a pris trop de temps. Réessayez : le service est peut-être momentanément surchargé.'
            : result.error === 'quota'
              ? 'Vous avez atteint la limite de générations du jour. Réessayez demain.'
              : 'KIKO ne peut pas composer votre carnet pour le moment. Réessayez dans quelques instants.',
        );
      }
    } catch {
      setIsGenerating(false);
      setErrorMessage('Erreur réseau. Vérifiez votre connexion et réessayez.');
    }
  };

  // Entrée sans choix de mode : on passe d'abord par « Comment préparer ce voyage ? »
  if (!mode && !prefilledDestination) {
    return <Redirect href={'/mode-planification' as Href} />;
  }

  const currentStep = !step1Done ? 1 : interests.length === 0 ? 2 : 3;
  const canGenerate = step1Done && interests.length > 0 && !isGenerating;

  return (
    <Screen keyboard>
      {/* En-tête : retour + pastille KIKO + titre (maquette brief) */}
      <View
        className="flex-row items-center border-b"
        style={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 14, gap: 12, borderBottomColor: c.divider }}
      >
        <BackButton />
        <View
          className="w-[40px] h-[40px] rounded-full items-center justify-center bg-v-accent-tint"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Sparkle size={18} color={accent} weight="fill" />
        </View>
        <View className="flex-1">
          <Txt variant="pageTitle" numberOfLines={1} style={{ fontSize: 16, lineHeight: 22 }}>
            Nouveau carnet
          </Txt>
          <Txt variant="meta" tone="muted">
            KIKO · étape {currentStep} sur {TOTAL_STEPS}
          </Txt>
        </View>
      </View>

      {/* Zone de chat */}
      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ChatBubble isBot text="Où et quand souhaitez-vous partir ?" />

        {!step1Done ? (
          <View className="mb-[10px]">
            <View className="h-[50px] rounded-[14px] bg-v-surface border border-v-outline flex-row items-center pl-[14px] pr-1">
              <TextInput
                className="flex-1 text-v-text"
                style={{ fontFamily: 'Manrope_400Regular', fontSize: 14, paddingVertical: 0 }}
                placeholder="Destination, dates, voyageurs…"
                placeholderTextColor={c.textFaint}
                accessibilityLabel="Où et quand souhaitez-vous partir ?"
                value={answerText}
                onChangeText={setAnswerText}
                returnKeyType="send"
                onSubmitEditing={submitStep1}
              />
              {isSearchingPlaces ? <ActivityIndicator size="small" color={accent} /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Envoyer la réponse"
                accessibilityState={{ disabled: !answerText.trim() }}
                disabled={!answerText.trim()}
                onPress={submitStep1}
                className={`ml-1 w-[44px] h-[44px] rounded-full items-center justify-center ${answerText.trim() ? 'bg-v-accent active:opacity-80' : 'bg-v-outline'}`}
              >
                <PaperPlaneRight size={18} color={answerText.trim() ? onAccent : c.textFaint} weight="fill" />
              </Pressable>
            </View>

            {suggestions.length > 0 ? (
              <View className="mt-2 bg-v-surface border border-v-border rounded-[20px] overflow-hidden">
                {suggestions.map((item, idx) => (
                  <Pressable
                    key={item.place_id}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.main_text}, ${item.secondary_text}`}
                    className={`min-h-[56px] px-4 py-3 flex-row items-center active:opacity-70 ${idx === suggestions.length - 1 ? '' : 'border-b border-v-border'}`}
                    onPress={() => {
                      setSuggestions([]);
                      setAnswerText(`${item.main_text}, `);
                    }}
                  >
                    <MapPin size={20} color={accent} weight="regular" />
                    <View className="ml-3 flex-1">
                      <Txt variant="rowTitle">{item.main_text}</Txt>
                      <Txt variant="meta" tone="muted">
                        {item.secondary_text}
                      </Txt>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <>
            <ChatBubble isBot={false} text={answerText.trim()} />

            <ChatBubble isBot text="Qu'est-ce qui vous attire le plus ?" />
            <View className="flex-row flex-wrap mb-[2px]">
              {INTERESTS.map((label) => (
                <OptionChip
                  key={label}
                  label={label}
                  selected={interests.includes(label)}
                  onPress={() => toggleInterest(label)}
                />
              ))}
            </View>

            <ChatBubble isBot text="Budget par personne, hors vols ?" />
            <BudgetSlider value={budget} min={BUDGET_MIN} max={BUDGET_MAX} step={BUDGET_STEP} onChange={setBudget} />

            {isGenerating ? (
              <View className="mt-[10px]">
                <ChatBubble
                  isBot
                  busy
                  text={'Parfait ! Je prépare votre programme personnalisé.\nCela prend environ 20 à 30 secondes...'}
                />
              </View>
            ) : null}
            {errorMessage ? <Alert message={errorMessage} className="mt-[10px]" /> : null}
          </>
        )}
      </ScrollView>

      {/* Pied : unique CTA (maquette brief) */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 30 }}>
        <PrimaryCta
          label="Générer mon carnet"
          sparkle
          disabled={!canGenerate}
          loading={isGenerating}
          onPress={generateProgramme}
        />
      </View>
    </Screen>
  );
}
