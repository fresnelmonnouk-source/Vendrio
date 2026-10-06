import { Baby, Check, Heart, Plus, ShieldCheck, Trash, UsersThree } from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedModalRoot } from '../../components/copilot/ThemedModalRoot';
import { Segmented } from '../../components/trip/Segmented';
import { Screen, Txt, Button, BackButton, Input, IconButton, useTheme } from '../../components/ui';
import { passportService, TravelCompanion } from '../../services/passportService';

type Relationship = 'spouse' | 'child' | 'other';

const RELATIONSHIP_CONFIG: Record<
  Relationship,
  { label: string; Icon: typeof Heart; consent: string }
> = {
  spouse: {
    label: 'Conjoint(e)',
    Icon: Heart,
    consent:
      'Je certifie avoir obtenu le consentement explicite de mon conjoint(e) pour enregistrer ses données personnelles dans cette application (RGPD).',
  },
  child: {
    label: 'Enfant',
    Icon: Baby,
    consent:
      "Je certifie être le représentant légal de cet enfant et autorise l'enregistrement de ses informations personnelles dans cette application.",
  },
  other: {
    label: 'Autre proche',
    Icon: UsersThree,
    consent:
      'Je certifie avoir obtenu le consentement explicite de cette personne pour enregistrer ses données personnelles.',
  },
};

const REL_ITEMS = (Object.keys(RELATIONSHIP_CONFIG) as Relationship[]).map((key) => ({
  key,
  label: RELATIONSHIP_CONFIG[key].label,
}));
const GENDER_ITEMS = [
  { key: 'M' as const, label: 'M' },
  { key: 'F' as const, label: 'F' },
  { key: 'X' as const, label: 'X' },
];

function CompanionCard({
  companion,
  onDelete,
}: {
  companion: TravelCompanion;
  onDelete: () => void;
}) {
  const { accent, c } = useTheme();
  const cfg = RELATIONSHIP_CONFIG[companion.relationship];
  return (
    <View
      className="bg-v-surface border border-v-border p-4 mb-3 flex-row items-center"
      style={{ borderRadius: 20 }}
    >
      <View className="w-12 h-12 rounded-full bg-v-accent-tint items-center justify-center mr-4">
        <cfg.Icon size={22} color={accent} weight="regular" />
      </View>
      <View className="flex-1">
        <Txt variant="rowTitle">
          {companion.firstName} {companion.lastName}
        </Txt>
        <Txt variant="meta" tone="muted" className="mt-0.5">
          {cfg.label}
          {companion.gender ? ` · ${companion.gender}` : ''}
          {companion.dateOfBirth ? ` · né(e) le ${companion.dateOfBirth}` : ''}
        </Txt>
        <View className="flex-row items-center mt-1" style={{ gap: 4 }}>
          <ShieldCheck size={12} color={accent} weight="regular" />
          <Txt variant="meta" tone="accent">
            Consentement enregistré
          </Txt>
        </View>
      </View>
      <IconButton
        accessibilityLabel={`Supprimer ${companion.firstName} ${companion.lastName}`}
        onPress={onDelete}
      >
        <Trash size={18} color={c.textMuted} weight="regular" />
      </IconButton>
    </View>
  );
}

export default function MesProchesScreen() {
  const { accent, accentText, c, onAccent } = useTheme();
  const insets = useSafeAreaInsets();
  const [companions, setCompanions] = useState<TravelCompanion[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Formulaire
  const [newFirst, setNewFirst] = useState('');
  const [newLast, setNewLast] = useState('');
  const [newDob, setNewDob] = useState('');
  const [newRel, setNewRel] = useState<Relationship>('child');
  const [newGender, setNewGender] = useState<'M' | 'F' | 'X'>('X');
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    loadCompanions();
  }, []);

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
      firstName: newFirst.trim(),
      lastName: newLast.trim(),
      dateOfBirth: parseDobToIso(newDob) ?? undefined,
      gender: newGender,
      consentText: RELATIONSHIP_CONFIG[newRel].consent,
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
            setCompanions((prev) => prev.filter((x) => x.id !== companion.id));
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

  const closeModal = () => {
    setShowModal(false);
    resetForm();
  };

  return (
    <Screen>
      <View className="flex-row items-center px-[18px] pt-2" style={{ gap: 12 }}>
        <BackButton />
        <View className="flex-1">
          <Txt variant="pageTitle" accessibilityRole="header">
            Mes proches
          </Txt>
          <Txt variant="label" tone="muted">
            Gérez les profils de votre famille
          </Txt>
        </View>
        <IconButton accessibilityLabel="Ajouter un proche" onPress={() => setShowModal(true)}>
          <Plus size={18} color={c.text} weight="regular" />
        </IconButton>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator color={accent} className="mt-16" accessibilityLabel="Chargement" />
        ) : companions.length === 0 ? (
          <View className="items-center mt-16 px-4">
            <View className="w-[88px] h-[88px] rounded-full bg-v-accent-tint items-center justify-center mb-6">
              <UsersThree size={40} color={accent} weight="regular" />
            </View>
            <Txt variant="cardTitle" className="mb-2 text-center">
              Aucun proche ajouté
            </Txt>
            <Txt variant="body" tone="muted" className="text-center mb-8">
              Ajoutez votre conjoint(e) ou vos enfants pour gérer leurs documents de voyage depuis
              votre compte.
            </Txt>
            <Button label="Ajouter un proche" className="px-8" onPress={() => setShowModal(true)} />
          </View>
        ) : (
          <>
            {/* Info RGPD */}
            <View
              className="bg-v-accent-tint border border-v-accent p-4 mb-5 flex-row"
              style={{ borderRadius: 20, gap: 12 }}
            >
              <ShieldCheck size={20} color={accentText} weight="regular" />
              <View className="flex-1">
                <Txt variant="rowTitle" className="mb-1">
                  Vos données sont protégées
                </Txt>
                <Txt
                  variant="label"
                  tone="strong"
                  style={{ fontFamily: 'Manrope_400Regular', lineHeight: 19 }}
                >
                  Conformément au RGPD, vous pouvez supprimer les données d'un proche à tout moment.
                  Elles ne sont jamais partagées avec des tiers.
                </Txt>
              </View>
            </View>

            {companions.map((comp) => (
              <CompanionCard key={comp.id} companion={comp} onDelete={() => handleDelete(comp)} />
            ))}

            <Button
              label="Ajouter un autre proche"
              variant="outline"
              className="mt-2"
              onPress={() => setShowModal(true)}
            />
          </>
        )}
      </ScrollView>

      {/* Modal d'ajout */}
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeModal}
      >
        <ThemedModalRoot style={{ backgroundColor: c.bg }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1"
          >
            <View className="px-5 pt-6 pb-4 border-b border-v-border flex-row items-center justify-between">
              <Txt variant="pageTitle" accessibilityRole="header">
                Nouveau proche
              </Txt>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Annuler"
                onPress={closeModal}
                className="min-h-[44px] justify-center active:opacity-70"
              >
                <Txt variant="label" tone="accent">
                  Annuler
                </Txt>
              </Pressable>
            </View>

            <ScrollView
              className="flex-1 px-5"
              contentContainerStyle={{ paddingTop: 24, paddingBottom: 24 }}
              keyboardShouldPersistTaps="handled"
            >
              <Txt variant="label" tone="muted" className="mb-2 ml-1">
                Lien de parenté
              </Txt>
              <Segmented
                className="mb-4"
                items={REL_ITEMS}
                value={newRel}
                onChange={(k) => {
                  setNewRel(k);
                  setConsented(false);
                }}
              />

              <Txt variant="label" tone="muted" className="mb-2 ml-1">
                Genre
              </Txt>
              <Segmented
                className="mb-4"
                items={GENDER_ITEMS}
                value={newGender}
                onChange={setNewGender}
              />

              <Input
                label="Prénom"
                value={newFirst}
                onChangeText={setNewFirst}
                autoCapitalize="words"
              />
              <Input label="Nom" value={newLast} onChangeText={setNewLast} autoCapitalize="words" />
              <Input
                label="Date de naissance (optionnel)"
                placeholder="JJ/MM/AAAA"
                keyboardType="number-pad"
                maxLength={10}
                value={newDob}
                onChangeText={handleDateInput}
              />

              {/* Consentement RGPD */}
              <View
                className="bg-v-surface border border-v-border p-4 mb-4"
                style={{ borderRadius: 20 }}
              >
                <Txt variant="rowTitle" className="mb-2">
                  Déclaration de consentement
                </Txt>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: consented }}
                  accessibilityLabel={RELATIONSHIP_CONFIG[newRel].consent}
                  onPress={() => setConsented(!consented)}
                  className="flex-row items-start min-h-[44px] active:opacity-80"
                  style={{ gap: 12 }}
                >
                  <View
                    className={`w-6 h-6 rounded-md border-2 items-center justify-center mt-0.5 ${consented ? 'bg-v-accent border-v-accent' : 'border-v-outline'}`}
                  >
                    {consented ? <Check size={14} color={onAccent} weight="bold" /> : null}
                  </View>
                  <Txt variant="bodySm" tone="strong" className="flex-1">
                    {RELATIONSHIP_CONFIG[newRel].consent}
                  </Txt>
                </Pressable>
              </View>
            </ScrollView>

            <View className="px-5" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
              <Button
                label={`Ajouter ${RELATIONSHIP_CONFIG[newRel].label}`}
                loading={saving}
                disabled={!newFirst.trim() || !newLast.trim() || !consented}
                onPress={handleAdd}
              />
            </View>
          </KeyboardAvoidingView>
        </ThemedModalRoot>
      </Modal>
    </Screen>
  );
}
