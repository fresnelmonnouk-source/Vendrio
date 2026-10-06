import React from 'react';
import { View, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Check, Warning } from 'phosphor-react-native';
import { Screen, Txt, Button, BackButton, Alert, useTheme } from '../../../components/ui';
import { KikoNote } from '../../../components/planning/KikoNote';
import { PrimaryCta } from '../../../components/planning/PrimaryCta';
import { useProgrammeData } from '../../../components/planning/useProgrammeData';
import { budgetShades } from '../../../constants/theme';
import type { ProgrammeDay } from '../../../types/programme';

const MIN_PER_HOUR = 60;

function euro(n: number): string {
  return `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} €`;
}

function toMinutes(hhmm?: string): number | null {
  const m = hhmm?.match(/(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * MIN_PER_HOUR + Number(m[2]) : null;
}

/** Jours dont deux activités se chevauchent (créneaux « HH:MM - HH:MM », 1 h par défaut). */
function conflictDays(days: ProgrammeDay[]): number[] {
  const out: number[] = [];
  for (const d of days) {
    const slots = (d.activities ?? [])
      .map((a) => {
        const [s, e] = (a.timeEstimate ?? '').split(' - ');
        const start = toMinutes(s);
        if (start === null) return null;
        const end = toMinutes(e) ?? start + MIN_PER_HOUR;
        return { start, end: Math.max(end, start + 1) };
      })
      .filter((x): x is { start: number; end: number } => x !== null)
      .sort((a, b) => a.start - b.start);
    if (slots.some((s, i) => i > 0 && s.start < slots[i - 1].end)) out.push(d.dayNumber);
  }
  return out;
}

function hasTimes(days: ProgrammeDay[]): boolean {
  return days.some((d) => (d.activities ?? []).some((a) => toMinutes((a.timeEstimate ?? '').split(' - ')[0]) !== null));
}

function formatPeriod(days: ProgrammeDay[]): string {
  const first = days[0] && new Date(days[0].date);
  const last = days[days.length - 1] && new Date(days[days.length - 1].date);
  if (!first || !last || Number.isNaN(first.getTime()) || Number.isNaN(last.getTime())) return '';
  const month = (d: Date) => d.toLocaleDateString('fr-FR', { month: 'long' });
  if (first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear()) {
    return `${first.getDate()} – ${last.getDate()} ${month(last)}`;
  }
  return `${first.getDate()} ${month(first)} – ${last.getDate()} ${month(last)}`;
}

// Écran « Valider le carnet » (maquette validation) : récapitulatif, budget segmenté, vérifications de KIKO.
export default function ValiderProgrammeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c, accent } = useTheme();
  const { programme, days, voyage, loading } = useProgrammeData(id);

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={accent} />
          <Txt variant="bodyLg" tone="muted" className="mt-4" accessibilityLiveRegion="polite">
            Chargement du carnet...
          </Txt>
        </View>
      </Screen>
    );
  }

  if (!programme) {
    return (
      <Screen>
        <View className="flex-1 justify-center px-6">
          <Alert message="Ce carnet est introuvable. Revenez en arrière et réessayez." />
          <Button label="Retour" onPress={() => router.back()} className="mt-6" />
        </View>
      </Screen>
    );
  }

  // --- Récapitulatif ---
  const travelers = voyage?.travelerCount ?? null;
  const cities = Array.from(new Set(days.map((d) => d.city).filter(Boolean)));
  const summary = [
    formatPeriod(days),
    travelers ? `${travelers} voyageur${travelers > 1 ? 's' : ''}` : '',
    cities.join(', '),
  ]
    .filter(Boolean)
    .join(' · ');

  // --- Budget : uniquement les postes que les données permettent de chiffrer ---
  const activitiesTotal = days.reduce(
    (sum, d) => sum + (d.activities ?? []).reduce((s, a) => s + (a.priceApprox ?? 0), 0),
    0,
  );
  const dailyTotal = days.reduce((sum, d) => sum + (d.dailyBudgetApprox ?? 0), 0);
  const known = activitiesTotal + dailyTotal;
  const grandTotal = programme.totalBudgetApprox && programme.totalBudgetApprox > 0 ? programme.totalBudgetApprox : known;
  const otherTotal = Math.max(0, grandTotal - known);
  const lines = [
    { label: 'Activités', amount: activitiesTotal },
    { label: 'Dépenses quotidiennes sur place', amount: dailyTotal },
    { label: 'Hébergement, transports et autres', amount: otherTotal },
  ].filter((l) => l.amount > 0);
  const swatches = [budgetShades[0], budgetShades[1], budgetShades[2], c.outline];

  // --- Vérifications de KIKO (calculées sur le carnet) ---
  const conflicts = conflictDays(days);
  const toBook = days.flatMap((d) => (d.activities ?? []).filter((a) => a.bookingRequired).map((a) => a.title));
  const offPlatform = days.reduce(
    (n, d) => n + (d.activities ?? []).filter((a) => a.location === 'Lieu hors plateforme').length,
    0,
  );
  const checks: { ok: boolean; text: string }[] = [];
  if (hasTimes(days)) {
    checks.push(
      conflicts.length === 0
        ? { ok: true, text: "Aucun conflit d'horaires" }
        : {
            ok: false,
            text: `Chevauchement d'horaires ${conflicts.length > 1 ? 'les jours' : 'le jour'} ${conflicts.join(', ')}`,
          },
    );
  }
  toBook.slice(0, 3).forEach((t) => checks.push({ ok: false, text: `${t} : réservation à prévoir` }));

  const notes = [
    toBook.length > 0 ? `${toBook.length} réservation${toBook.length > 1 ? 's' : ''} à effectuer` : '',
    offPlatform > 0 ? `${offPlatform} lieu${offPlatform > 1 ? 'x' : ''} hors plateforme` : '',
  ].filter(Boolean);

  return (
    <Screen>
      <View className="flex-row items-center" style={{ paddingHorizontal: 18, paddingTop: 12, gap: 12 }}>
        <BackButton />
        <Txt variant="pageTitle" accessibilityRole="header">
          Valider le carnet
        </Txt>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 30, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="rounded-[22px] border border-v-border bg-v-surface p-[18px]" style={{ gap: 6 }}>
          <Txt variant="cardTitle" style={{ fontSize: 22, lineHeight: 28, letterSpacing: -0.44 }}>
            {voyage?.destination || 'Votre carnet'}
          </Txt>
          {summary ? (
            <Txt variant="bodySm" tone="muted">
              {summary}
            </Txt>
          ) : null}
        </View>

        {grandTotal > 0 ? (
          <View className="rounded-[22px] border border-v-border bg-v-surface p-[18px]" style={{ gap: 12 }}>
            <Txt variant="section" tone="muted">
              {travelers ? `Budget pour ${travelers}` : 'Budget'}
            </Txt>
            {lines.length > 0 ? (
              <>
                <View
                  className="flex-row overflow-hidden"
                  style={{ height: 10, borderRadius: 5, gap: 2 }}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  {lines.map((l, i) => (
                    <View key={l.label} style={{ flex: l.amount, backgroundColor: swatches[i] }} />
                  ))}
                </View>
                {lines.map((l, i) => (
                  <View key={l.label} className="flex-row justify-between items-center">
                    <View className="flex-row items-center flex-1 mr-3">
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: swatches[i], marginRight: 8 }} />
                      <Txt variant="bodySm" className="flex-1">
                        {l.label}
                      </Txt>
                    </View>
                    <Txt variant="bodySm">{euro(l.amount)}</Txt>
                  </View>
                ))}
              </>
            ) : null}
            <View className="flex-row justify-between border-t border-v-border pt-[10px]">
              <Txt variant="button">Total</Txt>
              <Txt variant="button">{euro(grandTotal)}</Txt>
            </View>
          </View>
        ) : null}

        {checks.length > 0 ? (
          <KikoNote label="Vérifications de KIKO">
            <View style={{ gap: 8 }}>
              {checks.map((chk) => (
                <View key={chk.text} className="flex-row items-center" style={{ gap: 8 }}>
                  {chk.ok ? (
                    <Check size={14} color={accent} weight="regular" />
                  ) : (
                    <Warning size={14} color={c.warningText} weight="regular" />
                  )}
                  <Txt variant="label" tone="strong" className="flex-1" style={{ fontFamily: 'Manrope_400Regular' }}>
                    {chk.text}
                  </Txt>
                </View>
              ))}
            </View>
          </KikoNote>
        ) : null}

        {notes.length > 0 ? (
          <Txt variant="label" tone="muted" className="px-1" style={{ fontFamily: 'Manrope_400Regular' }}>
            {`${notes.join(', ')}.`}
          </Txt>
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: 16, paddingBottom: 30 }}>
        <PrimaryCta
          label="Passer aux réservations"
          onPress={() => router.push(`/voyage/${programme.voyageId}` as Href)}
        />
      </View>
    </Screen>
  );
}
