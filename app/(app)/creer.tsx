import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, ScrollView, TextInput, ActivityIndicator, Pressable } from 'react-native';
import { X, Sparkle, MapPin, PaperPlaneRight } from 'phosphor-react-native';
import { Screen, Txt, Button, IconButton, useTheme } from '../../components/ui';
import { ChatBubble } from '../../components/planning/ChatBubble';
import { OptionChip } from '../../components/planning/OptionChip';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { claudeService } from '../../services/claude';
import { googlePlacesService, PlaceSuggestion } from '../../services/googlePlacesService';
import { explorerService } from '../../services/explorerService';
import { useProgrammeStore } from '../../stores/programmeStore';

// Types pour les questions
type QuestionType = 'single' | 'multi' | 'text';

interface Question {
  id: number;
  text: string;
  type: QuestionType;
  options?: string[];
  key: string;
}

const QUESTIONS: Question[] = [
  {
    id: 1,
    text: 'Bonjour Marie ! Je suis votre conseiller IA.\nPour commencer — vous partez seul(e), en couple ou en groupe ?',
    type: 'single',
    options: ['Seul(e)', 'En couple', 'En famille', 'Entre amis'],
    key: 'composition',
  },
  {
    id: 2,
    text: "Super choix ! Quel type d'expérience vous attire ?",
    type: 'single',
    options: ['Culture', 'Nature', 'Plage', 'Gastronomie', 'Aventure', 'Tout mélanger'],
    key: 'experience',
  },
  {
    id: 3,
    text: 'Avez-vous une destination en tête ?',
    type: 'text',
    options: ['Japon', 'Bali', 'Pérou', 'Islande', 'Surprenez-moi !'],
    key: 'destination',
  },
  {
    id: 4,
    text: 'Combien de jours environ ?',
    type: 'single',
    options: ['1 semaine', '10 jours', '2 semaines', 'Plus'],
    key: 'duree',
  },
  {
    id: 5,
    text: 'Quel est votre budget approximatif par personne ?',
    type: 'single',
    options: ['< 2 000€', '2 000-4 000€', '4 000-7 000€', '+ 7 000€'],
    key: 'budget',
  },
  {
    id: 6,
    text: 'Des besoins particuliers à prendre en compte ? (Plusieurs choix possibles)',
    type: 'multi',
    options: [
      'Végétarien',
      'Allergie',
      'Mobilité réduite',
      'Anniversaire',
      'Lune de miel',
      'Aucune',
    ],
    key: 'contraintes',
  },
];

interface ChatMessage {
  id: string;
  isBot: boolean;
  text: string;
  questionId?: number;
  selectedOptions?: string[];
}

export default function CreerScreen() {
  const router = useRouter();
  const { c, accent, onAccent } = useTheme();
  const { prefilledDestination } = useLocalSearchParams<{ prefilledDestination: string }>();
  const scrollViewRef = useRef<ScrollView>(null);
  const setProgramme = useProgrammeStore(s => s.setProgramme);

  const [currentStep, setCurrentStep] = useState(1);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'q1', isBot: true, text: QUESTIONS[0].text, questionId: 1 },
  ]);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [inputText, setInputText] = useState('');
  const [multiSelection, setMultiSelection] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // États pour Google Places
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);

  // Reset complet à chaque fois que l'écran prend le focus
  useFocusEffect(
    useCallback(() => {
      setCurrentStep(1);
      setMessages([{ id: 'q1', isBot: true, text: QUESTIONS[0].text, questionId: 1 }]);
      setAnswers({});
      setInputText('');
      setMultiSelection([]);
      setIsGenerating(false);
      setSuggestions([]);
    }, [])
  );

  // Gérer la destination pré-remplie
  useEffect(() => {
    if (prefilledDestination && currentStep === 3) {
      // Simuler une réponse automatique pour la destination
      setTimeout(() => {
        handleAnswer(prefilledDestination);
      }, 1000);
    }
  }, [currentStep, prefilledDestination]);

  // Scroll to bottom when messages change
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages, currentStep]);

  // Autocomplétion de destination (Question 3)
  useEffect(() => {
    const isDestinationQuestion = QUESTIONS[currentStep - 1]?.key === 'destination';
    
    if (isDestinationQuestion && inputText.length >= 3) {
      const fetchSuggestions = async () => {
        setIsSearchingPlaces(true);
        const results = await googlePlacesService.getSuggestions(inputText);
        setSuggestions(results);
        setIsSearchingPlaces(false);
      };

      const timer = setTimeout(fetchSuggestions, 500);
      return () => clearTimeout(timer);
    } else {
      setSuggestions([]);
    }
  }, [inputText, currentStep]);

  const handleAnswer = (answer: string | string[]) => {
    const question = QUESTIONS[currentStep - 1];

    // Enregistrer la réponse
    const newAnswers = { ...answers, [question.key]: answer };
    setAnswers(newAnswers);

    // Ajouter le message utilisateur
    const userText = Array.isArray(answer) ? answer.join(', ') : answer;
    setMessages((prev) => [...prev, { id: `a${currentStep}`, isBot: false, text: userText }]);
    
    // Nettoyer suggestions
    setSuggestions([]);
    setInputText('');

    // Passer à la question suivante ou générer
    if (currentStep < QUESTIONS.length) {
      const nextQuestion = QUESTIONS[currentStep];
      setTimeout(() => {
        setCurrentStep(currentStep + 1);
        setMessages((prev) => [
          ...prev,
          {
            id: `q${currentStep + 1}`,
            isBot: true,
            text: nextQuestion.text,
            questionId: nextQuestion.id,
          },
        ]);
        setMultiSelection([]); // Reset multi selection
      }, 600); // Petit délai pour simuler la réflexion
    } else {
      generateProgramme(newAnswers);
    }
  };

  const generateProgramme = async (finalAnswers: Record<string, any>) => {
    setIsGenerating(true);
    setMessages((prev) => [
      ...prev,
      {
        id: 'generating',
        isBot: true,
        text: 'Parfait ! Je prépare votre programme personnalisé.\nCa prend environ 20–30 secondes...',
      },
    ]);

    // Timeout 65 secondes
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 65_000);

    try {
      const result = await claudeService.generateProgramme(finalAnswers);
      clearTimeout(timeoutId);

      if (result.data && result.days) {
        setProgramme(result.data, result.days);
        const programmeId = result.data.id;
        if (finalAnswers.destination) {
          explorerService.recordProgramCreation(finalAnswers.destination);
        }
        router.replace(`/programme/${programmeId}` as any);
      } else {
        setIsGenerating(false);
        const isTimeout = result.error === 'timeout';
        setMessages((prev) => [
          ...prev,
          {
            id: 'error-serv',
            isBot: true,
            text: isTimeout
              ? 'La génération a pris trop de temps. Réessayez — le service est peut-être momentanément surchargé.'
              : `Erreur : ${result.error || 'Serveur indisponible'}`,
          },
        ]);
        if (isTimeout) {
          setTimeout(() => setMessages(prev => [...prev, {
            id: 'retry-hint', isBot: true,
            text: 'Fermez cette fenêtre et appuyez à nouveau sur "Créer" pour réessayer.',
          }]), 600);
        }
      }
    } catch (error: any) {
      clearTimeout(timeoutId);
      setIsGenerating(false);
      setMessages((prev) => [
        ...prev,
        { id: 'error', isBot: true, text: "Erreur réseau. Vérifiez votre connexion et réessayez." },
      ]);
    }
  };

  const renderOptions = () => {
    const question = QUESTIONS[currentStep - 1];
    if (!question || isGenerating) return null;

    if (question.type === 'single' || question.type === 'text') {
      return (
        <View className="flex-row flex-wrap px-4 pt-2">
          {question.options?.map((opt) => (
            <OptionChip key={opt} label={opt} onPress={() => handleAnswer(opt)} />
          ))}
        </View>
      );
    }

    if (question.type === 'multi') {
      return (
        <View className="px-4 pt-2">
          <View className="flex-row flex-wrap">
            {question.options?.map((opt) => (
              <OptionChip
                key={opt}
                label={opt}
                selected={multiSelection.includes(opt)}
                onPress={() => {
                  if (opt === 'Aucune') {
                    setMultiSelection(['Aucune']);
                  } else {
                    const newSel = multiSelection.includes(opt)
                      ? multiSelection.filter((i) => i !== opt)
                      : [...multiSelection.filter((i) => i !== 'Aucune'), opt];
                    setMultiSelection(newSel);
                  }
                }}
              />
            ))}
          </View>
          {multiSelection.length > 0 && (
            <Button
              label={`Valider (${multiSelection.length})`}
              small
              onPress={() => handleAnswer(multiSelection)}
              className="mt-1 mb-1"
            />
          )}
        </View>
      );
    }

    return null;
  };

  const canSend = !!inputText.trim();
  const submitText = () => {
    if (inputText.trim()) {
      handleAnswer(inputText.trim());
    }
  };

  return (
    <Screen keyboard>
      {/* En-tête : fermer + KIKO · étape n sur N (maquette 27) */}
      <View className="px-4 pt-3 pb-3 flex-row items-center">
        <IconButton accessibilityLabel="Fermer le brief" onPress={() => router.back()}>
          <X size={20} color={c.text} weight="regular" />
        </IconButton>
        <View
          className="ml-3 w-[44px] h-[44px] rounded-full items-center justify-center bg-v-accent-tint"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Sparkle size={20} color={accent} weight="fill" />
        </View>
        <View className="flex-1 ml-3">
          <Txt variant="pageTitle" numberOfLines={1}>
            Nouveau carnet
          </Txt>
          <Txt variant="meta" tone="muted">
            KIKO · étape {currentStep} sur {QUESTIONS.length}
          </Txt>
        </View>
      </View>
      <View
        className="mx-4 h-[4px] rounded-full bg-v-outline overflow-hidden"
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Progression du brief"
        accessibilityValue={{ min: 0, max: QUESTIONS.length, now: currentStep }}
      >
        <View
          className="h-full rounded-full bg-v-accent"
          style={{ width: `${(currentStep / QUESTIONS.length) * 100}%` }}
        />
      </View>

      {/* Zone de chat */}
      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((msg, index) => (
          <ChatBubble
            key={`${msg.id}-${index}`}
            text={msg.text}
            isBot={msg.isBot}
            busy={msg.isBot && index === messages.length - 1 && isGenerating}
          />
        ))}
      </ScrollView>

      {/* Zone d'interaction (puces et saisie) */}
      <View className="border-t border-v-border pt-2">
        {/* Suggestions de lieux */}
        {suggestions.length > 0 && (
          <View className="px-4 mb-2">
            <View className="bg-v-surface border border-v-border rounded-[20px] overflow-hidden">
              {suggestions.map((item, idx) => (
                <Pressable
                  key={item.place_id}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.main_text}, ${item.secondary_text}`}
                  className={`min-h-[56px] px-4 py-3 flex-row items-center active:opacity-70 ${idx === suggestions.length - 1 ? '' : 'border-b border-v-border'}`}
                  onPress={() => handleAnswer(item.description)}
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
          </View>
        )}

        {renderOptions()}

        {/* Saisie libre */}
        {!isGenerating && (
          <View className="px-4 pb-4 pt-2 flex-row items-center">
            <View className="flex-1 h-[52px] rounded-full bg-v-surface border border-v-border flex-row items-center px-5">
              <TextInput
                className="flex-1 text-v-text"
                style={{ fontFamily: 'Manrope_400Regular', fontSize: 15, paddingVertical: 0 }}
                placeholder="Tapez votre réponse..."
                placeholderTextColor={c.textFaint}
                accessibilityLabel="Votre réponse"
                value={inputText}
                onChangeText={setInputText}
                returnKeyType="send"
                onSubmitEditing={submitText}
              />
              {isSearchingPlaces && <ActivityIndicator size="small" color={accent} />}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Envoyer la réponse"
              accessibilityState={{ disabled: !canSend }}
              disabled={!canSend}
              onPress={submitText}
              className={`ml-3 w-[52px] h-[52px] rounded-full items-center justify-center ${canSend ? 'bg-v-accent active:opacity-80' : 'bg-v-outline'}`}
            >
              <PaperPlaneRight size={20} color={canSend ? onAccent : c.textFaint} weight="fill" />
            </Pressable>
          </View>
        )}
      </View>
    </Screen>
  );
}
