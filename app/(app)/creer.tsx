import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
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
        <View className="flex-row flex-wrap px-6 mt-2 mb-6">
          {question.options?.map((opt) => (
            <TouchableOpacity
              key={opt}
              className="mr-2 mb-2 bg-orange-50 px-4 py-2.5 rounded-full border border-orange-200"
              onPress={() => handleAnswer(opt)}
            >
              <Text className="text-primary font-medium">{opt}</Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    if (question.type === 'multi') {
      return (
        <View className="px-6 mt-2 mb-6">
          <View className="flex-row flex-wrap mb-4">
            {question.options?.map((opt) => {
              const isSelected = multiSelection.includes(opt);
              return (
                <TouchableOpacity
                  key={opt}
                  className={`mr-2 mb-2 px-4 py-2.5 rounded-full border ${isSelected ? 'bg-primary border-primary' : 'bg-gray-50 border-gray-200'}`}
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
                >
                  <Text className={`font-medium ${isSelected ? 'text-white' : 'text-gray-700'}`}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {multiSelection.length > 0 && (
            <TouchableOpacity
              className="bg-primary py-3 rounded-full items-center"
              onPress={() => handleAnswer(multiSelection)}
            >
              <Text className="text-white font-bold">Valider ({multiSelection.length})</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    return null;
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        {/* Header avec progression */}
        <View className="px-6 py-4 flex-row items-center border-b border-gray-100 bg-white z-10">
          <View className="flex-1">
            <Text className="font-bold text-gray-800 text-lg mb-2">Brief IA</Text>
            <View className="h-1 bg-gray-100 rounded-full overflow-hidden">
              <View
                className="h-full bg-primary rounded-full"
                style={{ width: `${(currentStep / QUESTIONS.length) * 100}%` }}
              />
            </View>
          </View>
          <TouchableOpacity className="ml-auto p-2" onPress={() => router.back()}>
            <Ionicons name="close" size={28} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Zone de chat */}
        <ScrollView
          ref={scrollViewRef}
          className="flex-1 bg-gray-50"
          contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg, index) => (
            <View
              key={`${msg.id}-${index}`}
              className={`mb-6 max-w-[85%] ${msg.isBot ? 'self-start' : 'self-end'}`}
            >
              {msg.isBot && index === messages.length - 1 && isGenerating ? (
                <View className="bg-white p-4 rounded-2xl rounded-tl-sm border border-gray-100 shadow-sm flex-row items-center">
                  <View className="mr-3">
                    <ActivityIndicator color="#FF6B35" />
                  </View>
                  <Text className="text-gray-800 leading-6">{msg.text}</Text>
                </View>
              ) : (
                <View
                  className={`p-4 rounded-2xl ${msg.isBot ? 'bg-white rounded-tl-sm border border-gray-100 shadow-sm' : 'bg-primary rounded-tr-sm'}`}
                >
                  <Text
                    className={`${msg.isBot ? 'text-gray-800' : 'text-white font-medium'} leading-6`}
                  >
                    {msg.text}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </ScrollView>

        {/* Zone d'interaction (Chips et Input) */}
        <View className="bg-white border-t border-gray-100 pt-2">
          {/* Suggestions de lieux */}
          {suggestions.length > 0 && (
            <View className="px-6 mb-2">
              <View className="bg-white border border-gray-100 rounded-2xl shadow-lg overflow-hidden">
                {suggestions.map((item, idx) => (
                  <TouchableOpacity
                    key={item.place_id}
                    className={`p-4 flex-row items-center border-b border-gray-50 ${idx === suggestions.length - 1 ? 'border-b-0' : ''}`}
                    onPress={() => handleAnswer(item.description)}
                  >
                    <Ionicons name="location-outline" size={20} color="#FF6B35" />
                    <View className="ml-3">
                      <Text className="font-bold text-gray-800">{item.main_text}</Text>
                      <Text className="text-xs text-gray-500">{item.secondary_text}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {renderOptions()}

          {/* Input manuel */}
          {!isGenerating && (
            <View className="px-6 pb-6 pt-2 flex-row items-center">
              <View className="flex-1 bg-gray-100 rounded-full flex-row items-center px-4 py-2 border border-gray-200">
                <TextInput
                  className="flex-1 text-base py-2 text-gray-800"
                  placeholder="Tapez votre réponse..."
                  placeholderTextColor="#9CA3AF"
                  value={inputText}
                  onChangeText={setInputText}
                  onSubmitEditing={() => {
                    if (inputText.trim()) {
                      handleAnswer(inputText.trim());
                    }
                  }}
                />
                {isSearchingPlaces && <ActivityIndicator size="small" color="#FF6B35" className="mr-2" />}
                <TouchableOpacity className="ml-2">
                  <Ionicons name="mic" size={20} color="#9CA3AF" />
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                className={`ml-3 w-12 h-12 rounded-full items-center justify-center ${inputText.trim() ? 'bg-primary' : 'bg-gray-200'}`}
                disabled={!inputText.trim()}
                onPress={() => {
                  if (inputText.trim()) {
                    handleAnswer(inputText.trim());
                  }
                }}
              >
                <Ionicons name="send" size={18} color="white" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
