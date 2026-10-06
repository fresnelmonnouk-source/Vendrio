import React, { useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Heart, Smiley, Users, Trash, PlusCircle, Check } from 'phosphor-react-native';
import { useAuthStore } from '../../../stores/authStore';
import { Relationship, Companion } from '../../../types/user';
import { Screen, Txt, Button, Input, BackButton, StepBar, useTheme } from '../../../components/ui';

import { RELATIONSHIP_LABELS } from '../../../constants/relationships';

const REL_ICON: Record<Relationship, typeof Heart> = {
  spouse: Heart,
  child: Smiley,
  other: Users,
};

export default function RegisterStep2b() {
  const router = useRouter();
  const { c, accentText, onAccent } = useTheme();
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [adding, setAdding] = useState(false);

  // Formulaire d'ajout
  const [newFirst, setNewFirst]   = useState('');
  const [newLast, setNewLast]     = useState('');
  const [newDob, setNewDob]       = useState('');
  const [newRel, setNewRel]       = useState<Relationship>('child');
  const [newGender, setNewGender] = useState<'M' | 'F' | 'X'>('X');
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
        gender:       newGender,
      },
    ]);
    // Reset formulaire
    setNewFirst('');
    setNewLast('');
    setNewDob('');
    setNewRel('child');
    setNewGender('X');
    setConsented(false);
    setAdding(false);
  };

  const removeCompanion = (index: number) => {
    setCompanions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (companions.length > 0) {
      useAuthStore.getState().setPendingCompanions(companions);
    }
    router.push('/register/step-3');
  };

  return (
    <Screen keyboard>
      <View className="flex-row items-center px-5 pt-3">
        <BackButton />
        <StepBar step={3} total={4} />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Txt variant="h1" className="mb-2">
          Vos proches
        </Txt>
        <Txt variant="body" tone="muted" className="mb-6">
          Voyagez-vous parfois avec votre conjoint(e) ou vos enfants ? Ajoutez-les maintenant pour gérer leurs documents de voyage facilement.
        </Txt>

        {/* Liste des proches ajoutés */}
        {companions.map((comp, i) => {
          const Icon = REL_ICON[comp.relationship];
          return (
            <View key={i} className="bg-v-surface border border-v-border rounded-[20px] p-4 mb-3 flex-row items-center">
              <View className="w-10 h-10 rounded-full bg-v-accent-tint items-center justify-center mr-3">
                <Icon size={20} color={accentText} />
              </View>
              <View className="flex-1">
                <Txt variant="rowTitle" tone="strong">{comp.firstName} {comp.lastName}</Txt>
                <Txt variant="bodySm" tone="muted">
                  {RELATIONSHIP_LABELS[comp.relationship].label}{comp.dateOfBirth ? ` · ${comp.dateOfBirth}` : ''}
                </Txt>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Retirer ${comp.firstName} ${comp.lastName}`}
                onPress={() => removeCompanion(i)}
                className="w-[44px] h-[44px] items-center justify-center active:opacity-70"
              >
                <Trash size={20} color={c.textMuted} />
              </Pressable>
            </View>
          );
        })}

        {/* Formulaire d'ajout */}
        {adding ? (
          <View className="bg-v-surface border border-v-border rounded-[20px] p-5 mb-4">
            <Txt variant="cardTitle" tone="strong" className="mb-4">Ajouter un proche</Txt>

            {/* Relation */}
            <Txt variant="label" tone="muted" className="mb-2 ml-1">Lien de parenté</Txt>
            <View className="flex-row mb-4" style={{ gap: 8 }}>
              {(Object.entries(RELATIONSHIP_LABELS) as [Relationship, any][]).map(([key, val]) => {
                const selected = newRel === key;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    className={`flex-1 min-h-[44px] px-1 rounded-full border items-center justify-center active:opacity-80 ${
                      selected ? 'bg-v-accent border-v-accent' : 'bg-transparent border-v-outline'
                    }`}
                    onPress={() => setNewRel(key)}
                  >
                    <Txt variant="chip" tone={selected ? 'onaccent' : 'strong'} numberOfLines={1}>
                      {val.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>

            {/* Genre */}
            <Txt variant="label" tone="muted" className="mb-2 ml-1">Genre *</Txt>
            <View className="flex-row bg-v-bg border border-v-border rounded-full p-1 mb-4 h-[52px]">
              {(['M', 'F', 'X'] as const).map((g) => {
                const selected = newGender === g;
                return (
                  <Pressable
                    key={g}
                    accessibilityRole="button"
                    accessibilityLabel={`Genre ${g}`}
                    accessibilityState={{ selected }}
                    className={`flex-1 rounded-full items-center justify-center ${selected ? 'bg-v-accent' : ''}`}
                    onPress={() => setNewGender(g)}
                  >
                    <Txt variant="chip" tone={selected ? 'onaccent' : 'muted'}>{g}</Txt>
                  </Pressable>
                );
              })}
            </View>

            {/* Prénom / Nom */}
            <View className="flex-row" style={{ gap: 12 }}>
              <View className="flex-1">
                <Input
                  label="Prénom *"
                  placeholder="Emma"
                  value={newFirst}
                  onChangeText={setNewFirst}
                  autoCapitalize="words"
                />
              </View>
              <View className="flex-1">
                <Input
                  label="Nom *"
                  placeholder="Chen"
                  value={newLast}
                  onChangeText={setNewLast}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Date de naissance */}
            <Input
              label="Date de naissance (optionnel)"
              placeholder="JJ/MM/AAAA"
              keyboardType="number-pad"
              maxLength={10}
              value={newDob}
              onChangeText={handleDateInput}
            />

            {/* Consentement RGPD */}
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consented }}
              className="flex-row items-start mb-5 min-h-[44px] active:opacity-80"
              onPress={() => setConsented(!consented)}
            >
              <View
                className={`w-6 h-6 rounded-[8px] border mr-3 items-center justify-center ${
                  consented ? 'bg-v-accent border-v-accent' : 'border-v-outline'
                }`}
              >
                {consented && <Check size={14} color={onAccent} weight="bold" />}
              </View>
              <Txt variant="bodySm" tone="muted" className="flex-1">
                {RELATIONSHIP_LABELS[newRel].consent}
              </Txt>
            </Pressable>

            <View className="flex-row" style={{ gap: 12 }}>
              <Button
                small
                variant="outline"
                label="Annuler"
                className="flex-1"
                onPress={() => { setAdding(false); setConsented(false); }}
              />
              <Button
                small
                label="Ajouter"
                className="flex-1"
                onPress={addCompanion}
                disabled={!newFirst || !newLast || !consented}
              />
            </View>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ajouter un proche"
            className="border border-dashed border-v-outline rounded-[20px] min-h-[56px] mb-4 flex-row items-center justify-center active:opacity-70"
            onPress={() => setAdding(true)}
          >
            <PlusCircle size={22} color={accentText} />
            <Txt variant="rowTitle" tone="accent" className="ml-2">Ajouter un proche</Txt>
          </Pressable>
        )}

        <Txt variant="meta" tone="muted" className="mt-1">
          Vous pouvez ajouter ou modifier vos proches à tout moment depuis votre profil.{'\n'}
          Toutes les données sont chiffrées et vous appartiennent (RGPD).
        </Txt>
      </ScrollView>

      {/* Continuer / Passer */}
      {!adding && (
        <View className="px-5 pb-4 pt-2">
          {companions.length === 0 ? (
            <Button
              variant="ghost"
              label="Passer cette étape"
              className="mb-1"
              onPress={() => router.push('/register/step-3')}
            />
          ) : null}
          <Button
            label={companions.length > 0 ? `Continuer avec ${companions.length} proche${companions.length > 1 ? 's' : ''}` : 'Continuer'}
            onPress={handleSave}
          />
        </View>
      )}
    </Screen>
  );
}
