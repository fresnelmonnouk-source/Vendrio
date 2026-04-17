// ─────────────────────────────────────────────────────────────
// app/(app)/bot-voyage/[id].tsx — TravelFlow AI V1.0
// Bot voyage conversationnel (Claude claude-sonnet-4-5)
// Contexte injecté : ville du jour, programme, contacts urgence
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCopilotStore } from '../../stores/copilotStore';

// ─── Types ────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isError?: boolean;
}

interface BotContext {
  destination: string;
  villeActuelle: string;
  jourNumero: number;
  programmeResume: string;
  contactsUrgence: Array<{ label: string; numero: string }>;
}

// ─── Quick Questions ──────────────────────────────────────────

const QUICK_QUESTIONS = [
  { id: 'transp', icon: 'bus-outline', text: 'Comment aller à Fushimi Inari ?', query: 'Comment aller à Fushimi Inari ?' },
  { id: 'food', icon: 'restaurant-outline', text: 'Où manger du ramen ce soir ?', query: 'Où manger du ramen ce soir ?' },
  { id: 'money', icon: 'cash-outline', text: 'Où changer des devises ?', query: 'Où changer des euros en Yens ?' },
  { id: 'alert', icon: 'shield-checkmark-outline', text: 'Numéros d\'urgence', query: 'Numéros d\'urgence au Japon ?' },
  { id: 'weather', icon: 'cloud-sunny-outline', text: 'Météo & Activités', query: 'Que faire s\'il pleut demain ?' },
  { id: 'shopping', icon: 'cart-outline', text: 'Horaires magasins', query: 'Les supermarchés ferment à quelle heure ?' },
];

// ─── Mock bot responses ───────────────────────────────────────

const BOT_RESPONSES: Record<string, string> = {
  '': 'Bonjour Marie ! Je suis votre assistant de voyage pour le Japon. Je connais votre programme jour par jour. Que puis-je faire pour vous ? 😊',
  transport:
    "Pour aller à Fushimi Inari depuis Kyoto Station, prenez la ligne JR Nara (direction Nara) jusqu'à Inari Station (2 min, 150¥). Trains toutes les 15 minutes environ. Le sanctuaire est à 5 min à pied. 🚃",
  ramen:
    "Ce soir à Kyoto, je vous recommande **Ippudo Kyoto** (Kawaramachi, ouvert jusqu'à 23h) pour un tonkotsu classique, ou **Menya Inoichi** pour un bouillon dashi de Kyoto plus délicat. Budget : 900-1 200¥ par personne. 🍜",
  urgence:
    "Numéros d'urgence au Japon :\n\n🚑 Ambulance : **119**\n🚒 Pompiers : **119**\n👮 Police : **110**\n🌐 Assistance tourisme : **+81-3-3201-3331** (EN/FR)\n\nCes numéros sont gratuits depuis n'importe quel téléphone. 📱",
  default:
    'Bonne question ! Au Japon, je vous conseille de chercher un konbini (7-Eleven, Lawson) — il y en a partout et ils peuvent vous aider pour beaucoup de choses. Votre programme du jour est en cours de chargement. Des infos plus précises ? 🗾',
};

const getBotResponse = (message: string): string => {
  const lower = message.toLowerCase();
  if (
    lower.includes('inari') ||
    lower.includes('transport') ||
    lower.includes('aller') ||
    lower.includes('comment')
  ) {
    return BOT_RESPONSES.transport;
  }
  if (
    lower.includes('ramen') ||
    lower.includes('manger') ||
    lower.includes('restaurant') ||
    lower.includes('dîner')
  ) {
    return BOT_RESPONSES.ramen;
  }
  if (
    lower.includes('urgence') ||
    lower.includes('urgences') ||
    lower.includes('ambulance') ||
    lower.includes('police')
  ) {
    return BOT_RESPONSES.urgence;
  }
  return BOT_RESPONSES.default;
};

// ─── Message Bubble ───────────────────────────────────────────

const MessageBubble = ({ message, botName }: { message: ChatMessage; botName: string }) => {
  const isUser = message.role === 'user';
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(10)).current;

  const time = new Date(message.timestamp).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}
      className={`flex-row mb-5 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {/* Avatar AI */}
      {!isUser && (
        <View className="mr-3 mt-1 shadow-sm">
          <LinearGradient
            colors={['#7C3AED', '#5B21B6']}
            className="w-10 h-10 rounded-2xl items-center justify-center"
          >
            <Ionicons name="sparkles" size={18} color="white" />
          </LinearGradient>
        </View>
      )}

      <View className={`max-w-[82%]`}>
        {/* Nom de l'expéditeur */}
        {!isUser && (
          <Text className="text-[10px] font-bold text-violet-600 uppercase tracking-widest mb-1 ml-1">
            {botName}
          </Text>
        )}

        {/* Bubble */}
        <View
          className={`rounded-3xl px-5 py-4 ${
            isUser
              ? 'bg-white border border-gray-100 shadow-sm rounded-tr-none'
              : message.isError
                ? 'bg-red-50 border border-red-200'
                : 'bg-violet-50 border border-violet-100/50 shadow-sm rounded-tl-none'
          }`}
        >
          <Text
            className={`text-[15px] leading-relaxed ${
              isUser ? 'text-gray-800' : message.isError ? 'text-red-700' : 'text-violet-900'
            }`}
          >
            {message.content}
          </Text>
        </View>

        {/* Timestamp */}
        <View className={`flex-row items-center mt-1.5 px-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
          <Text className="text-[10px] text-gray-400 font-medium">
            {time}
          </Text>
          {isUser && (
             <Ionicons name="checkmark-done" size={12} color="#10B981" style={{ marginLeft: 4 }} />
          )}
        </View>
      </View>

      {/* Avatar User */}
      {isUser && (
        <View className="ml-3 mt-1 shadow-sm">
          <View className="w-10 h-10 rounded-2xl bg-orange-50 items-center justify-center border border-orange-100">
            <Ionicons name="person" size={20} color="#FF6B35" />
          </View>
        </View>
      )}
    </Animated.View>
  );
};

// ─── Screen ───────────────────────────────────────────────────

export default function BotVoyageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const { botName } = useCopilotStore();

  const botContext: BotContext = {
    destination: 'Japon',
    villeActuelle: 'Kyoto',
    jourNumero: 3,
    programmeResume: 'Kyoto — Fushimi Inari, Gion, Marché Nishiki',
    contactsUrgence: [
      { label: 'Ambulance', numero: '119' },
      { label: 'Police', numero: '110' },
    ],
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      role: 'assistant',
      content: `Bonjour Marie ! Je suis ${botName}, votre assistant personnel. Je connais parfaitement votre programme Jour 3 à Kyoto. Comment puis-je vous aider ? ✨`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Auto-scroll to bottom
  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages, isTyping]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: 'u-' + Date.now(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    // Simulated response delay (En prod: appel Edge Function bot-voyage → Claude API)
    setTimeout(
      () => {
        const responseText = getBotResponse(text);
        const botMsg: ChatMessage = {
          id: 'b-' + Date.now(),
          role: 'assistant',
          content: responseText,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsTyping(false);
      },
      1200 + Math.random() * 800,
    );
  };

  const handleQuickQuestion = (item: typeof QUICK_QUESTIONS[0]) => {
    sendMessage(item.query);
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* ── Header Premium ── */}
      <View className="shadow-sm z-10">
        <LinearGradient
          colors={['#1A0533', '#4C1D95']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="px-6 pt-2 pb-6 rounded-b-[40px]"
        >
          <View className="flex-row items-center justify-between mb-4">
            <TouchableOpacity
              onPress={() => router.back()}
              className="w-10 h-10 bg-white/10 rounded-2xl items-center justify-center"
            >
              <Ionicons name="chevron-back" size={24} color="white" />
            </TouchableOpacity>

            <View className="items-center">
              <Text className="text-white font-bold text-lg tracking-tight">{botName}</Text>
              <View className="flex-row items-center mt-1">
                <View className="w-2 h-2 bg-green-400 rounded-full mr-2 shadow-sm shadow-green-400" />
                <Text className="text-white/60 text-[10px] font-bold uppercase tracking-widest">En ligne</Text>
              </View>
            </View>

            <TouchableOpacity className="w-10 h-10 bg-white/10 rounded-2xl items-center justify-center">
              <Ionicons name="medical-outline" size={22} color="#F87171" />
            </TouchableOpacity>
          </View>

          {/* Context Card Glassmorphism */}
          <View className="bg-white/10 border border-white/20 rounded-3xl p-4 flex-row items-center">
            <View className="w-10 h-10 bg-primary/20 rounded-xl items-center justify-center mr-4">
              <Ionicons name="location" size={20} color="#FF6B35" />
            </View>
            <View className="flex-1">
              <Text className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Itinéraire Actuel</Text>
              <Text className="text-white font-medium text-sm mt-0.5" numberOfLines={1}>
                Jour {botContext.jourNumero} · {botContext.programmeResume}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="white" opacity={0.3} />
          </View>
        </LinearGradient>
      </View>

      {/* ── Chat Area ── */}
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          className="flex-1 px-4 pt-4"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} botName={botName} />
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <View className="flex-row mb-6 justify-start">
              <View className="mr-3 mt-1 shadow-sm">
                <LinearGradient
                  colors={['#7C3AED', '#5B21B6']}
                  className="w-10 h-10 rounded-2xl items-center justify-center"
                >
                  <Ionicons name="sparkles" size={18} color="white" />
                </LinearGradient>
              </View>
              <View className="bg-violet-50 border border-violet-100/50 shadow-sm rounded-3xl rounded-tl-none px-6 py-4">
                <View className="flex-row items-center gap-1.5">
                  <Animated.View className="w-2 h-2 bg-violet-400 rounded-full" />
                  <Animated.View className="w-2 h-2 bg-violet-300 rounded-full" />
                  <Animated.View className="w-2 h-2 bg-violet-200 rounded-full" />
                </View>
              </View>
            </View>
          )}

          <View className="h-4" />
        </ScrollView>

        {/* ── Quick Help Cards ── */}
        {messages.length <= 2 && (
          <View className="py-2 bg-white">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="px-6"
              contentContainerStyle={{ paddingRight: 32 }}
            >
              {QUICK_QUESTIONS.map((q) => (
                <TouchableOpacity
                  key={q.id}
                  onPress={() => handleQuickQuestion(q)}
                  className="bg-white border border-gray-100 shadow-sm rounded-3xl px-5 py-4 mr-3 flex-row items-center"
                  activeOpacity={0.8}
                >
                  <View className="bg-orange-50 w-8 h-8 rounded-xl items-center justify-center mr-3">
                    <Ionicons name={q.icon as any} size={16} color="#FF6B35" />
                  </View>
                  <Text className="text-gray-700 font-bold text-xs tracking-tight">{q.text}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ── Floating Input Bar ── */}
        <View className="px-6 py-4 bg-white">
          <View className="flex-row items-end bg-gray-50 border border-gray-100 rounded-[30px] px-5 py-3 shadow-sm">
            <TextInput
              className="flex-1 text-gray-800 text-[15px] max-h-28 pt-1"
              placeholder="Écrivez votre message..."
              placeholderTextColor="#9CA3AF"
              value={inputText}
              onChangeText={setInputText}
              multiline
              returnKeyType="send"
              onSubmitEditing={() => sendMessage(inputText)}
              style={{ minHeight: 24 }}
            />
            <TouchableOpacity
              onPress={() => sendMessage(inputText)}
              disabled={!inputText.trim() || isTyping}
              className={`w-10 h-10 rounded-2xl items-center justify-center ml-2 shadow-sm ${
                inputText.trim() && !isTyping ? 'bg-[#7C3AED]' : 'bg-gray-200'
              }`}
            >
              <Ionicons name="arrow-up" size={20} color="white" />
            </TouchableOpacity>
          </View>
        </View>

          {/* Disclaimer */}
          <Text className="text-gray-400 text-xs text-center mt-2">
            IA · Les informations peuvent être imprécises. Vérifiez toujours les sources
            officielles.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
