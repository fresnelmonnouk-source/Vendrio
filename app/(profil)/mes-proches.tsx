import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { passportService, TravelCompanion } from '../../services/passportService';

type Relationship = 'spouse' | 'child' | 'other';

const RELATIONSHIP_CONFIG: Record<Relationship, { label: string; icon: string; color: string; bg: string; consent: string }> = {
  spouse: {
    label:   'Conjoint(e)',
    icon:    'heart',
    color:   '#EC4899',
    bg:      '#FDF2F8',
    consent: 'Je certifie avoir obtenu le consentement explicite de mon conjoint(e) pour enregistrer ses données personnelles dans cette application (RGPD).',
  },
  child: {
    label:   'Enfant',
    icon:    'happy',
    color:   '#3B82F6',
    bg:      '#EFF6FF',
    consent: 'Je certifie être le représentant légal de cet enfant et autorise l\'enregistrement de ses informations personnelles dans cette application.',
  },
  other: {
    label:   'Autre proche',
    icon:    'people',
    color:   '#8B5CF6',
    bg:      '#F5F3FF',
    consent: 'Je certifie avoir obtenu le consentement explicite de cette personne pour enregistrer ses données personnelles.',
  },
};

function CompanionCard({ companion, onDelete }: { companion: TravelCompanion; onDelete: () => void }) {
  const cfg = RELATIONSHIP_CONFIG[companion.relationship];
  return (
    <View className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-3 flex-row items-center">
      <View
        className="w-12 h-12 rounded-full items-center justify-center mr-4"
        style={{ backgroundColor: cfg.bg }}
      >
        <Ionicons name={cfg.icon as any} size={22} color={cfg.color} />
      </View>
      <View className="flex-1">
        <Text className="font-bold text-gray-900 text-base">
          {companion.firstName} {companion.lastName}
        </Text>
        <Text className="text-gray-500 text-sm mt-0.5">
          {cfg.label}
          {companion.gender ? ` · ${companion.gender}` : ''}
          {companion.dateOfBirth ? ` · né(e) le ${companion.dateOfBirth}` : ''}
        </Text>
        <View className="flex-row items-center mt-1">
          <Ionicons name="shield-checkmark-outline" size={12} color="#22C55E" />
          <Text className="text-green-600 text-xs ml-1">Consentement enregistré</Text>
        </View>
      </View>
      <TouchableOpacity
        className="p-2 ml-2"
        onPress={onDelete}
      >
        <Ionicons name="trash-outline" size={20} color="#9CA3AF" />
      </TouchableOpacity>
    </View>
  );
}

export default function MesProchesScreen() {
  const router = useRouter();
  const [companions, setCompanions] = useState<TravelCompanion[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [saving, setSaving]         = useState(false);

  // Formulaire
  const [newFirst, setNewFirst]   = useState('');
  const [newLast, setNewLast]     = useState('');
  const [newDob, setNewDob]       = useState('');
  const [newRel, setNewRel]       = useState<Relationship>('child');
  const [newGender, setNewGender] = useState<'M' | 'F' | 'X'>('X');
  const [consented, setConsented] = useState(false);

  useEffect(() => { loadCompanions(); }, []);

  const loadCompanions = async () => {
    setLoading(true);
    const { data, error } = await passportService.getCompanions();
    if (!error && data) setCompanions(data);
    setLoading(false);
  };

  const handleDateInput = (text: string) => {
    const digits = text.replace(/[^0-9]/g, '');
    let formatted = digits;
    if (digits.length >= 3 && digits.length <= 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    } else if (digits.length >= 5) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
    }
    setNewDob(formatted);
  };

  const parseDobToIso = (input: string): string | null => {
    const d = input.replace(/[^0-9]/g, '');
    if (d.length !== 8) return null;
    return `${d.slice(4, 8)}-${d.slice(2, 4)}-${d.slice(0, 2)}`;
  };

  const handleAdd = async () => {
    if (!newFirst.trim() || !newLast.trim()) {
      Alert.alert('Champs manquants', 'Prénom et nom sont obligatoires.');
      return;
    }
    if (!consented) {
      Alert.alert('Consentement requis', 'Vous devez accepter la déclaration de consentement.');
      return;
    }

    setSaving(true);
    const { data, error } = await passportService.addCompanion({
      relationship: newRel,
      firstName:    newFirst.trim(),
      lastName:     newLast.trim(),
      dateOfBirth:  parseDobToIso(newDob) ?? undefined,
      gender:       newGender,
      consentText:  RELATIONSHIP_CONFIG[newRel].consent,
    });
    setSaving(false);

    if (error) {
      Alert.alert('Erreur', error);
      return;
    }

    if (data) setCompanions((prev) => [...prev, data]);
    setShowModal(false);
    resetForm();
  };

  const handleDelete = (companion: TravelCompanion) => {
    Alert.alert(
      'Supprimer ce proche ?',
      `Les données de ${companion.firstName} ${companion.lastName} et ses passeports associés seront supprimés définitivement.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            await passportService.removeCompanion(companion.id);
            setCompanions((prev) => prev.filter((c) => c.id !== companion.id));
          },
        },
      ],
    );
  };

  const resetForm = () => {
    setNewFirst('');
    setNewLast('');
    setNewDob('');
    setNewRel('child');
    setNewGender('X');
    setConsented(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-6 py-4 flex-row items-center border-b border-gray-100 bg-white">
        <TouchableOpacity onPress={() => router.back()} className="mr-4 p-1">
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="font-title text-xl font-bold text-gray-900">Mes Proches</Text>
          <Text className="text-gray-500 text-sm">Gérez les profils de votre famille</Text>
        </View>
        <TouchableOpacity
          className="bg-primary w-9 h-9 rounded-full items-center justify-center"
          onPress={() => setShowModal(true)}
        >
          <Ionicons name="add" size={22} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1 px-6"
        contentContainerStyle={{ paddingTop: 24, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator color="#FF6B35" className="mt-16" />
        ) : companions.length === 0 ? (
          <View className="items-center mt-16 px-8">
            <View className="w-20 h-20 bg-orange-50 rounded-full items-center justify-center mb-5">
              <Ionicons name="people-outline" size={36} color="#FF6B35" />
            </View>
            <Text className="font-title text-xl font-bold text-gray-800 mb-2 text-center">
              Aucun proche ajouté
            </Text>
            <Text className="text-gray-500 text-center leading-6 mb-8">
              Ajoutez votre conjoint(e) ou vos enfants pour gérer leurs documents de voyage depuis votre compte.
            </Text>
            <TouchableOpacity
              className="bg-primary px-8 py-3.5 rounded-full"
              onPress={() => setShowModal(true)}
            >
              <Text className="text-white font-bold text-base">Ajouter un proche</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Info RGPD */}
            <View className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-5 flex-row">
              <Ionicons name="shield-checkmark" size={20} color="#3B82F6" />
              <View className="ml-3 flex-1">
                <Text className="text-blue-800 font-bold text-sm mb-1">Vos données sont protégées</Text>
                <Text className="text-blue-600 text-xs leading-4">
                  Conformément au RGPD, vous pouvez supprimer les données d'un proche à tout moment. Elles ne sont jamais partagées avec des tiers.
                </Text>
              </View>
            </View>

            {companions.map((c) => (
              <CompanionCard key={c.id} companion={c} onDelete={() => handleDelete(c)} />
            ))}

            <TouchableOpacity
              className="border-2 border-dashed border-gray-200 rounded-2xl p-4 mt-2 flex-row items-center justify-center"
              onPress={() => setShowModal(true)}
            >
              <Ionicons name="add-circle-outline" size={22} color="#FF6B35" />
              <Text className="text-primary font-bold ml-2">Ajouter un autre proche</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Modal d'ajout */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView className="flex-1 bg-background">
          <View className="px-6 py-4 flex-row items-center border-b border-gray-100">
            <TouchableOpacity onPress={() => { setShowModal(false); resetForm(); }} className="mr-4">
              <Text className="text-gray-500 text-base">Annuler</Text>
            </TouchableOpacity>
            <Text className="flex-1 font-title text-lg font-bold text-gray-900 text-center mr-12">
              Nouveau proche
            </Text>
          </View>

          <ScrollView
            className="flex-1 px-6"
            contentContainerStyle={{ paddingTop: 24, paddingBottom: 48 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Relation */}
            <Text className="text-gray-700 font-bold mb-3">Lien de parenté</Text>
            <View className="flex-row space-x-2 mb-6">
              {(Object.entries(RELATIONSHIP_CONFIG) as [Relationship, any][]).map(([key, val]) => (
                <TouchableOpacity
                  key={key}
                  className={`flex-1 py-3 rounded-2xl border items-center ${newRel === key ? 'border-primary bg-orange-50' : 'border-gray-200 bg-white'}`}
                  onPress={() => { setNewRel(key); setConsented(false); }}
                >
                  <Ionicons name={val.icon as any} size={20} color={newRel === key ? '#FF6B35' : '#9CA3AF'} />
                  <Text className={`text-xs font-bold mt-1 ${newRel === key ? 'text-primary' : 'text-gray-500'}`}>
                    {val.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Genre */}
            <View className="mb-6">
              <Text className="text-gray-700 font-bold mb-2">Genre *</Text>
              <View className="flex-row bg-white border border-gray-200 rounded-2xl overflow-hidden h-[54px]">
                {(['M', 'F', 'X'] as const).map((g) => (
                  <TouchableOpacity
                    key={g}
                    className={`flex-1 items-center justify-center ${newGender === g ? 'bg-primary' : ''}`}
                    onPress={() => setNewGender(g)}
                  >
                    <Text className={`font-bold ${newGender === g ? 'text-white' : 'text-gray-500'}`}>
                      {g}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Prénom & Nom */}
            <View className="flex-row space-x-3 mb-4">
              <View className="flex-1">
                <Text className="text-gray-700 font-bold mb-2">Prénom *</Text>
                <TextInput
                  className="h-[54px] bg-white border border-gray-200 rounded-2xl px-4 text-gray-900"
                  placeholder="Emma"
                  placeholderTextColor="#9CA3AF"
                  value={newFirst}
                  onChangeText={setNewFirst}
                  autoCapitalize="words"
                />
              </View>
              <View className="flex-1">
                <Text className="text-gray-700 font-bold mb-2">Nom *</Text>
                <TextInput
                  className="h-[54px] bg-white border border-gray-200 rounded-2xl px-4 text-gray-900"
                  placeholder="Chen"
                  placeholderTextColor="#9CA3AF"
                  value={newLast}
                  onChangeText={setNewLast}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Date de naissance */}
            <View className="mb-6">
              <Text className="text-gray-700 font-bold mb-2">
                Date de naissance
                <Text className="text-gray-400 font-normal"> (optionnel)</Text>
              </Text>
              <TextInput
                className="h-[54px] bg-white border border-gray-200 rounded-2xl px-4 text-gray-900"
                placeholder="JJ/MM/AAAA"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                maxLength={10}
                value={newDob}
                onChangeText={handleDateInput}
              />
            </View>

            {/* Consentement RGPD */}
            <View className="bg-gray-50 border border-gray-200 rounded-2xl p-4 mb-6">
              <Text className="font-bold text-gray-700 mb-3 text-sm">Déclaration de consentement</Text>
              <TouchableOpacity
                className="flex-row items-start"
                onPress={() => setConsented(!consented)}
              >
                <View className={`w-5 h-5 rounded border-2 mr-3 mt-0.5 items-center justify-center flex-shrink-0 ${consented ? 'bg-primary border-primary' : 'border-gray-300 bg-white'}`}>
                  {consented && <Ionicons name="checkmark" size={12} color="white" />}
                </View>
                <Text className="text-gray-600 text-sm leading-5 flex-1">
                  {RELATIONSHIP_CONFIG[newRel].consent}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              className={`w-full h-[58px] rounded-full items-center justify-center shadow-sm ${(!newFirst || !newLast || !consented || saving) ? 'bg-primary/40' : 'bg-primary'}`}
              onPress={handleAdd}
              disabled={!newFirst || !newLast || !consented || saving}
            >
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-bold text-base">Ajouter {RELATIONSHIP_CONFIG[newRel].label}</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
