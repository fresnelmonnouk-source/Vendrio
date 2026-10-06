import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import {
  AirplaneTilt,
  CaretRight,
  FirstAidKit,
  Files,
  ListChecks,
  Plus,
  Ticket,
} from 'phosphor-react-native';
import type { Icon } from 'phosphor-react-native';
import { useCallback, useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { supabase } from '../../services/supabase';
import type { Voyage } from '../../types/voyage';
import { Txt, useTheme } from '../ui';
import { diffDays, fmtDay, fmtDow, fmtRange, fmtTime, plural } from './format';
import { fontFamily } from '../../constants/theme';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=800&auto=format&fit=crop';

interface FlightBooking {
  id: string;
  origin?: string;
  destination?: string;
  departureAt?: string;
  status?: string;
  rawData?: any;
}

interface Stage {
  city: string;
  start: string;
  end: string;
  accommodation?: string;
}

interface Props {
  voyageId: string;
  /** Contenu posé sur la photo, en haut (retour, ou titre « Voyages » + segment). */
  header: ReactNode;
}

const TILE_ICONS: { key: string; label: string; Icon: Icon }[] = [
  { key: 'docs', label: 'Documents', Icon: Files },
  { key: 'checklist', label: 'Checklist', Icon: ListChecks },
  { key: 'bookings', label: 'Réservations', Icon: Ticket },
  { key: 'assist', label: 'Assistance', Icon: FirstAidKit },
];

const flightCode = (b: FlightBooking) => {
  const seg = b.rawData?.slices?.[0]?.segments?.[0];
  const code = seg
    ? `${seg.operating_carrier?.iata_code ?? ''} ${seg.marketing_carrier_flight_number ?? ''}`.trim()
    : '';
  return code;
};

// Regroupe les jours du programme par ville consécutive (« Tokyo · 4 nuits »).
const buildStages = (
  days: { city: string; date: string; accommodation?: { name?: string } | null }[],
): Stage[] => {
  const stages: Stage[] = [];
  days.forEach((d) => {
    const last = stages[stages.length - 1];
    if (last && last.city === d.city) {
      last.end = d.date;
      if (!last.accommodation && d.accommodation?.name) last.accommodation = d.accommodation.name;
    } else {
      if (last) last.end = d.date;
      stages.push({
        city: d.city,
        start: d.date,
        end: d.date,
        accommodation: d.accommodation?.name,
      });
    }
  });
  return stages;
};

// « Mon voyage » (maquette) : héro 290, 4 tuiles, carte vol, bandeau retour, itinéraire.
export function TripOverview({ voyageId, header }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c, accentText } = useTheme();
  const [voyage, setVoyage] = useState<Voyage | null>(null);
  const [programmeId, setProgrammeId] = useState<string | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [flights, setFlights] = useState<FlightBooking[]>([]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const { data: v } = await supabase
          .from('voyages')
          .select('*')
          .eq('id', voyageId)
          .maybeSingle();
        if (!alive) return;
        if (v) setVoyage(v as Voyage);

        const { data: prog } = await supabase
          .from('programmes')
          .select('id')
          .eq('voyageId', voyageId)
          .maybeSingle();
        if (!alive) return;
        setProgrammeId(prog?.id ?? null);
        if (prog?.id) {
          const { data: days } = await supabase
            .from('programme_days')
            .select('city, date, dayNumber, accommodation')
            .eq('programmeId', prog.id)
            .order('dayNumber', { ascending: true });
          if (alive) setStages(buildStages((days as any[]) ?? []));
        } else {
          setStages([]);
        }

        const { data: fl } = await supabase
          .from('bookings')
          .select('id, origin, destination, departureAt, status, rawData')
          .eq('voyageId', voyageId)
          .eq('type', 'flight')
          .order('departureAt', { ascending: true });
        if (alive) setFlights((fl as FlightBooking[]) ?? []);
      })();
      return () => {
        alive = false;
      };
    }, [voyageId]),
  );

  const go = (key: string) => {
    const routes: Record<string, string> = {
      docs: `/wallet?voyageId=${voyageId}`,
      checklist: `/pretrip/${voyageId}`,
      bookings: '/mes-reservations',
      assist: `/bot-voyage/${voyageId}`,
    };
    router.push(routes[key] as Href);
  };

  const daysUntil = voyage ? diffDays(new Date().toISOString(), voyage.startDate) : 0;
  const eyebrow = !voyage
    ? null
    : daysUntil > 0
      ? `Départ dans ${plural(daysUntil, 'jour', 'jours')}`
      : voyage.status === 'active'
        ? 'En cours'
        : null;

  const first = flights[0];
  const returnLabel =
    flights.length === 1 && first.origin && first.destination
      ? `Vol retour ${first.destination} → ${first.origin} à réserver`
      : flights.length === 0
        ? 'Réserver un vol'
        : null;
  const openFlights = () =>
    router.push({ pathname: '/vols', params: { voyageId } } as unknown as Href);

  return (
    <View>
      {/* ── Héro 290 ── */}
      <View style={{ height: 290 }}>
        <Image
          source={{ uri: voyage?.imageUrl || FALLBACK_IMAGE }}
          style={{ width: '100%', height: 290, resizeMode: 'cover' }}
          accessibilityIgnoresInvertColors
        />
        <LinearGradient
          colors={[`${c.bg}66`, `${c.bg}00`, c.bg]}
          locations={[0, 0.35, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View className="absolute left-4 right-4" style={{ top: insets.top + 10, zIndex: 2 }}>
          {header}
        </View>
        <View className="absolute left-[22px] right-[22px] bottom-2">
          {eyebrow ? (
            <Txt variant="section" tone="accent" style={{ fontSize: 12 }}>
              {eyebrow}
            </Txt>
          ) : null}
          <Txt variant="h1" accessibilityRole="header" numberOfLines={2}>
            {voyage?.title ?? ' '}
          </Txt>
          {voyage ? (
            <Txt variant="bodySm" tone="muted" style={{ fontSize: 13, lineHeight: 18 }}>
              {fmtRange(voyage.startDate, voyage.endDate)} ·{' '}
              {plural(voyage.travelerCount, 'voyageur', 'voyageurs')}
            </Txt>
          ) : null}
        </View>
      </View>

      {/* ── 4 tuiles ── */}
      <View className="flex-row mx-4 mt-3" style={{ gap: 8 }}>
        {TILE_ICONS.map(({ key, label, Icon: IconCmp }) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => go(key)}
            className="flex-1 min-h-[44px] rounded-[16px] bg-v-surface items-center px-1.5 py-3 active:opacity-80"
            style={{ gap: 6 }}
          >
            <IconCmp size={18} color={accentText} weight="regular" />
            <Txt variant="chip" style={{ fontSize: 12 }} numberOfLines={1} adjustsFontSizeToFit>
              {label}
            </Txt>
          </Pressable>
        ))}
      </View>

      {/* ── Vols ── */}
      {flights.map((b) => {
        const code = flightCode(b);
        const soon = b.departureAt
          ? new Date(b.departureAt).getTime() - Date.now() < 86400000 &&
            new Date(b.departureAt).getTime() > Date.now()
          : false;
        const route = `${b.origin ?? ''} → ${b.destination ?? ''}`;
        const title = code ? `${code} · ${route}` : route;
        const sub = b.departureAt ? `${fmtDow(b.departureAt)} · ${fmtTime(b.departureAt)}` : '';
        return (
          <Pressable
            key={b.id}
            accessibilityRole="button"
            accessibilityLabel={`Vol ${title}${sub ? `, ${sub}` : ''}`}
            onPress={() =>
              router.push({ pathname: '/ticket', params: { bookingId: b.id } } as unknown as Href)
            }
            className="mx-4 mt-[10px] min-h-[44px] flex-row items-center rounded-[20px] border border-v-border bg-v-surface px-4 py-[14px] active:opacity-80"
            style={{ gap: 12 }}
          >
            <View className="w-[40px] h-[40px] rounded-[12px] bg-v-accent-tint items-center justify-center">
              <AirplaneTilt size={20} color={accentText} weight="regular" />
            </View>
            <View className="flex-1">
              <Txt variant="rowTitle">{title}</Txt>
              {sub ? (
                <Txt variant="meta" tone="muted">
                  {sub}
                </Txt>
              ) : null}
            </View>
            <Txt variant="meta" tone="accent" style={{ fontFamily: fontFamily.bold }}>
              {soon ? 'Embarquement' : 'Confirmé'}
            </Txt>
          </Pressable>
        );
      })}
      {returnLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={returnLabel}
          onPress={openFlights}
          className="mx-4 mt-2 min-h-[44px] flex-row items-center rounded-[20px] border border-dashed border-v-outline px-4 py-3 active:opacity-80"
          style={{ gap: 10 }}
        >
          <Plus size={16} color={accentText} weight="regular" />
          <Txt variant="bodySm" tone="strong" className="flex-1">
            {returnLabel}
          </Txt>
          <CaretRight size={16} color={c.textMuted} weight="regular" />
        </Pressable>
      ) : null}

      {/* ── Itinéraire ── */}
      {stages.length > 0 ? (
        <>
          <View className="flex-row items-baseline justify-between px-[22px] pt-5 pb-[10px]">
            <Txt variant="section" tone="muted" accessibilityRole="header">
              Itinéraire
            </Txt>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Carnet complet"
              hitSlop={12}
              onPress={() => router.push(`/programme/${programmeId ?? voyageId}` as Href)}
              className="active:opacity-70"
            >
              <Txt variant="chip" tone="accent">
                Carnet complet
              </Txt>
            </Pressable>
          </View>
          <View className="px-[22px]">
            {stages.map((s) => {
              const nights = Math.max(0, diffDays(s.start, s.end));
              const range = s.start === s.end ? fmtDay(s.start) : fmtRange(s.start, s.end);
              return (
                <View key={`${s.city}-${s.start}`} className="flex-row" style={{ gap: 14 }}>
                  <View className="items-center">
                    <View
                      className={`w-[12px] h-[12px] rounded-full mt-1 ${s.accommodation ? 'bg-v-accent' : 'border-2 border-v-accent'}`}
                    />
                    <View className="flex-1 w-[2px] bg-v-border" />
                  </View>
                  <View className="flex-1 pb-[18px]">
                    <Txt variant="rowTitle">
                      {nights > 0 ? `${s.city} · ${plural(nights, 'nuit', 'nuits')}` : s.city}
                    </Txt>
                    <Txt variant="bodySm" tone="muted" style={{ fontSize: 13, lineHeight: 18 }}>
                      {`${range} · ${s.accommodation ?? 'hébergement à réserver'}`}
                    </Txt>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      ) : null}
    </View>
  );
}
