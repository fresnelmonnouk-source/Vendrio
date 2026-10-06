import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { AirplaneTilt, Bed } from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator } from 'react-native';

import { PrimaryCta } from '../../components/trip/PrimaryCta';
import { ScreenHeader } from '../../components/trip/ScreenHeader';
import { fmtDay, fmtDow, fmtDuration, fmtTime } from '../../components/trip/format';
import { Screen, Txt, Button, useTheme } from '../../components/ui';
import { fontFamily } from '../../constants/theme';
import { duffelService, Booking } from '../../services/duffelService';

// Carte d'embarquement / voucher (maquette « Carte d'embarquement ») : carte crème, bandeau accent,
// trajet en grand, grille d'infos, séparateur pointillé, référence de réservation.
export default function TicketScreen() {
  const router = useRouter();
  const { accent, c } = useTheme();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }
    duffelService
      .getBooking(bookingId)
      .then((b) => {
        setBooking(b);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [bookingId]);

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={accent} />
        </View>
      </Screen>
    );
  }

  if (!booking) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center p-10">
          <Txt variant="body" tone="muted" className="text-center mb-4">
            Réservation introuvable
          </Txt>
          <Button
            label="Retour"
            variant="outline"
            small
            className="px-8"
            onPress={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  const isFlight = booking.type === 'flight';
  const raw = booking.rawData;
  const seg = raw?.slices?.[0]?.segments?.[0];
  const lastSeg = raw?.slices?.[0]?.segments?.[(raw?.slices?.[0]?.segments?.length ?? 1) - 1];
  const carrier: string = seg?.operating_carrier?.name ?? 'Vol';
  const flightNo = seg
    ? `${seg.operating_carrier?.iata_code ?? ''} ${seg.marketing_carrier_flight_number ?? ''}`.trim()
    : '';
  const pax = raw?.passengers?.[0];
  const paxName = pax
    ? `${pax.given_name?.[0] ?? ''}. ${String(pax.family_name ?? '').toUpperCase()}`.trim()
    : '—';
  const ref = `#${booking.duffelOrderId.slice(-8).toUpperCase()}`;

  // Couleurs de la carte « papier » (inverse du thème)
  const ink = c.inverseText;
  const inkSoft = `${c.inverseText}A6`;
  const inkRule = `${c.inverseText}33`;

  const details: { label: string; value: string }[] = isFlight
    ? [
        { label: 'Passager', value: paxName },
        {
          label: 'Date',
          value: booking.departureAt ? fmtDay(booking.departureAt).toUpperCase() : '—',
        },
        { label: 'Vol', value: flightNo || '—' },
        {
          label: 'Durée',
          value: raw?.slices?.[0]?.duration ? fmtDuration(raw.slices[0].duration) : '—',
        },
      ]
    : [
        {
          label: 'Voyageur',
          value: raw?.guests?.[0]
            ? `${raw.guests[0].given_name?.[0] ?? ''}. ${String(raw.guests[0].family_name ?? '').toUpperCase()}`
            : '—',
        },
        { label: 'Arrivée', value: booking.checkIn ? fmtDay(booking.checkIn).toUpperCase() : '—' },
        { label: 'Départ', value: booking.checkOut ? fmtDay(booking.checkOut).toUpperCase() : '—' },
      ];

  const goTrip = () =>
    router.push((booking.voyageId ? `/voyage/${booking.voyageId}` : '/mes-voyages') as Href);
  const goWallet = () =>
    router.push((booking.voyageId ? `/wallet?voyageId=${booking.voyageId}` : '/wallet') as Href);

  return (
    <Screen>
      <ScreenHeader
        title={isFlight ? "Carte d'embarquement" : 'Voucher hôtel'}
        subtitle="Enregistrée dans votre wallet"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 30, gap: 12 }}
      >
        <View className="rounded-[26px] overflow-hidden bg-v-inverse">
          <View className="flex-row items-center justify-between px-5 py-[14px] bg-v-accent">
            <Txt variant="button" tone="onaccent" style={{ fontSize: 15 }} numberOfLines={1}>
              {isFlight ? carrier : (booking.hotelName ?? 'Hôtel')}
            </Txt>
            <Txt variant="button" tone="onaccent" style={{ fontSize: 15 }}>
              {isFlight ? flightNo : ref}
            </Txt>
          </View>

          {isFlight ? (
            <View className="flex-row items-center justify-between p-5">
              <View>
                <Txt
                  variant="h1Hero"
                  style={{ color: ink, fontSize: 36, lineHeight: 40, letterSpacing: -0.72 }}
                >
                  {booking.origin}
                </Txt>
                <Txt variant="meta" style={{ color: inkSoft }}>
                  {`${raw?.slices?.[0]?.origin?.city_name ?? ''}${seg ? ` · ${fmtTime(seg.departing_at)}` : ''}`.replace(
                    /^ · /,
                    '',
                  )}
                </Txt>
              </View>
              <AirplaneTilt size={26} color={ink} weight="fill" />
              <View className="items-end">
                <Txt
                  variant="h1Hero"
                  style={{ color: ink, fontSize: 36, lineHeight: 40, letterSpacing: -0.72 }}
                >
                  {booking.destination}
                </Txt>
                <Txt variant="meta" style={{ color: inkSoft }}>
                  {`${raw?.slices?.[0]?.destination?.city_name ?? ''}${lastSeg ? ` · ${fmtTime(lastSeg.arriving_at)}` : ''}`.replace(
                    /^ · /,
                    '',
                  )}
                </Txt>
              </View>
            </View>
          ) : (
            <View className="p-5" style={{ gap: 6 }}>
              <Bed size={26} color={ink} weight="fill" />
              <Txt variant="cardTitle" style={{ color: ink }}>
                {booking.hotelName}
              </Txt>
              {booking.checkIn && booking.checkOut ? (
                <Txt variant="bodySm" style={{ color: inkSoft }}>
                  {`${fmtDow(booking.checkIn)} → ${fmtDow(booking.checkOut)}`}
                </Txt>
              ) : null}
            </View>
          )}

          <View className="px-5 pb-[18px] flex-row" style={{ gap: 8 }}>
            {details.map((d) => (
              <View key={d.label} className="flex-1">
                <Txt variant="meta" style={{ color: inkSoft }}>
                  {d.label}
                </Txt>
                <Txt
                  variant="rowTitle"
                  style={{ color: ink, fontFamily: fontFamily.extrabold }}
                  numberOfLines={1}
                >
                  {d.value}
                </Txt>
              </View>
            ))}
          </View>

          <View
            className="items-center p-[18px]"
            style={{ gap: 6, borderTopWidth: 2, borderStyle: 'dashed', borderTopColor: inkRule }}
          >
            <Txt variant="meta" style={{ color: inkSoft }}>
              Référence de réservation
            </Txt>
            <Txt variant="h2Heavy" style={{ color: ink, letterSpacing: 2 }}>
              {ref}
            </Txt>
            <Txt variant="meta" style={{ color: inkSoft }}>
              {`${booking.totalAmount} ${booking.currency} · ${booking.status === 'confirmed' ? 'Confirmé' : booking.status}`}
            </Txt>
          </View>
        </View>
      </ScrollView>

      <View className="flex-row px-4 pb-[30px]" style={{ gap: 10 }}>
        <PrimaryCta
          label="Wallet"
          variant="outline"
          compact
          className="flex-1"
          onPress={goWallet}
        />
        <PrimaryCta label="Mon voyage" compact className="flex-[1.4]" onPress={goTrip} />
      </View>
    </Screen>
  );
}
