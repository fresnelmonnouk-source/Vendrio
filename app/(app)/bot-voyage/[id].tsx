// ─────────────────────────────────────────────────────────────
// app/(app)/bot-voyage/[id].tsx — Vendrio
// « Assistance 24/7 » : bot voyage conversationnel
// ─────────────────────────────────────────────────────────────

import { useLocalSearchParams } from 'expo-router';
import { ArrowUp, FirstAidKit, Flag, IdentificationCard } from 'phosphor-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { TypingDots } from '../../../components/copilot/TypingDots';
import { dur, kikoSize } from '../../../components/copilot/tokens';
import {
  AssistBubble,
  AssistOption,
  type AssistOptionData,
} from '../../../components/trip/AssistBubble';
import { Screen, Txt, BackButton, useTheme } from '../../../components/ui';
import { fontFamily } from '../../../constants/theme';
import { supabase } from '../../../services/supabase';
import { useCopilotStore } from '../../../stores/copilotStore';

// ─── Types ────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isError?: boolean;
  /** Cartes d'options affichées sous la bulle (ex. deux alternatives de transport). */
  options?: AssistOptionData[];
}

// ─── Réponses de base (fallback tant que l'Edge Function bot-voyage n'est pas branchée) ──

const getBotResponse = (message: string, destination: string): string => {
  const lower = message.toLowerCase();
  const where = destination ? ` à ${destination}` : '';
  if (lower.includes('urgence') || lower.includes('ambulance') || lower.includes('police')) {
    return `En cas d'urgence${where}, appelez les secours locaux depuis n'importe quel téléphone. Si vous ne connaissez pas le numéro, le 112 fonctionne dans de nombreux pays. Prévenez ensuite votre ambassade si besoin.`;
  }
  if (lower.includes('ambassade')) {
    return `Je peux vous aider à retrouver les coordonnées de votre ambassade${where}. Précisez votre nationalité et je vous indique les démarches.`;
  }
  if (lower.includes('papiers') || lower.includes('perdu') || lower.includes('volé')) {
    return 'Déclarez la perte ou le vol au commissariat le plus proche, puis contactez votre ambassade pour obtenir un laissez-passer. Gardez une copie numérique de vos documents dans votre wallet de voyage.';
  }
  return `Bonne question. Je vérifie votre programme${where} et je reviens vers vous. Pouvez-vous préciser votre demande ?`;
};

// ─── Screen ───────────────────────────────────────────────────

export default function BotVoyageScreen() {
  const { id, q } = useLocalSearchParams<{ id: string; q?: string }>();
  const scrollRef = useRef<ScrollView>(null);
  const { botName } = useCopilotStore();
  const { c, onAccent } = useTheme();

  const [destination, setDestination] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      role: 'assistant',
      content: `Bonjour, je suis ${botName}, votre assistant de voyage. Comment puis-je vous aider ?`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase
      .from('voyages')
      .select('destination')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.destination) setDestination(data.destination);
      });
  }, [id]);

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
        const botMsg: ChatMessage = {
          id: 'b-' + Date.now(),
          role: 'assistant',
          content: getBotResponse(text, destination),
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

  const canSend = !!inputText.trim() && !isTyping;

  // Raccourcis d'urgence (maquette) : envoient une question au bot
  const shortcuts = [
    {
      key: 'urg',
      label: 'Urgences',
      query: "Quels sont les numéros d'urgence ?",
      Icon: FirstAidKit,
    },
    { key: 'amb', label: 'Ambassade', query: 'Comment contacter mon ambassade ?', Icon: Flag },
    {
      key: 'pap',
      label: 'Perte papiers',
      query: "J'ai perdu mes papiers, que faire ?",
      Icon: IdentificationCard,
    },
  ] as const;

  return (
    <Screen>
      {/* ── En-tête ── */}
      <View
        className="flex-row items-center px-[18px] pt-2 pb-[14px] border-b"
        style={{ gap: 12, borderBottomColor: c.divider }}
      >
        <BackButton />
        <View className="flex-1">
          <Txt
            variant="cardTitle"
            accessibilityRole="header"
            style={{ fontSize: 16, lineHeight: 21 }}
          >
            Assistance 24/7
          </Txt>
          <Txt variant="meta" tone="muted" numberOfLines={1}>
            {destination ? `${botName} · ${destination}` : botName}
          </Txt>
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* ── Raccourcis d'urgence ── */}
        <View className="flex-row px-4 pt-3" style={{ gap: 8 }}>
          {shortcuts.map((s) => {
            const urgent = s.key === 'urg';
            return (
              <Pressable
                key={s.key}
                accessibilityRole="button"
                accessibilityLabel={s.label}
                disabled={isTyping}
                onPress={() => sendMessage(s.query)}
                className={`flex-1 min-h-[44px] rounded-[16px] items-center justify-center px-2 py-3 active:opacity-70 ${
                  urgent ? 'bg-v-danger-bg' : 'bg-v-surface'
                } ${isTyping ? 'opacity-50' : ''}`}
                style={{ gap: 4 }}
              >
                <s.Icon size={16} color={urgent ? c.dangerText : c.text} weight="regular" />
                <Txt
                  variant="chip"
                  tone={urgent ? 'danger' : 'text'}
                  style={{ fontSize: 12 }}
                  numberOfLines={1}
                >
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
              <AssistBubble
                side={msg.role === 'user' ? 'send' : 'recv'}
                text={msg.content}
                isError={msg.isError}
              />
              {msg.options?.map((o) => (
                <AssistOption key={o.title} option={o} />
              ))}
            </Animated.View>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <View className="items-start mb-3">
              <View
                className="bg-v-surface border border-v-border px-4 py-4"
                style={{
                  borderTopLeftRadius: 20,
                  borderTopRightRadius: 20,
                  borderBottomRightRadius: 20,
                  borderBottomLeftRadius: 6,
                }}
              >
                <TypingDots label={`${botName} est en train d'écrire`} />
              </View>
            </View>
          )}

          <View className="h-4" />
        </ScrollView>

        {/* ── Champ de saisie ── */}
        <View className="flex-row items-end px-4 pt-3 pb-[30px]" style={{ gap: 10 }}>
          <View
            className="flex-1 rounded-[26px] bg-v-surface border border-v-border px-[18px] justify-center"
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
              style={{
                fontFamily: fontFamily.medium,
                fontSize: 14,
                maxHeight: 112,
                paddingVertical: 14,
              }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Envoyer le message"
            accessibilityState={{ disabled: !canSend }}
            onPress={() => sendMessage(inputText)}
            disabled={!canSend}
            style={{
              width: kikoSize.sendButton,
              height: kikoSize.sendButton,
              borderRadius: kikoSize.sendButton / 2,
            }}
            className={`bg-v-accent items-center justify-center ${canSend ? 'active:opacity-80' : 'opacity-50'}`}
          >
            <ArrowUp size={18} color={onAccent} weight="regular" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
