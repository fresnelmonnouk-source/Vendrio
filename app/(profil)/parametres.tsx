import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, Modal, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCopilotStore } from '../../stores/copilotStore';
import { useSettingsStore } from '../../stores/settingsStore';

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

// ─── Edit Modal Component ─────────────────────────────────────

const EditModal = ({
  visible,
  title,
  label,
  value,
  onSave,
  onClose,
}: {
  visible: boolean;
  title: string;
  label: string;
  value: string;
  onSave: (val: string) => void;
  onClose: () => void;
}) => {
  const [text, setText] = useState(value);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-center px-6">
        <View className="bg-white rounded-3xl p-6 shadow-2xl">
          <Text className="font-bold text-gray-800 text-xl mb-2">{title}</Text>
          <Text className="text-gray-500 mb-4">{label}</Text>
          <TextInput
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-lg text-gray-800 mb-6"
            value={text}
            onChangeText={setText}
            autoFocus
          />
          <View className="flex-row justify-end">
            <TouchableOpacity onPress={onClose} className="px-4 py-2 mr-2">
              <Text className="text-gray-400 font-bold uppercase text-xs tracking-widest">Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onSave(text)}
              disabled={!text.trim()}
              className="bg-primary rounded-xl px-6 py-2 shadow-sm"
              style={{ opacity: !text.trim() ? 0.6 : 1 }}
            >
              <Text className="text-white font-bold uppercase text-xs tracking-widest">Enregistrer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ─── Screen ───────────────────────────────────────────────────

export default function ParametresScreen() {
  const router = useRouter();
  const { botName, setBotName } = useCopilotStore();
  const { language, currency, setLanguage, setCurrency, isSyncing } = useSettingsStore();

  const [isBotModalVisible, setIsBotModalVisible] = useState(false);

  // Notifications (Local state for demo/UI)
  const [pretripPush, setPretripPush] = useState(true);
  const [pretripEmail, setPretripEmail] = useState(true);
  const [passportAlerts, setPassportAlerts] = useState(true);
  const [posttripReminders, setPosttripReminders] = useState(true);
  const [marketingEmails, setMarketingEmails] = useState(false);

  const [showLangModal, setShowLangModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);

  const LANGUAGES = ['Français', 'English', 'Español', 'Deutsch', 'Italiano', 'Português', '日本語', '中文'];
  const CURRENCIES = ['EUR (€)', 'USD ($)', 'GBP (£)', 'JPY (¥)', 'CHF (Fr)', 'CAD ($)', 'AUD ($)', 'MAD (د.م.)'];

  const handleUpdateBotName = (newName: string) => {
    if (newName) {
      setBotName(newName);
      setIsBotModalVisible(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F5]">
      {/* Header */}
      <View className="bg-white px-6 pt-4 pb-4 border-b border-gray-100 flex-row items-center">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center mr-4"
        >
          <Ionicons name="arrow-back" size={22} color="#374151" />
        </TouchableOpacity>
        <Text className="font-bold text-gray-800 text-xl flex-1">Paramètres</Text>
        {isSyncing && <ActivityIndicator size="small" color="#FF6B35" />}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        <View className="px-4 pt-6 pb-12">
          {/* ── CoPilot ── */}
          <SectionHeader label="Mon CoPilot" />
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 mb-6">
            <SelectRow
              icon="sparkles"
              label="Nom du CoPilot"
              value={botName}
              onPress={() => setIsBotModalVisible(true)}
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
              icon="id-card-outline"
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
              onPress={() => setShowLangModal(true)}
              color="#3B82F6"
            />
            <SelectRow
              icon="wallet-outline"
              label="Devise"
              value={currency}
              onPress={() => setShowCurrencyModal(true)}
              color="#3B82F6"
            />
          </View>

          <Text className="text-gray-400 text-xs text-center">
            Vendrio v1.0 · Build 2026.04
          </Text>
        </View>
      </ScrollView>

      {/* Modal Bot */}
      <EditModal
        visible={isBotModalVisible}
        title="Nom du CoPilot"
        label="Comment souhaitez-vous appeler votre assistant ?"
        value={botName}
        onSave={handleUpdateBotName}
        onClose={() => setIsBotModalVisible(false)}
      />

      {/* Modal Langue */}
      <Modal visible={showLangModal} transparent animationType="fade" onRequestClose={() => setShowLangModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', paddingHorizontal: 24 }}>
          <View style={{ backgroundColor: 'white', borderRadius: 24, padding: 24 }}>
            <Text style={{ fontWeight: 'bold', fontSize: 18, color: '#111827', marginBottom: 16 }}>Langue de l'application</Text>
            {LANGUAGES.map(lang => (
              <TouchableOpacity
                key={lang}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}
                onPress={() => { setLanguage(lang); setShowLangModal(false); }}
              >
                <Text style={{ flex: 1, fontSize: 16, color: '#374151' }}>{lang}</Text>
                {language === lang && <Ionicons name="checkmark" size={20} color="#FF6B35" />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity onPress={() => setShowLangModal(false)} style={{ marginTop: 12, alignItems: 'center' }}>
              <Text style={{ color: '#9CA3AF', fontWeight: 'bold' }}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Devise */}
      <Modal visible={showCurrencyModal} transparent animationType="fade" onRequestClose={() => setShowCurrencyModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', paddingHorizontal: 24 }}>
          <View style={{ backgroundColor: 'white', borderRadius: 24, padding: 24 }}>
            <Text style={{ fontWeight: 'bold', fontSize: 18, color: '#111827', marginBottom: 16 }}>Devise</Text>
            {CURRENCIES.map(curr => (
              <TouchableOpacity
                key={curr}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}
                onPress={() => { setCurrency(curr); setShowCurrencyModal(false); }}
              >
                <Text style={{ flex: 1, fontSize: 16, color: '#374151' }}>{curr}</Text>
                {currency === curr && <Ionicons name="checkmark" size={20} color="#FF6B35" />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity onPress={() => setShowCurrencyModal(false)} style={{ marginTop: 12, alignItems: 'center' }}>
              <Text style={{ color: '#9CA3AF', fontWeight: 'bold' }}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
