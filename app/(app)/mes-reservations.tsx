import { useRouter, type Href } from 'expo-router';
import { CheckFat, Receipt } from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';

import { RowCard } from '../../components/trip/RowCard';
import { ScreenHeader } from '../../components/trip/ScreenHeader';
import { fmtDow, fmtRange, plural } from '../../components/trip/format';
import { Screen, Txt, Button, useTheme } from '../../components/ui';
import { fontFamily } from '../../constants/theme';
import { duffelService, Booking } from '../../services/duffelService';

const statusLabels: Record<string, string> = {
  confirmed: 'Confirmé',
  cancelled: 'Annulé',
  pending: 'En attente',
};

// Pastille d'état 24 (maquette) : coche pleine si confirmé, anneau pointillé si en attente.
function StatusDot({ status }: { status: string }) {
  const { onAccent } = useTheme();
  if (status === 'confirmed') {
    return (
      <View className="w-[24px] h-[24px] rounded-full bg-v-accent items-center justify-center">
        <CheckFat size={13} color={onAccent} weight="fill" />
      </View>
    );
  }
  return (
    <View
      className={`w-[24px] h-[24px] rounded-full border-2 ${status === 'cancelled' ? 'border-v-danger' : 'border-v-faint border-dashed'}`}
    />
  );
}

export default function MesReservationsScreen() {
  const router = useRouter();
  const { accent } = useTheme();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    load();
  }, []);

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await duffelService.listBookings();
      setBookings(data);
    } catch (err) {
      console.warn('[MesRéservations]', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const count = (s: string) => bookings.filter((b) => b.status === s).length;
  const summary = [
    count('confirmed') > 0
      ? `${count('confirmed')} ${count('confirmed') > 1 ? 'confirmées' : 'confirmée'}`
      : null,
    count('pending') > 0 ? `${count('pending')} en attente` : null,
    count('cancelled') > 0
      ? `${count('cancelled')} ${count('cancelled') > 1 ? 'annulées' : 'annulée'}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const describe = (b: Booking): { title: string; subtitle: string } => {
    if (b.type === 'flight') {
      return {
        title: `Vol ${b.origin ?? ''} → ${b.destination ?? ''}`,
        subtitle: b.departureAt
          ? fmtDow(b.departureAt)
          : `#${b.duffelOrderId.slice(-8).toUpperCase()}`,
      };
    }
    const nights =
      b.checkIn && b.checkOut
        ? Math.round((new Date(b.checkOut).getTime() - new Date(b.checkIn).getTime()) / 86400000)
        : 0;
    return {
      title: b.hotelName ?? 'Hôtel',
      subtitle:
        b.checkIn && b.checkOut
          ? `${fmtRange(b.checkIn, b.checkOut)}${nights > 0 ? ` · ${plural(nights, 'nuit', 'nuits')}` : ''}`
          : '',
    };
  };

  return (
    <Screen>
      <ScreenHeader title="Réservations" subtitle={summary || undefined} />

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={accent} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 30,
            gap: 10,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={accent}
            />
          }
        >
          {bookings.length === 0 ? (
            <View className="items-center py-20">
              <Receipt size={56} color={accent} weight="regular" />
              <Txt variant="body" tone="muted" className="mt-4 text-center">
                Aucune réservation pour l'instant
              </Txt>
              <View className="flex-row mt-6" style={{ gap: 12 }}>
                <Button
                  label="Vols"
                  small
                  className="px-6"
                  onPress={() => router.push('/vols' as Href)}
                />
                <Button
                  label="Hôtels"
                  small
                  variant="outline"
                  className="px-6"
                  onPress={() => router.push('/hotels' as Href)}
                />
              </View>
            </View>
          ) : (
            bookings.map((b) => {
              const { title, subtitle } = describe(b);
              return (
                <RowCard
                  key={b.id}
                  title={title}
                  subtitle={subtitle}
                  leading={<StatusDot status={b.status} />}
                  trailing={
                    <Txt
                      variant="meta"
                      tone={
                        b.status === 'confirmed'
                          ? 'accent'
                          : b.status === 'cancelled'
                            ? 'danger'
                            : 'muted'
                      }
                      style={{ fontFamily: fontFamily.bold }}
                    >
                      {statusLabels[b.status] ?? b.status}
                    </Txt>
                  }
                  onPress={() =>
                    router.push({
                      pathname: '/ticket',
                      params: { bookingId: b.id },
                    } as unknown as Href)
                  }
                  accessibilityLabel={`${title}. ${subtitle}. ${statusLabels[b.status] ?? b.status}`}
                />
              );
            })
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
