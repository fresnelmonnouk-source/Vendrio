import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  AirplaneTilt,
  Bed,
  CaretRight,
  IdentificationCard,
  Plus,
  Scan,
} from 'phosphor-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator } from 'react-native';

import { FilterPill } from '../../components/trip/FilterPill';
import { RowCard } from '../../components/trip/RowCard';
import { ScreenHeader } from '../../components/trip/ScreenHeader';
import { SectionLabel } from '../../components/trip/SectionLabel';
import { fmtDow, fmtRange, plural } from '../../components/trip/format';
import { Screen, Txt, useTheme } from '../../components/ui';
import { duffelService, Booking } from '../../services/duffelService';
import { passportService } from '../../services/passportService';
import type { PassportData } from '../../types/passport';

type Filter = 'all' | 'passports' | 'tickets' | 'bookings' | 'other';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Tout' },
  { key: 'passports', label: 'Passeports' },
  { key: 'tickets', label: 'Billets' },
  { key: 'bookings', label: 'Réservations' },
  { key: 'other', label: 'Autres' },
];

// « Wallet de voyage » (maquette « Mes documents hors ligne ») : passeports, billets, réservations.
export default function WalletScreen() {
  const router = useRouter();
  const { c, accent, onAccent } = useTheme();
  const { voyageId } = useLocalSearchParams<{ voyageId?: string }>();
  const [filter, setFilter] = useState<Filter>('all');
  const [passport, setPassport] = useState<PassportData | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [list, psp] = await Promise.all([
          duffelService.listBookings().catch(() => [] as Booking[]),
          voyageId
            ? passportService
                .getPassportForVoyage(voyageId)
                .then((r: any) => r.data as PassportData | null)
                .catch(() => null)
            : Promise.resolve(null),
        ]);
        if (!alive) return;
        setBookings(voyageId ? list.filter((b) => b.voyageId === voyageId) : list);
        setPassport(psp);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [voyageId]);

  const flights = useMemo(() => bookings.filter((b) => b.type === 'flight'), [bookings]);
  const hotels = useMemo(() => bookings.filter((b) => b.type === 'hotel'), [bookings]);
  const count = (passport ? 1 : 0) + flights.length + hotels.length;

  const scan = () => router.push((voyageId ? `/passeport/${voyageId}` : '/copilot-camera') as Href);
  const openBooking = (b: Booking) =>
    router.push({ pathname: '/ticket', params: { bookingId: b.id } } as unknown as Href);

  const iconTile = (node: React.ReactNode) => (
    <View className="w-[40px] h-[40px] rounded-[12px] bg-v-border items-center justify-center">
      {node}
    </View>
  );
  const caret = <CaretRight size={16} color={c.textMuted} weight="regular" />;

  const show = (k: Filter) => filter === 'all' || filter === k;

  return (
    <Screen>
      <ScreenHeader
        title="Wallet de voyage"
        subtitle={plural(count, 'document', 'documents')}
        subtitleAccent
        trailing={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ajouter un document"
            hitSlop={2}
            onPress={scan}
            className="w-[40px] h-[40px] rounded-full bg-v-accent items-center justify-center active:opacity-80"
          >
            <Plus size={18} color={onAccent} weight="regular" />
          </Pressable>
        }
      />

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{
            gap: 8,
            paddingHorizontal: 16,
            paddingTop: 14,
            alignItems: 'center',
          }}
        >
          {FILTERS.map((f) => (
            <FilterPill
              key={f.key}
              label={f.label}
              accessibilityLabel={`Filtrer : ${f.label}`}
              selected={filter === f.key}
              onPress={() => setFilter(f.key)}
            />
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={accent} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 30,
            gap: 8,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Scanner un document. Passeport, billet, ticket, visa"
            onPress={scan}
            className="rounded-[20px] border border-v-border overflow-hidden active:opacity-90"
          >
            <LinearGradient
              colors={[`${accent}29`, c.surface]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              locations={[0, 0.7]}
              style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}
            >
              <View className="w-[48px] h-[48px] rounded-[16px] bg-v-accent items-center justify-center">
                <Scan size={24} color={onAccent} weight="regular" />
              </View>
              <View className="flex-1">
                <Txt variant="button" style={{ fontSize: 16 }}>
                  Scanner un document
                </Txt>
                <Txt variant="meta" tone="muted">
                  Passeport, billet, ticket, visa… KIKO lit les informations
                </Txt>
              </View>
            </LinearGradient>
          </Pressable>

          {count === 0 ? (
            <Txt variant="body" tone="muted" className="text-center py-10">
              Aucun document pour l'instant
            </Txt>
          ) : null}

          {show('passports') && passport ? (
            <>
              <SectionLabel className="px-1 pt-[10px] pb-[2px]">Passeports</SectionLabel>
              <RowCard
                title={`${passport.firstName} ${passport.lastName}`}
                subtitle={`Valide jusqu'en ${new Date(passport.expiryDate).getFullYear()}`}
                leading={iconTile(<IdentificationCard size={19} color={c.text} weight="regular" />)}
                trailing={caret}
                onPress={() => router.push(`/passeport/${voyageId}` as Href)}
              />
            </>
          ) : null}

          {show('tickets') && flights.length > 0 ? (
            <>
              <SectionLabel className="px-1 pt-[10px] pb-[2px]">Billets</SectionLabel>
              {flights.map((b) => (
                <RowCard
                  key={b.id}
                  title={`${b.origin ?? ''} → ${b.destination ?? ''}`}
                  subtitle={`${b.departureAt ? `${fmtDow(b.departureAt)} · ` : ''}carte d'embarquement`}
                  leading={iconTile(<AirplaneTilt size={19} color={c.text} weight="regular" />)}
                  trailing={caret}
                  onPress={() => openBooking(b)}
                />
              ))}
            </>
          ) : null}

          {show('bookings') && hotels.length > 0 ? (
            <>
              <SectionLabel className="px-1 pt-[10px] pb-[2px]">Réservations</SectionLabel>
              {hotels.map((b) => (
                <RowCard
                  key={b.id}
                  title={b.hotelName ?? 'Hôtel'}
                  subtitle={`#${b.duffelOrderId.slice(-8).toUpperCase()}${b.checkIn && b.checkOut ? ` · ${fmtRange(b.checkIn, b.checkOut)}` : ''}`}
                  leading={iconTile(<Bed size={19} color={c.text} weight="regular" />)}
                  trailing={caret}
                  onPress={() => openBooking(b)}
                />
              ))}
            </>
          ) : null}
        </ScrollView>
      )}
    </Screen>
  );
}
