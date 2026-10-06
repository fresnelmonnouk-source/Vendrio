import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { CalendarBlank, CheckCircle, IdentificationCard, LockSimple } from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Alert } from 'react-native';

import { Chip } from '../../components/trip/Chip';
import { DatePickerSheet } from '../../components/trip/DatePickerSheet';
import { PrimaryCta } from '../../components/trip/PrimaryCta';
import { RowCard } from '../../components/trip/RowCard';
import { ScreenHeader } from '../../components/trip/ScreenHeader';
import { SectionLabel } from '../../components/trip/SectionLabel';
import { fmtAmount, fmtDuration, fmtTime, plural } from '../../components/trip/format';
import { Screen, Txt, Input, useTheme } from '../../components/ui';
import { fontFamily } from '../../constants/theme';
import { duffelService } from '../../services/duffelService';
import { passportService } from '../../services/passportService';

const toDateStr = (d: Date) => d.toISOString().split('T')[0];

interface PassengerForm {
  given_name: string;
  family_name: string;
  born_on: string;
  email: string;
  phone_number: string;
  gender: 'male' | 'female';
  title: 'mr' | 'ms' | 'mrs' | 'miss' | 'dr';
}

const emptyPassenger = (): PassengerForm => ({
  given_name: '',
  family_name: '',
  born_on: '',
  email: '',
  phone_number: '',
  gender: 'male',
  title: 'mr',
});

interface FlightSummary {
  carrier: string;
  flightNo: string;
  depAt: string;
  depIata: string;
  arrAt: string;
  arrIata: string;
  duration: string;
  stops: number;
}

const dayShort = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }).replace('.', '');

export default function BookingFlightScreen() {
  const router = useRouter();
  const { accentText, onAccent } = useTheme();
  const params = useLocalSearchParams<{
    offerId: string;
    offerRequestId: string;
    amount: string;
    currency: string;
    passengerIds: string;
    voyageId?: string;
    summary?: string;
  }>();
  // Les params de navigation arrivent typés `string | undefined` : on les normalise
  // en chaînes pour le reste de l'écran (les champs requis sont revérifiés par validate()).
  const offerId = params.offerId ?? '';
  const amount = params.amount ?? '';
  const currency = params.currency ?? '';
  const voyageId = params.voyageId;

  const duffelPassengerIds: string[] = params.passengerIds ? JSON.parse(params.passengerIds) : [];
  let summary: FlightSummary | null = null;
  try {
    summary = params.summary ? (JSON.parse(params.summary) as FlightSummary) : null;
  } catch {
    summary = null;
  }

  const [passengers, setPassengers] = useState<PassengerForm[]>(() =>
    Array.from({ length: Math.max(1, duffelPassengerIds.length) }, emptyPassenger),
  );
  const [fromPassport, setFromPassport] = useState<number[]>([]);
  const [open, setOpen] = useState<number | null>(0);
  const [loading, setLoading] = useState(false);
  const [datePickerIdx, setDatePickerIdx] = useState<number | null>(null);

  // Préremplit le 1er passager depuis le passeport scanné du voyage
  useEffect(() => {
    if (!voyageId) return;
    passportService.getPassportForVoyage(voyageId).then(({ data }: any) => {
      if (!data) return;
      setPassengers((prev) =>
        prev.map((p, i) =>
          i === 0 && !p.given_name && !p.family_name
            ? {
                ...p,
                given_name: data.firstName ?? '',
                family_name: data.lastName ?? '',
                born_on: data.birthDate ? String(data.birthDate).slice(0, 10) : '',
                gender: data.gender === 'F' ? 'female' : 'male',
                title: data.gender === 'F' ? 'ms' : 'mr',
              }
            : p,
        ),
      );
      setFromPassport((prev) => (prev.includes(0) ? prev : [...prev, 0]));
    });
  }, [voyageId]);

  const updatePassenger = (index: number, field: keyof PassengerForm, value: string) => {
    setPassengers((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  };

  const isComplete = (p: PassengerForm) =>
    !!p.given_name.trim() &&
    !!p.family_name.trim() &&
    /^\d{4}-\d{2}-\d{2}$/.test(p.born_on) &&
    p.email.includes('@') &&
    !!p.phone_number.trim();

  const validate = (): string | null => {
    for (const [i, p] of passengers.entries()) {
      if (!p.given_name.trim()) return `Passager ${i + 1} : prénom requis`;
      if (!p.family_name.trim()) return `Passager ${i + 1} : nom requis`;
      if (!p.born_on.match(/^\d{4}-\d{2}-\d{2}$/))
        return `Passager ${i + 1} : date de naissance invalide (YYYY-MM-DD)`;
      if (!p.email.includes('@')) return `Passager ${i + 1} : email invalide`;
      if (!p.phone_number.trim()) return `Passager ${i + 1} : téléphone requis`;
    }
    return null;
  };

  const handleBook = async () => {
    const err = validate();
    if (err) {
      Alert.alert('Champs manquants', err);
      const bad = passengers.findIndex((p) => !isComplete(p));
      if (bad >= 0) setOpen(bad);
      return;
    }

    setLoading(true);
    try {
      const booking = await duffelService.bookFlight({
        offerId,
        passengers: passengers.map((p, i) => ({
          id: duffelPassengerIds[i] ?? `passenger-${i}`,
          ...p,
        })),
        amount,
        currency: currency || 'EUR',
        voyageId: voyageId || undefined,
      });
      router.replace({ pathname: '/ticket', params: { bookingId: booking.id } } as unknown as Href);
    } catch (err: any) {
      const isDuffelServerError =
        err.message?.includes('Something went wrong') || err.message?.includes('request_id');
      Alert.alert(
        'Réservation impossible',
        isDuffelServerError
          ? "Cette offre n'est plus disponible à la réservation. Veuillez relancer une recherche pour obtenir de nouvelles offres."
          : err.message,
        [
          isDuffelServerError
            ? { text: 'Nouvelle recherche', onPress: () => router.back() }
            : { text: 'OK' },
        ],
      );
    } finally {
      setLoading(false);
    }
  };

  const total = fmtAmount(amount, currency || 'EUR');

  return (
    <Screen>
      <ScreenHeader
        title="Votre vol"
        subtitle={summary ? `${summary.carrier} · ${summary.flightNo}` : undefined}
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 20,
          gap: 12,
        }}
      >
        {/* Récap trajet */}
        {summary ? (
          <View
            className="flex-row items-center rounded-[20px] border border-v-border bg-v-surface p-4"
            style={{ gap: 10 }}
          >
            <View>
              <Txt variant="pageTitle" style={{ fontSize: 22, lineHeight: 28 }}>
                {fmtTime(summary.depAt)}
              </Txt>
              <Txt
                variant="meta"
                tone="muted"
              >{`${summary.depIata} · ${dayShort(summary.depAt)}`}</Txt>
            </View>
            <Txt
              variant="meta"
              tone="accent"
              className="flex-1 text-center"
              style={{ fontFamily: fontFamily.bold }}
            >
              {`${summary.stops === 0 ? 'Direct' : plural(summary.stops, 'escale', 'escales')} · ${fmtDuration(summary.duration)}`}
            </Txt>
            <View className="items-end">
              <Txt variant="pageTitle" style={{ fontSize: 22, lineHeight: 28 }}>
                {fmtTime(summary.arrAt)}
              </Txt>
              <Txt
                variant="meta"
                tone="muted"
              >{`${summary.arrIata} · ${dayShort(summary.arrAt)}`}</Txt>
            </View>
          </View>
        ) : null}

        <SectionLabel className="px-1 pt-1">Passagers</SectionLabel>
        {passengers.map((p, idx) => {
          const name = `${p.given_name} ${p.family_name}`.trim();
          const done = isComplete(p);
          const expanded = open === idx;
          return (
            <View key={idx} style={{ gap: 8 }}>
              <RowCard
                title={name || `Passager ${idx + 1}`}
                subtitle={
                  fromPassport.includes(idx)
                    ? 'Rempli depuis le passeport scanné'
                    : done
                      ? 'Informations complètes'
                      : 'À compléter'
                }
                leading={<IdentificationCard size={20} color={accentText} weight="regular" />}
                trailing={
                  done ? <CheckCircle size={20} color={accentText} weight="fill" /> : undefined
                }
                onPress={() => setOpen(expanded ? null : idx)}
              />
              {expanded ? (
                <View className="rounded-[18px] border border-v-border bg-v-surface px-[14px] pt-4 pb-1">
                  <View className="flex-row mb-4" style={{ gap: 8 }}>
                    {(['male', 'female'] as const).map((g) => (
                      <Chip
                        key={g}
                        label={g === 'male' ? 'Homme' : 'Femme'}
                        selected={p.gender === g}
                        onPress={() => {
                          updatePassenger(idx, 'gender', g);
                          updatePassenger(idx, 'title', g === 'male' ? 'mr' : 'ms');
                        }}
                      />
                    ))}
                  </View>
                  <Input
                    label="Prénom"
                    value={p.given_name}
                    onChangeText={(v) => updatePassenger(idx, 'given_name', v)}
                    autoCapitalize="words"
                  />
                  <Input
                    label="Nom"
                    value={p.family_name}
                    onChangeText={(v) => updatePassenger(idx, 'family_name', v)}
                    autoCapitalize="words"
                  />
                  <View className="mb-4">
                    <Txt variant="label" tone="muted" className="mb-2 ml-1">
                      Date de naissance
                    </Txt>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Date de naissance : ${p.born_on ? new Date(p.born_on).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'à sélectionner'}`}
                      onPress={() => setDatePickerIdx(idx)}
                      className="h-[54px] rounded-[16px] border border-v-border bg-v-surface flex-row items-center justify-between px-4 active:opacity-80"
                    >
                      <Txt variant="body" tone={p.born_on ? 'text' : 'faint'}>
                        {p.born_on
                          ? new Date(p.born_on).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })
                          : 'Sélectionner…'}
                      </Txt>
                      <CalendarBlank size={18} color={accentText} weight="regular" />
                    </Pressable>
                  </View>
                  <Input
                    label="Email"
                    value={p.email}
                    onChangeText={(v) => updatePassenger(idx, 'email', v)}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                  <Input
                    label="Téléphone (avec indicatif)"
                    value={p.phone_number}
                    onChangeText={(v) => updatePassenger(idx, 'phone_number', v)}
                    keyboardType="phone-pad"
                    placeholder="+33…"
                  />
                </View>
              ) : null}
            </View>
          );
        })}

        {/* Prix */}
        <View className="rounded-[20px] border border-v-border bg-v-surface px-4 pt-1 pb-[14px]">
          <View className="flex-row justify-between py-3 border-b border-v-border">
            <Txt variant="bodySm" tone="muted">{`Billets × ${passengers.length}`}</Txt>
            <Txt variant="bodySm" style={{ fontFamily: fontFamily.bold }}>
              {total}
            </Txt>
          </View>
          <View className="flex-row justify-between pt-3">
            <Txt variant="bodyLg" style={{ fontFamily: fontFamily.extrabold }}>
              Total
            </Txt>
            <Txt variant="bodyLg" tone="accent" style={{ fontFamily: fontFamily.extrabold }}>
              {total}
            </Txt>
          </View>
        </View>
      </ScrollView>

      <View className="px-4 pb-[30px]">
        <PrimaryCta
          label={`Payer ${total}`}
          loading={loading}
          icon={<LockSimple size={18} color={onAccent} weight="regular" />}
          onPress={handleBook}
        />
      </View>

      <DatePickerSheet
        visible={datePickerIdx !== null}
        value={
          datePickerIdx !== null && passengers[datePickerIdx]?.born_on
            ? new Date(passengers[datePickerIdx].born_on)
            : new Date(2000, 0, 1)
        }
        maximumDate={new Date()}
        onClose={() => setDatePickerIdx(null)}
        onConfirm={(date) => {
          if (datePickerIdx !== null) updatePassenger(datePickerIdx, 'born_on', toDateStr(date));
          setDatePickerIdx(null);
        }}
      />
    </Screen>
  );
}
