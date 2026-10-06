import { useRouter, type Href } from 'expo-router';
import { CheckCircle, CircleIcon as Circle, Devices, LockKey } from 'phosphor-react-native';
import React, { useMemo, useState } from 'react';
import { View, ScrollView } from 'react-native';

import { Toggle } from '../../components/profil/Toggle';
import { Screen, Txt, BackButton, Button, Input, Alert, useTheme } from '../../components/ui';
import { authService } from '../../services/authService';
import { supabase } from '../../services/supabase';
import { useAuthStore } from '../../stores/authStore';

const MIN_LENGTH = 8;

// Changer le mot de passe (utilisateur connecté) puis écran « Mot de passe mis à jour ».
export default function MotDePasseScreen() {
  const router = useRouter();
  const { c, accent } = useTheme();
  const email = useAuthStore((s) => s.user?.email ?? '');

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ othersSignedOut: boolean } | null>(null);

  const rules = useMemo(
    () => [
      { label: `Au moins ${MIN_LENGTH} caractères`, ok: next.length >= MIN_LENGTH, required: true },
      {
        label: 'Un chiffre et une majuscule',
        ok: /\d/.test(next) && /[A-Z]/.test(next),
        required: true,
      },
      { label: 'Un caractère spécial', ok: /[^A-Za-z0-9]/.test(next), required: false },
    ],
    [next],
  );

  // Jauge à 4 segments : les 3 règles + une longueur confortable (12+).
  const score = rules.filter((r) => r.ok).length + (next.length >= 12 ? 1 : 0);
  const strengthLabel =
    score >= 4 ? 'Très solide' : score === 3 ? 'Solide' : score === 2 ? 'Moyen' : 'Faible';

  const mismatch = confirm.length > 0 && confirm !== next;
  const canSubmit =
    current.length > 0 &&
    rules.filter((r) => r.required).every((r) => r.ok) &&
    confirm === next &&
    !loading;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setError(null);
    setLoading(true);
    try {
      // Vérifie le mot de passe actuel (réauthentification) avant de le remplacer.
      const check = await authService.signInWithEmail(email, current);
      if (!check.success) {
        setError('Mot de passe actuel incorrect.');
        return;
      }
      const res = await authService.updatePassword(next);
      if (!res.success) {
        setError(res.error ?? 'Une erreur est survenue. Veuillez réessayer.');
        return;
      }
      let others = false;
      if (signOutOthers) {
        const { error: soErr } = await supabase.auth.signOut({ scope: 'others' });
        others = !soErr;
      }
      setDone({ othersSignedOut: others });
    } catch {
      setError('Une erreur est survenue. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-8" style={{ gap: 14 }}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="items-center justify-center bg-v-accent-tint"
            style={{ width: 88, height: 88, borderRadius: 30 }}
          >
            <LockKey size={40} color={accent} weight="fill" />
          </View>
          <Txt variant="h2Heavy" accessibilityRole="header" className="text-center">
            Mot de passe mis à jour
          </Txt>
          <Txt variant="body" tone="muted" className="text-center" accessibilityLiveRegion="polite">
            {done.othersSignedOut
              ? 'Vos autres appareils ont été déconnectés.'
              : 'Votre mot de passe a bien été modifié.'}
          </Txt>
        </View>
        <View className="px-4 pb-6">
          <Button
            label="Retour aux paramètres"
            onPress={() => router.replace('/(profil)/parametres' as Href)}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen keyboard>
      <View className="flex-row items-center px-[18px] pt-2" style={{ gap: 12 }}>
        <BackButton />
        <Txt variant="pageTitle" accessibilityRole="header" className="flex-1">
          Mot de passe
        </Txt>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 30 }}
      >
        <Txt variant="body" tone="muted" className="mb-4" style={{ lineHeight: 22 }}>
          Choisissez un mot de passe que vous n'utilisez pas ailleurs.
        </Txt>

        {error ? <Alert message={error} className="mb-4" /> : null}

        <Input
          label="Mot de passe actuel"
          password
          value={current}
          onChangeText={setCurrent}
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
        />
        <Input
          label="Nouveau mot de passe"
          password
          value={next}
          onChangeText={setNext}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />

        {next.length > 0 ? (
          <View
            className="flex-row items-center"
            style={{ gap: 6, marginTop: -10, marginBottom: 16 }}
            accessible
            accessibilityLabel={`Robustesse du mot de passe : ${strengthLabel}`}
          >
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                className="flex-1"
                style={{
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: i < score ? accent : c.outline,
                }}
              />
            ))}
            <Txt
              variant="meta"
              tone="accent"
              style={{ fontFamily: 'Manrope_700Bold', marginLeft: 6 }}
            >
              {strengthLabel}
            </Txt>
          </View>
        ) : null}

        <Input
          label="Confirmer le nouveau mot de passe"
          password
          value={confirm}
          onChangeText={setConfirm}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          error={mismatch ? 'Les mots de passe ne correspondent pas.' : undefined}
        />

        <View style={{ gap: 8 }} className="mb-4">
          {rules.map((r) => (
            <View
              key={r.label}
              className="flex-row items-center"
              style={{ gap: 8 }}
              accessible
              accessibilityLabel={`${r.label} : ${r.ok ? 'respecté' : 'non respecté'}`}
            >
              {r.ok ? (
                <CheckCircle size={18} color={accent} weight="fill" />
              ) : (
                <Circle size={18} color={c.textMuted} weight="regular" />
              )}
              <Txt variant="bodySm" tone={r.ok ? 'text' : 'muted'}>
                {r.label}
              </Txt>
            </View>
          ))}
        </View>

        <View
          className="flex-row items-center bg-v-surface border border-v-border"
          style={{ gap: 12, borderRadius: 18, padding: 14 }}
        >
          <Devices size={22} color={c.textMuted} weight="regular" />
          <Txt variant="bodySm" className="flex-1">
            Déconnecter mes autres appareils
          </Txt>
          <Toggle
            value={signOutOthers}
            onValueChange={setSignOutOthers}
            accessibilityLabel="Déconnecter mes autres appareils"
          />
        </View>
      </ScrollView>

      <View className="px-4 pb-6">
        <Button
          label="Mettre à jour"
          loading={loading}
          disabled={!canSubmit}
          onPress={handleSubmit}
        />
      </View>
    </Screen>
  );
}
