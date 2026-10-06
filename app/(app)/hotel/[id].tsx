// Détail d'un établissement (maquette « Détail prestation ») : alimenté par les paramètres du résultat de recherche.
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Bed } from 'phosphor-react-native';
import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhotoBackdrop } from '../../../components/explorer/PhotoBackdrop';
import { PhotoBackButton } from '../../../components/explorer/PhotoRoundButton';
import { Txt, useTheme } from '../../../components/ui';
import { colors, fontFamily } from '../../../constants/theme';

const BOARD_LABELS: Record<string, string> = {
  room_only: 'Chambre seule',
  breakfast_included: 'Petit-déj. inclus',
  half_board: 'Demi-pension',
  full_board: 'Pension complète',
  all_inclusive: 'Tout inclus',
};

const AMENITY_LABELS: Record<string, string> = {
  wifi: 'Wi-Fi',
  parking: 'Parking',
  pool: 'Piscine',
  spa: 'Spa',
  gym: 'Salle de sport',
  restaurant: 'Restaurant',
  bar: 'Bar',
  air_conditioning: 'Climatisation',
  breakfast: 'Petit-déjeuner',
  pets_allowed: 'Animaux acceptés',
};

const fmtPrice = (amount: number, currency: string) => {
  try {
    return amount.toLocaleString('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    });
  } catch {
    return `${Math.round(amount)} ${currency}`;
  }
};

type P = Record<
  | 'id'
  | 'rateId'
  | 'hotelName'
  | 'city'
  | 'address'
  | 'photo'
  | 'rating'
  | 'perNight'
  | 'currency'
  | 'checkIn'
  | 'checkOut'
  | 'amount'
  | 'rateCurrency'
  | 'board'
  | 'room'
  | 'cancellable'
  | 'amenities',
  string | undefined
>;

export default function HotelDetailScreen() {
  const p = useLocalSearchParams() as unknown as P;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c } = useTheme();

  const name = p.hotelName || 'Établissement';
  const monogram = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');
  const rating = Number(p.rating) || 0;
  const perNight = Number(p.perNight);
  const priceLabel =
    Number.isFinite(perNight) && perNight > 0 ? fmtPrice(perNight, p.currency || 'EUR') : '';
  const cancellable = !!p.cancellable;
  const place = [p.address, p.city].filter(Boolean).join(', ');

  const perks = [
    p.board ? (BOARD_LABELS[p.board] ?? p.board) : '',
    cancellable ? 'Annulation gratuite' : '',
    p.room ?? '',
    ...(p.amenities ? p.amenities.split(',').map((a) => AMENITY_LABELS[a] ?? '') : []),
  ]
    .filter(Boolean)
    .slice(0, 6);

  const book = () =>
    router.push({
      pathname: '/booking-hotel',
      params: {
        stayId: p.id,
        rateId: p.rateId,
        hotelName: name,
        checkIn: p.checkIn,
        checkOut: p.checkOut,
        amount: p.amount,
        currency: p.rateCurrency,
      },
    } as Href);

  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* Hero */}
        <PhotoBackdrop uri={p.photo} scrim="both" style={{ height: 340 }}>
          {!p.photo ? (
            <View className="absolute inset-0 items-center justify-center">
              <Bed size={64} color={c.textFaint} />
            </View>
          ) : null}
          <View className="flex-1 justify-end" style={{ paddingHorizontal: 22, paddingBottom: 6 }}>
            <Txt
              tone="accent"
              numberOfLines={1}
              style={{
                fontSize: 12,
                lineHeight: 16,
                fontFamily: fontFamily.bold,
                letterSpacing: 1.44,
              }}
            >
              {`HÔTEL${p.city ? ` · ${p.city.toUpperCase()}` : ''}`}
            </Txt>
            <Txt
              accessibilityRole="header"
              numberOfLines={3}
              style={{
                fontSize: 32,
                lineHeight: 35,
                fontFamily: fontFamily.extrabold,
                letterSpacing: -0.96,
                marginTop: 6,
                color: colors.dark.text,
              }}
            >
              {name}
            </Txt>
          </View>
        </PhotoBackdrop>

        {/* Carte établissement */}
        <View
          className="bg-v-surface border border-v-border rounded-[20px] flex-row items-center"
          style={{
            marginTop: 16,
            marginHorizontal: 16,
            paddingVertical: 14,
            paddingHorizontal: 16,
            gap: 12,
          }}
        >
          <View className="w-[40px] h-[40px] rounded-[12px] bg-v-accent items-center justify-center">
            <Txt
              style={{ fontSize: 13, lineHeight: 16, fontFamily: fontFamily.extrabold }}
              tone="onaccent"
            >
              {monogram}
            </Txt>
          </View>
          <View className="flex-1">
            <Txt variant="rowTitle">Établissement partenaire</Txt>
            {rating > 0 || place ? (
              <Txt variant="meta" tone="muted" numberOfLines={2}>
                {[rating > 0 ? `★ ${rating}` : '', place].filter(Boolean).join(' · ')}
              </Txt>
            ) : null}
          </View>
        </View>

        {/* Atouts */}
        {perks.length > 0 ? (
          <View
            className="flex-row flex-wrap"
            style={{ marginTop: 14, marginHorizontal: 16, gap: 8 }}
          >
            {perks.map((perk) => (
              <View
                key={perk}
                className="bg-v-surface"
                style={{ width: '48.5%', borderRadius: 14, padding: 12 }}
              >
                <Txt variant="bodySm">{perk}</Txt>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* Retour sur photo */}
      <View pointerEvents="box-none" className="absolute" style={{ top: insets.top + 8, left: 18 }}>
        <PhotoBackButton />
      </View>

      {/* Barre prix flottante */}
      <View
        className="absolute flex-row items-center justify-between bg-v-inverse"
        style={{
          left: 16,
          right: 16,
          bottom: 30,
          height: 68,
          borderRadius: 34,
          paddingLeft: 24,
          paddingRight: 8,
        }}
      >
        <View className="flex-1 mr-2">
          {priceLabel ? (
            <Txt
              style={{
                fontSize: 20,
                lineHeight: 22,
                fontFamily: fontFamily.extrabold,
                color: c.inverseText,
              }}
            >
              {priceLabel}
            </Txt>
          ) : null}
          <Txt style={{ fontSize: 12, lineHeight: 16, color: c.textFaint }} numberOfLines={1}>
            {priceLabel ? '/nuit' : 'Tarif au moment de la réservation'}
            {cancellable ? ' · annulation gratuite' : ''}
          </Txt>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Réserver ${name}`}
          onPress={book}
          className="items-center justify-center active:opacity-85"
          style={{ height: 52, paddingHorizontal: 26, borderRadius: 26, backgroundColor: c.bg }}
        >
          <Txt style={{ fontSize: 15, lineHeight: 20, fontFamily: fontFamily.bold }}>Réserver</Txt>
        </Pressable>
      </View>
    </View>
  );
}
