import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { X, DotsSixVertical, Storefront, CaretRight } from 'phosphor-react-native';
import { supabase } from '../../../services/supabase';
import { useProgrammeStore } from '../../../stores/programmeStore';
import { Activity, Programme, ProgrammeDay } from '../../../types/programme';
import { Screen, Txt, Button, Alert, IconButton, useTheme } from '../../../components/ui';
import { formatDayDate } from '../../../components/planning/DayCard';

// Heure de départ suggérée : fin de la dernière activité (arrondie à l'heure), sinon 09:00.
function suggestTime(activities: Activity[]): string {
  const last = activities[activities.length - 1];
  const raw = last?.timeEstimate ?? '';
  const parts = raw.split(' - ');
  const ref = (parts[1] ?? parts[0] ?? '').match(/(\d{1,2}):(\d{2})/);
  if (!ref) return '09:00';
  const h = Math.min(23, Number(ref[1]) + (Number(ref[2]) > 0 ? 1 : 0));
  return `${String(h).padStart(2, '0')}:00`;
}

export default function ModifierProgrammeScreen() {
  const { id, day: dayParam } = useLocalSearchParams<{ id: string; day?: string }>();
  const router = useRouter();
  const { c, accent } = useTheme();

  const cached = useProgrammeStore((s) => s.getProgramme(id ?? ''));
  const setProgrammeInStore = useProgrammeStore((s) => s.setProgramme);

  const [isLoading, setIsLoading] = useState(!cached);
  const [programme, setProgramme] = useState<Programme | null>(cached?.programme ?? null);
  const [days, setDays] = useState<ProgrammeDay[]>(cached?.days ?? []);
  const [activities, setActivities] = useState<Activity[] | null>(null);

  const [placeName, setPlaceName] = useState('');
  const [manual, setManual] = useState(false);
  const [timeText, setTimeText] = useState('');

  const dayNumber = Number(dayParam) || 1;
  const day = days.find((d) => d.dayNumber === dayNumber) ?? days[0];

  // Charge le programme depuis Supabase si absent du store (même logique de repli que l'écran Programme)
  useEffect(() => {
    if (cached || !id) {
      setIsLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const { data: prog } = await supabase.from('programmes').select('*').eq('id', id).maybeSingle();
        if (prog) {
          const { data: rows } = await supabase
            .from('programme_days')
            .select('*')
            .eq('programmeId', prog.id)
            .order('dayNumber', { ascending: true });
          if (alive) {
            setProgramme(prog as Programme);
            setDays((rows ?? []) as ProgrammeDay[]);
          }
        }
      } catch {
        /* état « introuvable » affiché ci-dessous */
      } finally {
        if (alive) setIsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id, cached]);

  // Copie de travail des activités du jour édité
  useEffect(() => {
    if (day && activities === null) setActivities([...(day.activities ?? [])]);
  }, [day, activities]);

  const list = activities ?? [];
  const defaultTime = suggestTime(list);
  const time = manual && timeText ? timeText : defaultTime;
  const validTime = /^([01]?\d|2[0-3]):[0-5]\d$/.test(time);
  const canAdd = placeName.trim().length > 0 && validTime;

  const removeActivity = (index: number) => setActivities((prev) => (prev ?? []).filter((_, i) => i !== index));

  const addPlace = () => {
    if (!canAdd) return;
    const padded = time.length === 4 ? `0${time}` : time;
    setActivities((prev) => [
      ...(prev ?? []),
      {
        title: placeName.trim(),
        timeEstimate: padded,
        description: '',
        location: 'Lieu hors plateforme',
        bookingRequired: false,
      },
    ]);
    setPlaceName('');
    setManual(false);
    setTimeText('');
  };

  const save = () => {
    if (!programme || !day) return;
    const nextDays = days.map((d) => (d.id === day.id ? { ...d, activities: list } : d));
    setProgrammeInStore(programme, nextDays);
    router.back();
  };

  if (isLoading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={accent} />
          <Txt variant="bodyLg" tone="muted" className="mt-4" accessibilityLiveRegion="polite">
            Chargement du mode édition...
          </Txt>
        </View>
      </Screen>
    );
  }

  if (!programme || !day) {
    return (
      <Screen>
        <View className="flex-1 justify-center px-6">
          <Alert message="Ce carnet est introuvable. Revenez en arrière et réessayez." />
          <Button label="Retour" onPress={() => router.back()} className="mt-6" />
        </View>
      </Screen>
    );
  }

  const date = formatDayDate(day.date);

  return (
    <Screen keyboard>
      {/* En-tête : fermer, jour édité, Enregistrer (maquette edit) */}
      <View className="flex-row items-center" style={{ paddingHorizontal: 18, paddingTop: 12, gap: 12 }}>
        <IconButton accessibilityLabel="Fermer sans enregistrer" onPress={() => router.back()}>
          <X size={18} color={c.text} weight="regular" />
        </IconButton>
        <View className="flex-1">
          <Txt variant="pageTitle" numberOfLines={1}>
            Jour {day.dayNumber} · {day.city}
          </Txt>
          {date ? (
            <Txt variant="label" tone="muted" style={{ fontFamily: 'Manrope_400Regular' }}>
              {date}
            </Txt>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enregistrer les modifications"
          onPress={save}
          className="min-h-[44px] justify-center active:opacity-70"
        >
          <Txt variant="buttonSm" tone="accent">
            Enregistrer
          </Txt>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 30, gap: 10 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {list.map((act, i) => {
          const start = (act.timeEstimate ?? '').split(' - ')[0];
          const meta = [start, act.location].filter(Boolean).join(' · ');
          return (
            <View
              key={`${act.title}-${i}`}
              className="flex-row items-center rounded-[18px] border border-v-border bg-v-surface p-[14px]"
              style={{ gap: 12 }}
            >
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <DotsSixVertical size={16} color={c.textFaint} weight="regular" />
              </View>
              <View className="flex-1">
                <Txt variant="rowTitle">{act.title}</Txt>
                {meta ? (
                  <Txt variant="meta" tone="muted">
                    {meta}
                  </Txt>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Retirer ${act.title}`}
                hitSlop={8}
                onPress={() => removeActivity(i)}
                className="w-[44px] h-[44px] -mr-3 items-center justify-center active:opacity-70"
              >
                <X size={18} color={c.textMuted} weight="regular" />
              </Pressable>
            </View>
          );
        })}

        <Txt variant="section" tone="muted" className="px-1 pt-[14px]" style={{ paddingBottom: 4 }}>
          Ajouter une activité
        </Txt>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Établissement ou Pro Vendrio. Réserver ou enregistrer dans l'app"
          onPress={() => router.push('/explorer' as Href)}
          className="flex-row items-center rounded-[18px] border border-v-border bg-v-surface p-[14px] active:opacity-80"
          style={{ gap: 12 }}
        >
          <View className="w-[36px] h-[36px] rounded-[12px] bg-v-border items-center justify-center">
            <Storefront size={18} color={c.text} weight="regular" />
          </View>
          <View className="flex-1">
            <Txt variant="rowTitle">Établissement ou Pro Vendrio</Txt>
            <Txt variant="meta" tone="muted">
              Réserver ou enregistrer dans l'app
            </Txt>
          </View>
          <CaretRight size={16} color={c.textMuted} weight="regular" />
        </Pressable>

        <View className="rounded-[20px] border border-v-accent bg-v-surface p-4" style={{ gap: 12 }}>
          <Txt variant="rowTitle">Lieu hors plateforme</Txt>
          <TextInput
            className="h-[50px] rounded-[14px] border border-v-outline bg-v-bg px-[14px] text-v-text"
            style={{ fontFamily: 'Manrope_400Regular', fontSize: 14 }}
            placeholder="Nom du lieu"
            placeholderTextColor={c.textFaint}
            accessibilityLabel="Nom du lieu hors plateforme"
            value={placeName}
            onChangeText={setPlaceName}
            returnKeyType="done"
          />
          {manual ? (
            <TextInput
              className="h-[50px] rounded-[14px] border border-v-outline bg-v-bg px-[14px] text-v-text"
              style={{ fontFamily: 'Manrope_400Regular', fontSize: 14 }}
              placeholder="Heure (HH:MM)"
              placeholderTextColor={c.textFaint}
              accessibilityLabel="Heure de l'activité"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              value={timeText}
              onChangeText={setTimeText}
            />
          ) : null}
          <View className="flex-row" style={{ gap: 8 }}>
            <Button
              small
              variant="outline"
              label="Saisie manuelle"
              className="flex-1"
              onPress={() => setManual((m) => !m)}
            />
            <Button
              small
              label={`Ajouter à ${validTime ? time : defaultTime}`}
              className="flex-1"
              disabled={!canAdd}
              onPress={addPlace}
            />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
