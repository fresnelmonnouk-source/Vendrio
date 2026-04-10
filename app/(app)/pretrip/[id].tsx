// ─────────────────────────────────────────────────────────────
// app/(app)/pretrip/[id].tsx — TravelFlow AI V1.0
// Écran PreTrip : messages J-14 à J-1, checklist départ
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { PretripMessage, PretripCategory } from '../../../types/notification';

// ─── Mock PreTrip Messages ────────────────────────────────────

const MOCK_PRETRIP_MESSAGES: PretripMessage[] = [
  {
    id: 'pt-1',
    voyageId: 'v-1',
    userId: 'user-test',
    daysBeforeDeparture: 14,
    title: '🌸 J-14 · Vos préparatifs commencent !',
    content: "C'est le bon moment pour vérifier votre passeport et commencer à rassembler vos documents. Le Japon vous attend dans 2 semaines !",
    category: 'checklist',
    isRead: true,
    sentAt: '2026-05-29T08:00:00.000Z',
  },
  {
    id: 'pt-2',
    voyageId: 'v-1',
    userId: 'user-test',
    daysBeforeDeparture: 10,
    title: '💴 J-10 · Pensez au Yen',
    content: 'Le Japon est encore largement une société cash. Prévoyez 30 000 à 50 000 Yens en espèces (200-330€). Commandez votre change en ligne pour avoir le meilleur taux.',
    category: 'argent',
    isRead: true,
    sentAt: '2026-06-02T08:00:00.000Z',
  },
  {
    id: 'pt-3',
    voyageId: 'v-1',
    userId: 'user-test',
    daysBeforeDeparture: 7,
    title: '🧳 J-7 · La grande valise',
    content: "L'heure de sortir la valise ! N'oubliez pas l'adaptateur de prise japonaise (Type A) et de légers vêtements pour la mi-juin. Les supermarchés japonais ont tout ce dont vous aurez besoin.",
    category: 'packing',
    isRead: false,
    sentAt: '2026-06-05T08:00:00.000Z',
  },
  {
    id: 'pt-4',
    voyageId: 'v-1',
    userId: 'user-test',
    daysBeforeDeparture: 3,
    title: '🚌 J-3 · Votre transfert aéroport',
    content: 'Pensez à confirmer comment vous allez à Charles de Gaulle. Le RER B part toutes les 10-15 min. Prévoyez au moins 3h avant l\'embarquement.',
    category: 'transport',
    isRead: false,
    sentAt: '2026-06-09T08:00:00.000Z',
  },
  {
    id: 'pt-5',
    voyageId: 'v-1',
    userId: 'user-test',
    daysBeforeDeparture: 1,
    title: '✈️ J-1 · Dernière nuit avant le décollage !',
    content: "Tout est prêt ? Faites les dernières vérifications : documents dans le sac cabine, téléphone chargé, KIKO activé. Demain, l'aventure commence. Bon voyage, Marie ! 🎌",
    category: 'motivation',
    isRead: false,
    sentAt: '2026-06-11T08:00:00.000Z',
  },
];

// ─── Category Config ──────────────────────────────────────────

const CATEGORY_CONFIG: Record<PretripCategory, { icon: string; color: string; bg: string; label: string }> = {
  checklist:   { icon: 'checkbox',              color: '#FF6B35', bg: '#FFF3EE', label: 'Checklist' },
  meteo:       { icon: 'partly-sunny',          color: '#F59E0B', bg: '#FFFBEB', label: 'Météo' },
  packing:     { icon: 'bag',                   color: '#8B5CF6', bg: '#F5F3FF', label: 'Bagages' },
  transport:   { icon: 'bus',                   color: '#3B82F6', bg: '#EEF2FF', label: 'Transport' },
  sante:       { icon: 'medkit',                color: '#EF4444', bg: '#FEF2F2', label: 'Santé' },
  argent:      { icon: 'wallet',                color: '#10B981', bg: '#ECFDF5', label: 'Argent' },
  culture:     { icon: 'globe',                 color: '#0891B2', bg: '#ECFEFF', label: 'Culture' },
  motivation:  { icon: 'rocket',                color: '#FF6B35', bg: '#FFF3EE', label: 'Motivation' },
};

// ─── Sub-components ───────────────────────────────────────────

const MessageCard = ({
  message,
  onPress,
}: {
  message: PretripMessage;
  onPress: () => void;
}) => {
  const config = CATEGORY_CONFIG[message.category] ?? CATEGORY_CONFIG.checklist;
  const jLabel = `J-${message.daysBeforeDeparture}`;

  return (
    <TouchableOpacity
      onPress={onPress}
      className={`bg-white rounded-2xl p-4 mb-3 border ${message.isRead ? 'border-gray-100' : 'border-orange-200'} shadow-sm`}
      activeOpacity={0.8}
    >
      {/* Badge J-X + Non lu */}
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-2">
          <View className="bg-gray-100 px-2 py-1 rounded-full">
            <Text className="text-gray-600 font-bold text-xs">{jLabel}</Text>
          </View>
          <View style={{ backgroundColor: config.bg }} className="px-2 py-1 rounded-full flex-row items-center">
            <Ionicons name={config.icon as any} size={12} color={config.color} />
            <Text style={{ color: config.color }} className="font-bold text-xs ml-1">{config.label}</Text>
          </View>
        </View>
        {!message.isRead && (
          <View className="w-2.5 h-2.5 rounded-full bg-primary" />
        )}
      </View>

      {/* Titre */}
      <Text className="font-bold text-gray-800 text-base mb-1.5">{message.title}</Text>

      {/* Contenu tronqué */}
      <Text className="text-gray-500 text-sm leading-relaxed" numberOfLines={2}>
        {message.content}
      </Text>
    </TouchableOpacity>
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
  { id: 'c1',  label: 'Passeport dans le sac cabine',     isDone: true,  category: 'docs' },
  { id: 'c2',  label: 'Billet d\'avion imprimé + mobile', isDone: true,  category: 'docs' },
  { id: 'c3',  label: 'Assurance voyage Chapka',          isDone: false, category: 'docs' },
  { id: 'c4',  label: 'Yens (30 000 min) en liquide',     isDone: false, category: 'docs' },
  { id: 'c5',  label: 'KIKO activé sur TravelFlow',       isDone: false, category: 'digital' },
  { id: 'c6',  label: 'Programme hors ligne téléchargé',  isDone: true,  category: 'digital' },
  { id: 'c7',  label: 'Téléphone + batterie externe',     isDone: false, category: 'packing' },
  { id: 'c8',  label: 'Adaptateur prise Japon (Type A)',  isDone: false, category: 'packing' },
];

const CHECKLIST_CATEGORY_LABELS: Record<string, string> = {
  docs: '📋 Documents & argent',
  digital: '📱 Digital',
  packing: '🧳 Bagages',
  health: '💊 Santé',
};

// ─── Screen ───────────────────────────────────────────────────

export default function PretripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [messages, setMessages] = useState<PretripMessage[]>(MOCK_PRETRIP_MESSAGES);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(DEPARTURE_CHECKLIST);
  const [expandedMessage, setExpandedMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'messages' | 'checklist'>('messages');

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const doneCount = checklist.filter((c) => c.isDone).length;
  const progress = Math.round((doneCount / checklist.length) * 100);

  const handleMessagePress = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
    );
    setExpandedMessage(expandedMessage === messageId ? null : messageId);
  };

  const toggleChecklistItem = (itemId: string) => {
    setChecklist((prev) =>
      prev.map((c) => (c.id === itemId ? { ...c, isDone: !c.isDone } : c))
    );
  };

  // Grouped checklist
  const checklistGroups = DEPARTURE_CHECKLIST.reduce<Record<string, ChecklistItem[]>>(
    (acc, item) => {
      const cat = item.category;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(checklist.find((c) => c.id === item.id) ?? item);
      return acc;
    },
    {}
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* ── Header ── */}
      <LinearGradient
        colors={['#FF6B35', '#FF8C5A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="px-6 pt-4 pb-6"
      >
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 bg-white/20 rounded-full items-center justify-center mb-4"
        >
          <Ionicons name="arrow-back" size={22} color="white" />
        </TouchableOpacity>

        <Text className="text-white font-bold text-2xl mb-1">Avant le départ</Text>
        <Text className="text-white/80 font-medium">Japon Authentique · J-23</Text>

        {/* Stats bar */}
        <View className="flex-row mt-4 gap-3">
          <View className="flex-1 bg-white/20 rounded-xl p-3 items-center">
            <Text className="text-white font-bold text-xl">{unreadCount}</Text>
            <Text className="text-white/80 text-xs font-medium">Non lus</Text>
          </View>
          <View className="flex-1 bg-white/20 rounded-xl p-3 items-center">
            <Text className="text-white font-bold text-xl">{messages.length}</Text>
            <Text className="text-white/80 text-xs font-medium">Messages</Text>
          </View>
          <View className="flex-1 bg-white/20 rounded-xl p-3 items-center">
            <Text className="text-white font-bold text-xl">{progress}%</Text>
            <Text className="text-white/80 text-xs font-medium">Checklist</Text>
          </View>
        </View>
      </LinearGradient>

      {/* ── Tabs ── */}
      <View className="flex-row bg-white shadow-sm">
        <TouchableOpacity
          className={`flex-1 py-4 items-center border-b-2 ${activeTab === 'messages' ? 'border-primary' : 'border-transparent'}`}
          onPress={() => setActiveTab('messages')}
        >
          <View className="flex-row items-center gap-2">
            <Ionicons
              name="mail"
              size={18}
              color={activeTab === 'messages' ? '#FF6B35' : '#9CA3AF'}
            />
            <Text className={`font-bold ${activeTab === 'messages' ? 'text-primary' : 'text-gray-400'}`}>
              Messages
            </Text>
            {unreadCount > 0 && (
              <View className="bg-primary w-5 h-5 rounded-full items-center justify-center">
                <Text className="text-white font-bold text-xs">{unreadCount}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-4 items-center border-b-2 ${activeTab === 'checklist' ? 'border-primary' : 'border-transparent'}`}
          onPress={() => setActiveTab('checklist')}
        >
          <View className="flex-row items-center gap-2">
            <Ionicons
              name="checkbox"
              size={18}
              color={activeTab === 'checklist' ? '#FF6B35' : '#9CA3AF'}
            />
            <Text className={`font-bold ${activeTab === 'checklist' ? 'text-primary' : 'text-gray-400'}`}>
              Checklist
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* ── Content ── */}
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {activeTab === 'messages' ? (
          <View className="px-4 pt-4 pb-12">
            {unreadCount === 0 && (
              <View className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4 flex-row items-center">
                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                <Text className="text-green-700 font-medium ml-2 flex-1">
                  Tous les messages lus. Vous êtes prêt !
                </Text>
              </View>
            )}

            {messages.map((msg) => (
              <View key={msg.id}>
                <MessageCard
                  message={msg}
                  onPress={() => handleMessagePress(msg.id)}
                />
                {/* Message expanded */}
                {expandedMessage === msg.id && (
                  <View className="bg-orange-50 border border-orange-100 rounded-2xl p-4 mb-3 -mt-1">
                    <Text className="text-gray-700 leading-relaxed text-sm">
                      {msg.content}
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        ) : (
          <View className="px-4 pt-4 pb-12">
            {/* Progress bar */}
            <View className="bg-white rounded-2xl p-4 mb-4 shadow-sm border border-gray-100">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="font-bold text-gray-800">Progression</Text>
                <Text className="font-bold text-primary">{doneCount}/{checklist.length}</Text>
              </View>
              <View className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <View
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </View>
              {progress === 100 && (
                <Text className="text-green-600 font-bold text-center mt-3">
                  🎉 Tout est prêt pour le décollage !
                </Text>
              )}
            </View>

            {/* Groups */}
            {Object.entries(checklistGroups).map(([category, items]) => (
              <View key={category} className="mb-4">
                <Text className="font-bold text-gray-600 text-xs uppercase tracking-widest mb-2 px-1">
                  {CHECKLIST_CATEGORY_LABELS[category] ?? category}
                </Text>
                <View className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  {items.map((item, idx) => (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => toggleChecklistItem(item.id)}
                      className={`flex-row items-center p-4 ${idx < items.length - 1 ? 'border-b border-gray-50' : ''}`}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={item.isDone ? 'checkbox' : 'square-outline'}
                        size={24}
                        color={item.isDone ? '#FF6B35' : '#D1D5DB'}
                      />
                      <Text
                        className={`ml-3 font-medium flex-1 ${item.isDone ? 'line-through text-gray-400' : 'text-gray-800'}`}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
