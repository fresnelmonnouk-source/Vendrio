// ─────────────────────────────────────────────────────────────
// app/(app)/pretrip/[id].tsx — TravelFlow AI V1.0
// Écran PreTrip : messages J-14 à J-1, checklist départ
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import {
  ListChecks, CloudSun, Suitcase, Bus, FirstAidKit, Wallet, Globe, RocketLaunch, CheckCircle,
} from 'phosphor-react-native';
import type { Icon } from 'phosphor-react-native';
import { PretripMessage, PretripCategory } from '../../../types/notification';
import { Screen, Txt, BackButton, useTheme } from '../../../components/ui';
import { CheckRow } from '../../../components/trip/CheckRow';
import { Segmented } from '../../../components/trip/Segmented';

// En V1, les messages PreTrip sont générés par n8n ou vides au démarrage
const MOCK_PRETRIP_MESSAGES: PretripMessage[] = [];

// Checklist par défaut pour la démo V1 si aucune n'est trouvée
const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: 'c1', label: 'Passeport dans le sac cabine', isDone: false, category: 'docs' },
  { id: 'c2', label: "Billet d'avion prêt", isDone: false, category: 'docs' },
  { id: 'c5', label: 'KIKO activé sur Vendrio', isDone: false, category: 'digital' },
];

// ─── Category Config ──────────────────────────────────────────

const CATEGORY_CONFIG: Record<PretripCategory, { icon: Icon; label: string }> = {
  checklist: { icon: ListChecks, label: 'Checklist' },
  meteo: { icon: CloudSun, label: 'Météo' },
  packing: { icon: Suitcase, label: 'Bagages' },
  transport: { icon: Bus, label: 'Transport' },
  sante: { icon: FirstAidKit, label: 'Santé' },
  argent: { icon: Wallet, label: 'Argent' },
  culture: { icon: Globe, label: 'Culture' },
  motivation: { icon: RocketLaunch, label: 'Motivation' },
};

// ─── Sub-components ───────────────────────────────────────────

const MessageCard = ({ message, onPress }: { message: PretripMessage; onPress: () => void }) => {
  const { accent } = useTheme();
  const config = CATEGORY_CONFIG[message.category] ?? CATEGORY_CONFIG.checklist;
  const CatIcon = config.icon;
  const jLabel = `J-${message.daysBeforeDeparture}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${message.title}, ${jLabel}, ${config.label}${message.isRead ? '' : ', non lu'}`}
      onPress={onPress}
      className={`bg-v-surface rounded-[20px] p-4 mb-3 border active:opacity-80 ${message.isRead ? 'border-v-border' : 'border-v-accent'}`}
    >
      {/* Badge J-X + catégorie + non lu */}
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <View className="bg-v-border px-2 py-1 rounded-full">
            <Txt variant="badge" tone="muted">{jLabel}</Txt>
          </View>
          <View className="bg-v-accent-tint px-2 py-1 rounded-full flex-row items-center">
            <CatIcon size={12} color={accent} weight="bold" />
            <Txt variant="badge" tone="accent" className="ml-1">
              {config.label}
            </Txt>
          </View>
        </View>
        {!message.isRead && <View className="w-[10px] h-[10px] rounded-full bg-v-accent" />}
      </View>

      <Txt variant="rowTitle" className="mb-1">{message.title}</Txt>
      <Txt variant="bodySm" tone="muted" numberOfLines={2}>
        {message.content}
      </Txt>
    </Pressable>
  );
};

// ─── Checklist départ ─────────────────────────────────────────

interface ChecklistItem {
  id: string;
  label: string;
  isDone: boolean;
  category: 'docs' | 'health' | 'packing' | 'digital';
}

const DEPARTURE_CHECKLIST: ChecklistItem[] = [
  { id: 'c1', label: 'Passeport dans le sac cabine', isDone: true, category: 'docs' },
  { id: 'c2', label: "Billet d'avion imprimé + mobile", isDone: true, category: 'docs' },
  { id: 'c3', label: 'Assurance voyage Chapka', isDone: false, category: 'docs' },
  { id: 'c4', label: 'Yens (30 000 min) en liquide', isDone: false, category: 'docs' },
  { id: 'c5', label: 'KIKO activé sur TravelFlow', isDone: false, category: 'digital' },
  { id: 'c6', label: 'Programme hors ligne téléchargé', isDone: true, category: 'digital' },
  { id: 'c7', label: 'Téléphone + batterie externe', isDone: false, category: 'packing' },
  { id: 'c8', label: 'Adaptateur prise Japon (Type A)', isDone: false, category: 'packing' },
];

const CHECKLIST_CATEGORY_LABELS: Record<string, string> = {
  docs: 'Documents & argent',
  digital: 'Digital',
  packing: 'Bagages',
  health: 'Santé',
};

// ─── Screen ───────────────────────────────────────────────────

export default function PretripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { accent } = useTheme();

  const [messages, setMessages] = useState<PretripMessage[]>(MOCK_PRETRIP_MESSAGES);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(DEFAULT_CHECKLIST);
  const [expandedMessage, setExpandedMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'messages' | 'checklist'>('messages');

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const doneCount = checklist.filter((c) => c.isDone).length;
  const progress = Math.round((doneCount / checklist.length) * 100);

  const handleMessagePress = (messageId: string) => {
    setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m)));
    setExpandedMessage(expandedMessage === messageId ? null : messageId);
  };

  const toggleChecklistItem = (itemId: string) => {
    setChecklist((prev) => prev.map((c) => (c.id === itemId ? { ...c, isDone: !c.isDone } : c)));
  };

  // Grouped checklist
  const checklistGroups = DEFAULT_CHECKLIST.reduce<Record<string, ChecklistItem[]>>(
    (acc, item) => {
      const cat = item.category;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(checklist.find((c) => c.id === item.id) ?? item);
      return acc;
    },
    {},
  );

  const stats = [
    { value: String(unreadCount), label: 'Non lus' },
    { value: String(messages.length), label: 'Messages' },
    { value: `${progress} %`, label: 'Checklist' },
  ];

  return (
    <Screen>
      {/* ── Header ── */}
      <View className="px-4 pt-4 pb-3">
        <View className="flex-row items-center">
          <BackButton />
          <View className="ml-4 flex-1">
            <Txt variant="pageTitle" accessibilityRole="header">
              Avant le départ
            </Txt>
            <Txt variant="bodySm" tone="muted">
              Japon Authentique · J-23
            </Txt>
          </View>
        </View>

        {/* Stats */}
        <View className="flex-row mt-4" style={{ gap: 8 }}>
          {stats.map((s) => (
            <View
              key={s.label}
              accessible
              accessibilityLabel={`${s.label} : ${s.value}`}
              className="flex-1 bg-v-surface border border-v-border rounded-[16px] px-3 py-3"
            >
              <Txt variant="cardTitle">{s.value}</Txt>
              <Txt variant="meta" tone="muted">
                {s.label}
              </Txt>
            </View>
          ))}
        </View>

        <Segmented
          className="mt-4"
          items={[
            { key: 'messages', label: 'Messages', badge: unreadCount || undefined },
            { key: 'checklist', label: 'Checklist' },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />
      </View>

      {/* ── Content ── */}
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {activeTab === 'messages' ? (
          <View className="px-4 pt-2 pb-12">
            {unreadCount === 0 && (
              <View className="bg-v-accent-tint border border-v-accent rounded-[16px] px-4 py-3 mb-4 flex-row items-center">
                <CheckCircle size={20} color={accent} weight="fill" />
                <Txt variant="label" className="ml-2 flex-1">
                  Tous les messages lus. Vous êtes prêt !
                </Txt>
              </View>
            )}

            {messages.map((msg) => (
              <View key={msg.id}>
                <MessageCard message={msg} onPress={() => handleMessagePress(msg.id)} />
                {/* Message expanded */}
                {expandedMessage === msg.id && (
                  <View className="bg-v-accent-tint border border-v-border rounded-[20px] p-4 mb-3 -mt-1">
                    <Txt variant="bodySm">{msg.content}</Txt>
                  </View>
                )}
              </View>
            ))}
          </View>
        ) : (
          <View className="px-4 pt-2 pb-12">
            {/* Progress bar */}
            <View className="bg-v-surface rounded-[20px] p-4 mb-5 border border-v-border">
              <View className="flex-row items-center justify-between mb-3">
                <Txt variant="rowTitle">
                  {doneCount} sur {checklist.length} terminées
                </Txt>
                <Txt variant="label" tone="accent">
                  {progress} %
                </Txt>
              </View>
              <View
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 100, now: progress }}
                className="h-[8px] bg-v-outline rounded-full overflow-hidden"
              >
                <View className="h-full bg-v-accent rounded-full" style={{ width: `${progress}%` }} />
              </View>
              {progress === 100 && (
                <Txt variant="label" tone="accent" className="text-center mt-3">
                  Tout est prêt pour le décollage !
                </Txt>
              )}
            </View>

            {/* Groups */}
            {Object.entries(checklistGroups).map(([category, items]) => (
              <View key={category} className="mb-4">
                <Txt variant="section" tone="faint" className="mb-3 px-1" accessibilityRole="header">
                  {CHECKLIST_CATEGORY_LABELS[category] ?? category}
                </Txt>
                <View style={{ gap: 8 }}>
                  {items.map((item) => (
                    <CheckRow
                      key={item.id}
                      label={item.label}
                      done={item.isDone}
                      onPress={() => toggleChecklistItem(item.id)}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
