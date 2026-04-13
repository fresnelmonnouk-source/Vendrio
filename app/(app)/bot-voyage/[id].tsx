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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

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
  '🚌 Comment aller à Fushimi Inari ?',
  '🍜 Où manger du ramen ce soir ?',
  '💱 Où changer des euros en Yens ?',
  "🏥 Numéros d'urgence au Japon ?",
  "🌧️ Que faire s'il pleut demain ?",
  '🛒 Les supermarchés ferment à quelle heure ?',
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

const MessageBubble = ({ message }: { message: ChatMessage }) => {
  const isUser = message.role === 'user';
  const time = new Date(message.timestamp).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View className={`flex-row mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {/* Avatar bot */}
      {!isUser && (
        <View className="w-8 h-8 rounded-full bg-orange-500 items-center justify-center mr-2 mt-1 self-end">
          <Text className="text-white font-bold text-xs">AI</Text>
        </View>
      )}

      <View className={`max-w-[78%]`}>
        {/* Bubble */}
        <View
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? 'bg-primary rounded-tr-sm'
              : message.isError
                ? 'bg-red-50 border border-red-200'
                : 'bg-white border border-gray-100 shadow-sm rounded-tl-sm'
          }`}
        >
          <Text
            className={`text-sm leading-relaxed ${
              isUser ? 'text-white' : message.isError ? 'text-red-700' : 'text-gray-800'
            }`}
          >
            {message.content}
          </Text>
        </View>

        {/* Timestamp */}
        <Text className={`text-xs text-gray-400 mt-1 ${isUser ? 'text-right' : 'text-left'} px-1`}>
          {time}
        </Text>
      </View>

      {/* Avatar user */}
      {isUser && (
        <View className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center ml-2 mt-1 self-end">
          <Ionicons name="person" size={16} color="#6B7280" />
        </View>
      )}
    </View>
  );
};

// ─── Screen ───────────────────────────────────────────────────

export default function BotVoyageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);

  const botContext: BotContext = {
    destination: 'Japon',
    villeActuelle: 'Kyoto',
    jourNumero: 3,
    programmeResume: 'Jour 3 · Kyoto — Fushimi Inari, Gion, Nishiki Market',
    contactsUrgence: [
      { label: 'Ambulance', numero: '119' },
      { label: 'Police', numero: '110' },
    ],
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      role: 'assistant',
      content: BOT_RESPONSES[''],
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

  const handleQuickQuestion = (question: string) => {
    // Strip emoji prefix
    const cleanQuestion = question.replace(/^[^\s]+\s/, '');
    sendMessage(cleanQuestion);
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* ── Header ── */}
      <LinearGradient
        colors={['#FF6B35', '#FF8C5A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        className="px-4 pt-3 pb-4"
      >
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-9 h-9 bg-white/20 rounded-full items-center justify-center mr-3"
          >
            <Ionicons name="arrow-back" size={20} color="white" />
          </TouchableOpacity>

          {/* Bot Info */}
          <View className="w-10 h-10 bg-white/20 rounded-full items-center justify-center mr-3">
            <Text className="text-white font-bold">AI</Text>
          </View>
          <View className="flex-1">
            <Text className="text-white font-bold text-base">Assistant Voyage</Text>
            <View className="flex-row items-center">
              <View className="w-2 h-2 bg-green-400 rounded-full mr-1.5" />
              <Text className="text-white/80 text-xs font-medium">
                {botContext.villeActuelle} · Jour {botContext.jourNumero}
              </Text>
            </View>
          </View>

          {/* Contacts urgence */}
          <TouchableOpacity className="w-9 h-9 bg-white/20 rounded-full items-center justify-center">
            <Ionicons name="medical" size={18} color="white" />
          </TouchableOpacity>
        </View>

        {/* Contexte du jour */}
        <View className="mt-3 bg-white/20 rounded-xl px-3 py-2">
          <Text className="text-white/90 text-xs font-medium">📍 {botContext.programmeResume}</Text>
        </View>
      </LinearGradient>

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
            <MessageBubble key={msg.id} message={msg} />
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <View className="flex-row mb-4 justify-start">
              <View className="w-8 h-8 rounded-full bg-orange-500 items-center justify-center mr-2 self-end">
                <Text className="text-white font-bold text-xs">AI</Text>
              </View>
              <View className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-5 py-4">
                <View className="flex-row items-center gap-1">
                  <View className="w-2 h-2 bg-gray-400 rounded-full" />
                  <View className="w-2 h-2 bg-gray-300 rounded-full" />
                  <View className="w-2 h-2 bg-gray-200 rounded-full" />
                </View>
              </View>
            </View>
          )}

          <View className="h-4" />
        </ScrollView>

        {/* ── Quick Questions ── */}
        {messages.length <= 2 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="px-4 py-2 border-t border-gray-100 bg-white"
            contentContainerStyle={{ paddingRight: 16 }}
          >
            {QUICK_QUESTIONS.map((q, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => handleQuickQuestion(q)}
                className="bg-orange-50 border border-orange-200 rounded-full px-4 py-2 mr-2"
                activeOpacity={0.7}
              >
                <Text className="text-primary font-medium text-sm whitespace-nowrap">{q}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* ── Input Bar ── */}
        <View className="px-4 py-3 bg-white border-t border-gray-100">
          <View className="flex-row items-end bg-gray-100 rounded-2xl px-4 py-2">
            <TextInput
              className="flex-1 text-gray-800 text-sm max-h-28 pt-1"
              placeholder="Posez une question sur votre voyage…"
              placeholderTextColor="#9CA3AF"
              value={inputText}
              onChangeText={setInputText}
              multiline
              returnKeyType="send"
              onSubmitEditing={() => sendMessage(inputText)}
              style={{ minHeight: 36 }}
            />
            <TouchableOpacity
              onPress={() => sendMessage(inputText)}
              disabled={!inputText.trim() || isTyping}
              className={`w-9 h-9 rounded-full items-center justify-center ml-2 ${
                inputText.trim() && !isTyping ? 'bg-primary' : 'bg-gray-300'
              }`}
            >
              <Ionicons name="send" size={16} color="white" style={{ marginLeft: 2 }} />
            </TouchableOpacity>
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
