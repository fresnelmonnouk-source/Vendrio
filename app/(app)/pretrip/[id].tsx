// ─────────────────────────────────────────────────────────────
// app/(app)/pretrip/[id].tsx — Vendrio
// « Avant le départ » : progression + checklist (maquette « Checklist pré-trip »)
// ─────────────────────────────────────────────────────────────

import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { CaretRight } from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import { View, ScrollView } from 'react-native';

import { CheckRow } from '../../../components/trip/CheckRow';
import { KikoTip } from '../../../components/trip/KikoTip';
import { ScreenHeader } from '../../../components/trip/ScreenHeader';
import { SectionLabel } from '../../../components/trip/SectionLabel';
import { diffDays } from '../../../components/trip/format';
import { Screen, Txt, useTheme } from '../../../components/ui';
import { fontFamily } from '../../../constants/theme';
import { passportService } from '../../../services/passportService';
import { supabase } from '../../../services/supabase';
import type { Voyage } from '../../../types/voyage';

interface ChecklistItem {
  id: string;
  label: string;
  isDone: boolean;
  group: 'documents' | 'surplace';
  /** Ouvre le scan du passeport. */
  scan?: boolean;
}

// Checklist de départ (état local) ; les éléments passeport se cochent seuls si un passeport est scanné.
const BASE_CHECKLIST: ChecklistItem[] = [
  { id: 'passport-valid', label: 'Passeport valide 6 mois', isDone: false, group: 'documents' },
  {
    id: 'passport-scan',
    label: 'Scanner le passeport',
    isDone: false,
    group: 'documents',
    scan: true,
  },
  { id: 'insurance', label: 'Assurance voyage', isDone: false, group: 'documents' },
  { id: 'esim', label: 'Commander une carte eSIM', isDone: false, group: 'surplace' },
  { id: 'cash', label: 'Prévoir de la monnaie locale', isDone: false, group: 'surplace' },
  { id: 'offline', label: 'KIKO activé sur Vendrio', isDone: false, group: 'surplace' },
];

const GROUP_LABELS: Record<ChecklistItem['group'], string> = {
  documents: 'Documents',
  surplace: 'Sur place',
};

export default function PretripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { accentText } = useTheme();

  const [checklist, setChecklist] = useState<ChecklistItem[]>(BASE_CHECKLIST);
  const [voyage, setVoyage] = useState<Voyage | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    supabase
      .from('voyages')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (alive && data) setVoyage(data as Voyage);
      });
    passportService.getPassportForVoyage(id).then(({ data }) => {
      if (!alive || !data) return;
      setChecklist((prev) =>
        prev.map((c) =>
          c.id === 'passport-scan'
            ? { ...c, isDone: true }
            : c.id === 'passport-valid'
              ? { ...c, isDone: !!data.isExpirySufficient }
              : c,
        ),
      );
    });
    return () => {
      alive = false;
    };
  }, [id]);

  const doneCount = checklist.filter((c) => c.isDone).length;
  const progress = checklist.length ? Math.round((doneCount / checklist.length) * 100) : 0;
  const daysUntil = voyage ? diffDays(new Date().toISOString(), voyage.startDate) : 0;

  const toggle = (itemId: string) =>
    setChecklist((prev) => prev.map((c) => (c.id === itemId ? { ...c, isDone: !c.isDone } : c)));

  const groups = (Object.keys(GROUP_LABELS) as ChecklistItem['group'][]).map((g) => ({
    key: g,
    items: checklist.filter((c) => c.group === g),
  }));

  return (
    <Screen>
      <ScreenHeader title="Avant le départ" />

      {/* Progression */}
      <View
        className="mx-4 mt-4 rounded-[20px] border border-v-border bg-v-surface p-4"
        style={{ gap: 10 }}
      >
        <View className="flex-row justify-between">
          <Txt variant="bodySm" style={{ fontFamily: fontFamily.bold }}>
            {doneCount} sur {checklist.length} terminées
          </Txt>
          {voyage && daysUntil > 0 ? (
            <Txt variant="bodySm" tone="muted">
              J-{daysUntil}
            </Txt>
          ) : null}
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`${progress} pour cent terminé`}
          accessibilityValue={{ min: 0, max: 100, now: progress }}
          className="h-[6px] bg-v-outline rounded-[3px] overflow-hidden"
        >
          <View className="h-full bg-v-accent rounded-[3px]" style={{ width: `${progress}%` }} />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 30, gap: 8 }}
      >
        {groups.map((g, i) => (
          <React.Fragment key={g.key}>
            <SectionLabel className={i === 0 ? 'p-1' : 'pt-3 px-1 pb-1'}>
              {GROUP_LABELS[g.key]}
            </SectionLabel>
            {g.items.map((item) => (
              <CheckRow
                key={item.id}
                label={item.label}
                done={item.isDone}
                onPress={() =>
                  item.scan && !item.isDone
                    ? router.push(`/passeport/${id}` as Href)
                    : toggle(item.id)
                }
                trailing={
                  item.scan && !item.isDone ? (
                    <CaretRight size={16} color={accentText} weight="regular" />
                  ) : undefined
                }
              />
            ))}
          </React.Fragment>
        ))}
        <KikoTip className="mt-2">
          Vérifiez la météo de votre destination quelques jours avant le départ pour adapter vos
          bagages.
        </KikoTip>
      </ScrollView>
    </Screen>
  );
}
