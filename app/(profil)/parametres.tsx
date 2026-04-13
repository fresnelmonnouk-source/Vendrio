// ─────────────────────────────────────────────────────────────
// app/(profil)/parametres.tsx — TravelFlow AI V1.0
// Paramètres : notifications, langue, devise, CoPilot
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

// ─── Toggle Row ───────────────────────────────────────────────

const ToggleRow = ({
  icon,
  label,
  sublabel,
  value,
  onToggle,
  color = '#FF6B35',
}: {
  icon: string;
  label: string;
  sublabel?: string;
  value: boolean;
  onToggle: () => void;
  color?: string;
}) => (
  <View className="flex-row items-center py-4 border-b border-gray-50">
    <View
      className="w-9 h-9 rounded-full items-center justify-center mr-3"
      style={{ backgroundColor: color + '18' }}
    >
      <Ionicons name={icon as any} size={18} color={color} />
    </View>
    <View className="flex-1">
      <Text className="font-semibold text-gray-800">{label}</Text>
      {sublabel && <Text className="text-gray-400 text-xs mt-0.5">{sublabel}</Text>}
    </View>
    <Switch
      value={value}
      onValueChange={onToggle}
      trackColor={{ false: '#E5E7EB', true: color }}
      thumbColor="#FFFFFF"
    />
  </View>
);

// ─── Select Row ───────────────────────────────────────────────

const SelectRow = ({
  icon,
  label,
  value,
  onPress,
  color = '#374151',
}: {
  icon: string;
  label: string;
  value: string;
  onPress: () => void;
  color?: string;
}) => (
  <TouchableOpacity
    onPress={onPress}
    className="flex-row items-center py-4 border-b border-gray-50"
    activeOpacity={0.7}
  >
    <View
      className="w-9 h-9 rounded-full items-center justify-center mr-3"
      style={{ backgroundColor: color + '18' }}
    >
      <Ionicons name={icon as any} size={18} color={color} />
    </View>
    <Text className="font-semibold text-gray-800 flex-1">{label}</Text>
    <Text className="text-gray-400 font-medium text-sm mr-2">{value}</Text>
    <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
  </TouchableOpacity>
);

// ─── Section Header ───────────────────────────────────────────

const SectionHeader = ({ label }: { label: string }) => (
  <Text className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-2 px-1">
    {label}
  </Text>
);

// ─── Screen ───────────────────────────────────────────────────

export default function ParametresScreen() {
  const router = useRouter();

  // Notifications
  const [pretripPush, setPretripPush] = useState(true);
  const [pretripEmail, setPretripEmail] = useState(true);
  const [passportAlerts, setPassportAlerts] = useState(true);
  const [posttripReminders, setPosttripReminders] = useState(true);
  const [marketingEmails, setMarketingEmails] = useState(false);

  // Préférences
  const [language] = useState('Français');
  const [currency] = useState('EUR (€)');
  const [copilotName] = useState('KIKO');

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white px-6 pt-4 pb-4 border-b border-gray-100 flex-row items-center">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center mr-4"
        >
          <Ionicons name="arrow-back" size={22} color="#374151" />
        </TouchableOpacity>
        <Text className="font-bold text-gray-800 text-xl">Paramètres</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        <View className="px-4 pt-6 pb-12">
          {/* ── CoPilot ── */}
          <SectionHeader label="Mon CoPilot" />
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 mb-6">
            <SelectRow
              icon="sparkles"
              label="Nom du CoPilot"
              value={copilotName}
              onPress={() => {}}
              color="#7C3AED"
            />
            <SelectRow
              icon="language"
              label="Langue de traduction"
              value="Japonais"
              onPress={() => {}}
              color="#7C3AED"
            />
          </View>

          {/* ── Notifications PreTrip ── */}
          <SectionHeader label="Notifications Avant-Voyage" />
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 mb-6">
            <ToggleRow
              icon="notifications"
              label="Notifications push J-14 à J-1"
              sublabel="Messages de préparation avant le départ"
              value={pretripPush}
              onToggle={() => setPretripPush((v) => !v)}
              color="#FF6B35"
            />
            <ToggleRow
              icon="mail"
              label="Emails de préparation"
              sublabel="Résumé hebdomadaire par email"
              value={pretripEmail}
              onToggle={() => setPretripEmail((v) => !v)}
              color="#FF6B35"
            />
            <ToggleRow
              icon="id-card"
              label="Alertes passeport & visa"
              sublabel="Expiration, renouvellement requis"
              value={passportAlerts}
              onToggle={() => setPassportAlerts((v) => !v)}
              color="#EF4444"
            />
          </View>

          {/* ── Notifications PostTrip ── */}
          <SectionHeader label="Notifications Après-Voyage" />
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 mb-6">
            <ToggleRow
              icon="chatbubble-ellipses"
              label="Rappel avis voyageur"
              sublabel="Invitation à laisser un avis J+2"
              value={posttripReminders}
              onToggle={() => setPosttripReminders((v) => !v)}
              color="#10B981"
            />
            <ToggleRow
              icon="heart"
              label="Suggestions de voyage"
              sublabel="Idées personnalisées J+30"
              value={marketingEmails}
              onToggle={() => setMarketingEmails((v) => !v)}
              color="#F59E0B"
            />
          </View>

          {/* ── Préférences ── */}
          <SectionHeader label="Préférences" />
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 mb-6">
            <SelectRow
              icon="globe-outline"
              label="Langue de l'app"
              value={language}
              onPress={() => {}}
              color="#3B82F6"
            />
            <SelectRow
              icon="wallet-outline"
              label="Devise"
              value={currency}
              onPress={() => {}}
              color="#3B82F6"
            />
          </View>

          {/* ── Données & Confidentialité ── */}
          <SectionHeader label="Données & Confidentialité" />
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 mb-6">
            <TouchableOpacity
              className="flex-row items-center py-4 border-b border-gray-50"
              activeOpacity={0.7}
            >
              <View className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center mr-3">
                <Ionicons name="download-outline" size={18} color="#374151" />
              </View>
              <Text className="font-semibold text-gray-800 flex-1">Exporter mes données</Text>
              <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
            </TouchableOpacity>
            <TouchableOpacity className="flex-row items-center py-4" activeOpacity={0.7}>
              <View className="w-9 h-9 rounded-full bg-red-50 items-center justify-center mr-3">
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </View>
              <Text className="font-semibold text-red-500 flex-1">Supprimer mon compte</Text>
              <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
            </TouchableOpacity>
          </View>

          {/* Version */}
          <Text className="text-gray-400 text-xs text-center">
            TravelFlow AI v1.0 · Build 2026.04
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
