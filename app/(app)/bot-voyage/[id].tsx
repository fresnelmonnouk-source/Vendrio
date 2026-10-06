// ─────────────────────────────────────────────────────────────
// app/(app)/bot-voyage/[id].tsx — TravelFlow AI V1.0
// Bot voyage conversationnel (Claude claude-sonnet-4-5)
// Contexte injecté : ville du jour, programme, contacts urgence
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Pressable, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import {
  ArrowUp,
  Bus,
  CloudSun,
  CurrencyCircleDollar,
  Flag,
  ForkKnife,
  IdentificationCard,
  ShieldCheck,
  ShoppingCart,
} from 'phosphor-react-native';
import { useCopilotStore } from '../../../stores/copilotStore';
import { Screen, Txt, BackButton, useTheme } from '../../../components/ui';
import { fontFamily } from '../../../constants/theme';
import { ChatBubble } from '../../../components/copilot/ChatBubble';
import { TypingDots } from '../../../components/copilot/TypingDots';
import { dur, kikoSize } from '../../../components/copilot/tokens';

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
  { id: 'transp', Icon: Bus, text: 'Comment aller à Fushimi Inari ?', query: 'Comment aller à Fushimi Inari ?' },
  { id: 'food', Icon: ForkKnife, text: 'Où manger du ramen ce soir ?', query: 'Où manger du ramen ce soir ?' },
  { id: 'money', Icon: CurrencyCircleDollar, text: 'Où changer des devises ?', query: 'Où changer des euros en Yens ?' },
  { id: 'alert', Icon: ShieldCheck, text: 'Numéros d\'urgence', query: 'Numéros d\'urgence au Japon ?' },
  { id: 'weather', Icon: CloudSun, text: 'Météo & Activités', query: 'Que faire s\'il pleut demain ?' },
  { id: 'shopping', Icon: ShoppingCart, text: 'Horaires magasins', query: 'Les supermarchés ferment à quelle heure ?' },
];

// ─── Réponses de base (Fallback) ──────────────────────────────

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

// ─── Screen ───────────────────────────────────────────────────

export default function BotVoyageScreen() {
  const { id, q } = useLocalSearchParams<{ id: string; q?: string }>();
  const scrollRef = useRef<ScrollView>(null);
  const { botName } = useCopilotStore();
  const { c, accent } = useTheme();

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

    // Version production : appel Edge Function bot-voyage → Claude API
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

  // Question pré-remplie depuis les suggestions de l'accueil KIKO (envoyée une seule fois)
  const initialQuerySent = useRef(false);
  useEffect(() => {
    if (q && !initialQuerySent.current) {
      initialQuerySent.current = true;
      sendMessage(String(q));
    }
  }, [q]);

  const handleQuickQuestion = (item: typeof QUICK_QUESTIONS[0]) => {
    sendMessage(item.query);
  };

  const canSend = !!inputText.trim() && !isTyping;

  // Raccourcis d'urgence (maquette) : envoient une question au bot
  const shortcuts = [
    { key: 'urg', label: 'Urgences', query: "Numéros d'urgence au Japon ?" },
    { key: 'amb', label: 'Ambassade', query: "Comment contacter l'ambassade de France au Japon ?", Icon: Flag },
    { key: 'pap', label: 'Perte papiers', query: "J'ai perdu mes papiers, que faire ?", Icon: IdentificationCard },
  ] as const;

  return (
    <Screen>
      {/* ── En-tête ── */}
      <View className="flex-row items-center px-4 pt-3 pb-3 border-b border-v-border">
        <BackButton />
        <View className="flex-1 ml-3">
          <Txt variant="cardTitle" accessibilityRole="header">
            Assistance 24/7
          </Txt>
          <Txt variant="meta" tone="muted" numberOfLines={1}>
            {`${botName} · position : ${botContext.villeActuelle}`}
          </Txt>
        </View>
      </View>

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        {/* ── Raccourcis d'urgence ── */}
        <View className="flex-row px-4 pt-4" style={{ gap: 8 }}>
          {shortcuts.map((s) => {
            const urgent = s.key === 'urg';
            return (
              <Pressable
                key={s.key}
                accessibilityRole="button"
                accessibilityLabel={urgent ? 'Urgences, numéro 119' : s.label}
                disabled={isTyping}
                onPress={() => sendMessage(s.query)}
                className={`flex-1 min-h-[62px] rounded-[16px] border items-center justify-center px-2 active:opacity-70 ${
                  urgent ? 'bg-v-danger-bg border-v-danger' : 'bg-v-surface border-v-border'
                } ${isTyping ? 'opacity-50' : ''}`}
              >
                {urgent ? (
                  <Txt variant="cardTitle" tone="danger">
                    119
                  </Txt>
                ) : (
                  'Icon' in s && <s.Icon size={20} color={c.text} weight="regular" />
                )}
                <Txt variant="chip" tone={urgent ? 'danger' : 'text'} className={urgent ? '' : 'mt-1'} numberOfLines={1}>
                  {s.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>

        {/* ── Messages ── */}
        <ScrollView
          ref={scrollRef}
          className="flex-1 px-4 pt-4"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((msg) => (
            <Animated.View key={msg.id} entering={FadeInDown.duration(dur.base)}>
              <ChatBubble
                side={msg.role === 'user' ? 'send' : 'recv'}
                text={msg.content}
                isError={msg.isError}
              />
            </Animated.View>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <View className="items-start mb-3">
              <View
                className="bg-v-surface border border-v-border px-4 py-4"
                style={{ borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomRightRadius: 20, borderBottomLeftRadius: 6 }}
              >
                <TypingDots label={`${botName} est en train d'écrire`} />
              </View>
            </View>
          )}

          <View className="h-4" />
        </ScrollView>

        {/* ── Questions rapides ── */}
        {messages.length <= 2 && (
          <View className="pb-2">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16 }}
              keyboardShouldPersistTaps="handled"
            >
              {QUICK_QUESTIONS.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={item.text}
                  onPress={() => handleQuickQuestion(item)}
                  className="min-h-[44px] flex-row items-center rounded-full border border-v-outline px-4 mr-2 active:opacity-70"
                >
                  <item.Icon size={16} color={accent} weight="regular" />
                  <Txt variant="chip" tone="strong" className="ml-2">
                    {item.text}
                  </Txt>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ── Champ de saisie ── */}
        <View className="flex-row items-end px-4 pt-2 pb-2" style={{ gap: 12 }}>
          <View
            className="flex-1 rounded-[26px] bg-v-surface border border-v-border px-5 justify-center"
            style={{ minHeight: kikoSize.sendButton }}
          >
            <TextInput
              accessibilityLabel="Décrivez votre problème"
              placeholder="Décrivez votre problème…"
              placeholderTextColor={c.textFaint}
              value={inputText}
              onChangeText={setInputText}
              multiline
              returnKeyType="send"
              onSubmitEditing={() => sendMessage(inputText)}
              className="text-v-text"
              style={{ fontFamily: fontFamily.medium, fontSize: 15, maxHeight: 112, paddingVertical: 14 }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Envoyer le message"
            accessibilityState={{ disabled: !canSend }}
            onPress={() => sendMessage(inputText)}
            disabled={!canSend}
            style={{ width: kikoSize.sendButton, height: kikoSize.sendButton, borderRadius: kikoSize.sendButton / 2 }}
            className={`bg-v-accent items-center justify-center ${canSend ? 'active:opacity-80' : 'opacity-50'}`}
          >
            <ArrowUp size={22} color="#0E0F12" weight="bold" />
          </Pressable>
        </View>

        {/* Disclaimer */}
        <Txt variant="meta" tone="faint" className="text-center px-6 pb-3">
          IA · Les informations peuvent être imprécises. Vérifiez toujours les sources officielles.
        </Txt>
      </KeyboardAvoidingView>
    </Screen>
  );
}
