import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../services/supabase';

type Relationship = 'spouse' | 'child' | 'other';

interface Companion {
  firstName: string;
  lastName: string;
  dateOfBirth: string; // DD/MM/YYYY saisi
  relationship: Relationship;
}

const RELATIONSHIP_LABELS: Record<Relationship, { label: string; icon: string; consent: string }> = {
  spouse: {
    label: 'Conjoint(e)',
    icon: 'heart-outline',
    consent:
      'Je certifie avoir obtenu le consentement explicite de mon conjoint(e) pour enregistrer ses données personnelles dans cette application.',
  },
  child: {
    label: 'Enfant',
    icon: 'happy-outline',
    consent:
      'Je certifie être le représentant légal de cet enfant et autorise l\'enregistrement de ses données dans cette application.',
  },
  other: {
    label: 'Autre proche',
    icon: 'people-outline',
    consent:
      'Je certifie avoir obtenu le consentement explicite de cette personne pour enregistrer ses données personnelles dans cette application.',
  },
};

export default function RegisterStep2b() {
  const router = useRouter();
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  // Formulaire d'ajout
  const [newFirst, setNewFirst]   = useState('');
  const [newLast, setNewLast]     = useState('');
  const [newDob, setNewDob]       = useState('');
  const [newRel, setNewRel]       = useState<Relationship>('child');
  const [consented, setConsented] = useState(false);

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

  const parseDob = (input: string): string | null => {
    const parts = input.replace(/[^0-9]/g, '');
    if (parts.length !== 8) return null;
    const dd = parts.slice(0, 2);
    const mm = parts.slice(2, 4);
    const yyyy = parts.slice(4, 8);
    const d = new Date(`${yyyy}-${mm}-${dd}`);
    return isNaN(d.getTime()) ? null : `${yyyy}-${mm}-${dd}`;
  };

  const addCompanion = () => {
    if (!newFirst.trim() || !newLast.trim()) {
      alert('Prénom et nom sont obligatoires.');
      return;
    }
    if (!consented) {
      alert('Vous devez accepter la déclaration de consentement avant de continuer.');
      return;
    }
    setCompanions((prev) => [
      ...prev,
      {
        firstName:    newFirst.trim(),
        lastName:     newLast.trim(),
        dateOfBirth:  newDob,
        relationship: newRel,
      },
    ]);
    // Reset formulaire
    setNewFirst('');
    setNewLast('');
    setNewDob('');
    setNewRel('child');
    setConsented(false);
    setAdding(false);
  };

  const removeCompanion = (index: number) => {
    setCompanions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (companions.length === 0) {
      // Aucun proche — passer directement
      router.push('/register/step-3');
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilisateur non connecté');

      const rows = companions.map((c) => ({
        userId:          user.id,
        relationship:    c.relationship,
        firstName:       c.firstName,
        lastName:        c.lastName,
        dateOfBirth:     parseDob(c.dateOfBirth) ?? null,
        consentDeclared: true,
        consentText:     RELATIONSHIP_LABELS[c.relationship].consent,
        consentAt:       new Date().toISOString(),
      }));

      const { error } = await supabase.from('travel_companions').insert(rows);
      if (error) throw error;
    } catch (err: any) {
      console.warn('[RegisterStep2b] Erreur sauvegarde proches:', err.message);
      // Non bloquant : on continue quand même
    } finally {
      setSaving(false);
      router.push('/register/step-3');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1 px-8"
          contentContainerStyle={{ paddingTop: 32, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity className="mb-6 self-start p-2 -ml-2" onPress={() => router.back()}>
            <Text className="text-primary font-bold text-[17px]">← Retour</Text>
          </TouchableOpacity>

          <View className="mb-8">
            <Text className="font-title text-[34px] leading-tight font-bold text-gray-900 mb-2">
              Vos proches
            </Text>
            <Text className="font-body text-gray-500 text-base leading-relaxed">
              Voyagez-vous parfois avec votre conjoint(e) ou vos enfants ? Ajoutez-les maintenant pour gérer leurs documents de voyage facilement.
            </Text>
          </View>

          {/* Bouton passer */}
          {companions.length === 0 && !adding && (
            <TouchableOpacity
              className="self-end mb-4"
              onPress={() => router.push('/register/step-3')}
            >
              <Text className="text-gray-400 font-body text-sm">Passer cette étape →</Text>
            </TouchableOpacity>
          )}

          {/* Liste des proches ajoutés */}
          {companions.map((c, i) => (
            <View key={i} className="bg-white border border-gray-100 rounded-2xl p-4 mb-3 flex-row items-center shadow-sm">
              <View className="w-10 h-10 rounded-full bg-orange-100 items-center justify-center mr-3">
                <Ionicons name={RELATIONSHIP_LABELS[c.relationship].icon as any} size={20} color="#FF6B35" />
              </View>
              <View className="flex-1">
                <Text className="font-bold text-gray-800">{c.firstName} {c.lastName}</Text>
                <Text className="text-gray-500 text-sm">{RELATIONSHIP_LABELS[c.relationship].label}{c.dateOfBirth ? ` · ${c.dateOfBirth}` : ''}</Text>
              </View>
              <TouchableOpacity onPress={() => removeCompanion(i)} className="p-2">
                <Ionicons name="trash-outline" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
          ))}

          {/* Formulaire d'ajout */}
          {adding ? (
            <View className="bg-white border border-gray-200 rounded-2xl p-5 mb-4 shadow-sm">
              <Text className="font-bold text-gray-800 text-lg mb-4">Ajouter un proche</Text>

              {/* Relation */}
              <Text className="text-gray-700 font-bold mb-2">Lien de parenté</Text>
              <View className="flex-row space-x-2 mb-4">
                {(Object.entries(RELATIONSHIP_LABELS) as [Relationship, any][]).map(([key, val]) => (
                  <TouchableOpacity
                    key={key}
                    className={`flex-1 py-2.5 rounded-full border items-center ${newRel === key ? 'bg-primary border-primary' : 'bg-gray-50 border-gray-200'}`}
                    onPress={() => setNewRel(key)}
                  >
                    <Text className={`text-xs font-bold ${newRel === key ? 'text-white' : 'text-gray-600'}`}>
                      {val.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Prénom / Nom */}
              <View className="flex-row space-x-3 mb-4">
                <View className="flex-1">
                  <Text className="text-gray-700 font-bold mb-2">Prénom *</Text>
                  <TextInput
                    className="h-[52px] bg-gray-50 border border-gray-200 rounded-xl px-3 text-gray-900"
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
                    className="h-[52px] bg-gray-50 border border-gray-200 rounded-xl px-3 text-gray-900"
                    placeholder="Chen"
                    placeholderTextColor="#9CA3AF"
                    value={newLast}
                    onChangeText={setNewLast}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              {/* Date de naissance */}
              <View className="mb-4">
                <Text className="text-gray-700 font-bold mb-2">
                  Date de naissance
                  <Text className="text-gray-400 font-normal"> (optionnel)</Text>
                </Text>
                <TextInput
                  className="h-[52px] bg-gray-50 border border-gray-200 rounded-xl px-3 text-gray-900"
                  placeholder="JJ/MM/AAAA"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  maxLength={10}
                  value={newDob}
                  onChangeText={handleDateInput}
                />
              </View>

              {/* Consentement RGPD */}
              <TouchableOpacity
                className="flex-row items-start mb-5"
                onPress={() => setConsented(!consented)}
              >
                <View className={`w-5 h-5 rounded border-2 mr-3 mt-0.5 items-center justify-center flex-shrink-0 ${consented ? 'bg-primary border-primary' : 'border-gray-300'}`}>
                  {consented && <Ionicons name="checkmark" size={12} color="white" />}
                </View>
                <Text className="text-gray-600 text-sm leading-5 flex-1">
                  {RELATIONSHIP_LABELS[newRel].consent}
                </Text>
              </TouchableOpacity>

              <View className="flex-row space-x-3">
                <TouchableOpacity
                  className="flex-1 h-[48px] border border-gray-200 rounded-full items-center justify-center"
                  onPress={() => { setAdding(false); setConsented(false); }}
                >
                  <Text className="text-gray-600 font-bold">Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className={`flex-1 h-[48px] rounded-full items-center justify-center ${(!newFirst || !newLast || !consented) ? 'bg-primary/40' : 'bg-primary'}`}
                  onPress={addCompanion}
                  disabled={!newFirst || !newLast || !consented}
                >
                  <Text className="text-white font-bold">Ajouter</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              className="border-2 border-dashed border-gray-200 rounded-2xl p-4 mb-6 flex-row items-center justify-center"
              onPress={() => setAdding(true)}
            >
              <Ionicons name="add-circle-outline" size={22} color="#FF6B35" />
              <Text className="text-primary font-bold ml-2">Ajouter un proche</Text>
            </TouchableOpacity>
          )}

          {/* Bouton continuer */}
          {!adding && (
            <TouchableOpacity
              className="w-full h-[60px] bg-primary rounded-full items-center justify-center shadow-md active:opacity-80 mt-2"
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-bold text-lg font-body">
                  {companions.length > 0 ? `Continuer avec ${companions.length} proche${companions.length > 1 ? 's' : ''} →` : 'Continuer →'}
                </Text>
              )}
            </TouchableOpacity>
          )}

          <Text className="text-center text-gray-400 text-xs mt-4 leading-5">
            Vous pouvez ajouter ou modifier vos proches à tout moment depuis votre profil.{'\n'}
            Toutes les données sont chiffrées et vous appartiennent (RGPD).
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
