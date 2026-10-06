import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { CalendarBlank, LockSimple } from 'phosphor-react-native';
import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';

import { DatePickerSheet } from '../../components/trip/DatePickerSheet';
import { PrimaryCta } from '../../components/trip/PrimaryCta';
import { ScreenHeader } from '../../components/trip/ScreenHeader';
import { SectionLabel } from '../../components/trip/SectionLabel';
import { TextArea } from '../../components/trip/TextArea';
import { fmtAmount, fmtDay, plural } from '../../components/trip/format';
import { Screen, Txt, Input, useTheme } from '../../components/ui';
import { fontFamily } from '../../constants/theme';
import { duffelService } from '../../services/duffelService';

const toDateStr = (d: Date) => d.toISOString().split('T')[0];

export default function BookingHotelScreen() {
  const router = useRouter();
  const { accent, accentText, onAccent } = useTheme();
  const params = useLocalSearchParams<{
    rateId: string;
    hotelName: string;
    checkIn: string;
    checkOut: string;
    amount: string;
    currency: string;
  }>();
  // Params de navigation typés `string | undefined` : normalisés en chaînes
  // (champs requis revérifiés par validate() ; les dates vides → "Invalid Date" géré à l'affichage).
  const rateId = params.rateId ?? '';
  const hotelName = params.hotelName ?? '';
  const checkIn = params.checkIn ?? '';
  const checkOut = params.checkOut ?? '';
  const amount = params.amount ?? '';
  const currency = params.currency ?? '';

  const [given_name, setGivenName] = useState('');
  const [family_name, setFamilyName] = useState('');
  const [born_on, setBornOn] = useState('');
  const [email, setEmail] = useState('');
  const [phone_number, setPhone] = useState('');
  const [special_requests, setSpecialRequests] = useState('');
  const [loading, setLoading] = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(true);
  const [quote, setQuote] = useState<any>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    duffelService
      .getStayQuote(rateId)
      .then((q) => setQuote(q))
      .catch((err) => Alert.alert('Erreur', err.message))
      .finally(() => setQuoteLoading(false));
  }, [rateId]);

  const nights =
    checkIn && checkOut
      ? Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000)
      : 1;

  const validate = (): string | null => {
    if (!given_name.trim()) return 'Prénom requis';
    if (!family_name.trim()) return 'Nom requis';
    if (!born_on.match(/^\d{4}-\d{2}-\d{2}$/)) return 'Date de naissance invalide (YYYY-MM-DD)';
    if (!email.includes('@')) return 'Email invalide';
    if (!phone_number.trim()) return 'Téléphone requis';
    return null;
  };

  const finalAmount = quote?.total_amount || amount;
  const finalCurrency = quote?.total_currency || currency || 'EUR';

  const handleBook = async () => {
    const err = validate();
    if (err) {
      Alert.alert('Champs manquants', err);
      return;
    }
    if (!quote) {
      Alert.alert('Erreur', 'Devis non disponible');
      return;
    }

    setLoading(true);
    try {
      const booking = await duffelService.bookStay({
        quoteId: quote.id,
        guests: [{ given_name, family_name, born_on, email, phone_number }],
        accommodation: { special_requests: special_requests || undefined },
        amount: quote.total_amount || amount,
        currency: quote.total_currency || currency || 'EUR',
        checkIn,
        checkOut,
      });
      router.replace({
        pathname: '/paiement-reussi',
        params: {
          items: JSON.stringify([
            { label: hotelName, amount: String(finalAmount), currency: finalCurrency },
          ]),
          bookingId: booking.id,
        },
      } as unknown as Href);
    } catch (err: any) {
      Alert.alert('Erreur de réservation', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (quoteLoading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={accent} />
          <Txt variant="body" tone="muted" className="mt-3">
            Vérification des disponibilités…
          </Txt>
        </View>
      </Screen>
    );
  }

  const total = fmtAmount(finalAmount, finalCurrency);

  return (
    <Screen>
      <ScreenHeader
        title={hotelName || 'Hôtel'}
        subtitle={
          checkIn && checkOut
            ? `${fmtDay(checkIn)} – ${fmtDay(checkOut)} · ${plural(nights, 'nuit', 'nuits')}`
            : plural(nights, 'nuit', 'nuits')
        }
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
        {/* Séjour */}
        <View
          className="flex-row items-center rounded-[20px] border border-v-border bg-v-surface p-4"
          style={{ gap: 10 }}
        >
          <View>
            <Txt variant="meta" tone="muted">
              Arrivée
            </Txt>
            <Txt variant="pageTitle" style={{ fontSize: 17, lineHeight: 22 }}>
              {checkIn ? fmtDay(checkIn) : '—'}
            </Txt>
          </View>
          <Txt
            variant="meta"
            tone="accent"
            className="flex-1 text-center"
            style={{ fontFamily: fontFamily.bold }}
          >
            {plural(nights, 'nuit', 'nuits')}
          </Txt>
          <View className="items-end">
            <Txt variant="meta" tone="muted">
              Départ
            </Txt>
            <Txt variant="pageTitle" style={{ fontSize: 17, lineHeight: 22 }}>
              {checkOut ? fmtDay(checkOut) : '—'}
            </Txt>
          </View>
        </View>

        <SectionLabel className="px-1 pt-1">Voyageur principal</SectionLabel>
        <View className="rounded-[18px] border border-v-border bg-v-surface px-[14px] pt-4 pb-1">
          <Input
            label="Prénom"
            value={given_name}
            onChangeText={setGivenName}
            autoCapitalize="words"
          />
          <Input
            label="Nom"
            value={family_name}
            onChangeText={setFamilyName}
            autoCapitalize="words"
          />
          <View className="mb-4">
            <Txt variant="label" tone="muted" className="mb-2 ml-1">
              Date de naissance
            </Txt>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Date de naissance : ${born_on ? new Date(born_on).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'à sélectionner'}`}
              onPress={() => setShowDatePicker(true)}
              className="h-[54px] rounded-[16px] border border-v-border bg-v-surface flex-row items-center justify-between px-4 active:opacity-80"
            >
              <Txt variant="body" tone={born_on ? 'text' : 'faint'}>
                {born_on
                  ? new Date(born_on).toLocaleDateString('fr-FR', {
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
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Input
            label="Téléphone (avec indicatif)"
            value={phone_number}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+33…"
          />
        </View>

        <TextArea
          label="Demandes spéciales (optionnel)"
          value={special_requests}
          onChangeText={setSpecialRequests}
          placeholder="Chambre haute, lit bébé, arrivée tardive…"
          minHeight={80}
        />

        {/* Prix */}
        <View className="rounded-[20px] border border-v-border bg-v-surface px-4 py-[14px]">
          <View className="flex-row justify-between">
            <Txt variant="bodyLg" style={{ fontFamily: fontFamily.extrabold }}>
              Total
            </Txt>
            <Txt variant="bodyLg" tone="accent" style={{ fontFamily: fontFamily.extrabold }}>
              {total}
            </Txt>
          </View>
          <Txt variant="meta" tone="faint" className="mt-1">
            {`${plural(nights, 'nuit', 'nuits')} · taxes incluses`}
          </Txt>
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
        visible={showDatePicker}
        value={born_on ? new Date(born_on) : new Date(2000, 0, 1)}
        maximumDate={new Date()}
        onClose={() => setShowDatePicker(false)}
        onConfirm={(date) => {
          setBornOn(toDateStr(date));
          setShowDatePicker(false);
        }}
      />
    </Screen>
  );
}
