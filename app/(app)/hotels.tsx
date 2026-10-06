import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import {
  MapPin,
  CalendarBlank,
  Users,
  Bed,
  Minus,
  Plus,
  Sparkle,
  SlidersHorizontal,
} from 'phosphor-react-native';
import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, Platform, Modal, ActivityIndicator } from 'react-native';

import { PhotoBackdrop } from '../../components/explorer/PhotoBackdrop';
import { SegmentedInverse } from '../../components/explorer/SegmentedInverse';
import {
  Screen,
  Txt,
  Button,
  Input,
  BackButton,
  IconButton,
  Alert,
  useTheme,
} from '../../components/ui';
import { fontFamily } from '../../constants/theme';
import { duffelService, StayResult } from '../../services/duffelService';
import { searchCities, CityOption } from '../../utils/cityToIata';

const toDateStr = (d: Date) => d.toISOString().split('T')[0];

type OfferTab = 'stay' | 'food' | 'activity';
const TABS: { key: OfferTab; label: string }[] = [
  { key: 'stay', label: 'Hébergement' },
  { key: 'food', label: 'Restaurants' },
  { key: 'activity', label: 'Activités' },
];

// Prix formaté dans sa devise (« 218 € »), repli « 218 EUR » si la devise est inconnue.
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

export default function HotelsScreen() {
  const router = useRouter();
  const { c, theme, accent, accentText } = useTheme();
  const params = useLocalSearchParams<{
    iataCode?: string;
    checkIn?: string;
    checkOut?: string;
    city?: string;
    hotelName?: string;
  }>();

  const [cityText, setCityText] = useState(params.city || params.iataCode || '');
  const [iataCode, setIataCode] = useState(params.iataCode || '');
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [checkIn, setCheckIn] = useState(params.checkIn || '');
  const [checkOut, setCheckOut] = useState(params.checkOut || '');
  const [guests, setGuests] = useState(1);
  const [rooms, setRooms] = useState(1);
  const [results, setResults] = useState<StayResult[]>([]);
  const autoStart = !!(params.checkIn && params.checkOut && (params.city || params.iataCode));
  const [loading, setLoading] = useState(autoStart);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<OfferTab>('stay');
  // Formulaire de recherche dans un panneau (bouton filtre) ; ouvert d'emblée si rien n'est pré-rempli.
  const [showForm, setShowForm] = useState(!autoStart);

  // Date picker
  const [showDatePicker, setShowDatePicker] = useState<'checkin' | 'checkout' | null>(null);
  const [pickerDate, setPickerDate] = useState(new Date());

  useEffect(() => {
    let code = params.iataCode || '';
    if (params.city) {
      const matches = searchCities(params.city);
      if (matches.length > 0) {
        setCityText(matches[0].city);
        setIataCode(matches[0].iata);
        code = matches[0].iata;
      }
    }
    // Arrivée avec ville + dates : on affiche directement la liste de résultats.
    if (code && params.checkIn && params.checkOut) runSearch(code, params.checkIn, params.checkOut);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const citySuggestions: CityOption[] = showCitySuggestions ? searchCities(cityText) : [];

  const runSearch = async (code: string, from: string, to: string) => {
    setError('');
    setLoading(true);
    try {
      const data = await duffelService.searchStays({
        iataCode: code,
        checkIn: from,
        checkOut: to,
        guests,
        rooms,
      });
      setResults(Array.isArray(data) ? data : []);
      setShowForm(false);
    } catch (err: any) {
      const isNotEnabled =
        err.message?.includes('not enabled') ||
        err.message?.includes('403') ||
        err.message?.includes('contact sales');
      setError(
        isNotEnabled
          ? "La réservation d'hôtels via Duffel n'est pas encore activée sur ce compte. Contactez Duffel pour l'activer : duffel.com/contact-us"
          : err.message,
      );
      setShowForm(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    const code = iataCode || cityText.trim().toUpperCase();
    if (!code || !checkIn || !checkOut) {
      setError('Remplissez la ville et les dates');
      return;
    }
    runSearch(code, checkIn, checkOut);
  };

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

  // « 15 juin – 27 juin » (sans l'année) pour le sous-titre.
  const fmtShort = (d: string) =>
    new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const subtitle =
    [cityText.trim(), checkIn && checkOut ? `${fmtShort(checkIn)} – ${fmtShort(checkOut)}` : '']
      .filter(Boolean)
      .join(' · ') || 'Rechercher un hôtel';

  const renderResult = (item: StayResult) => {
    const photo = item.accommodation.photos?.[0]?.url;
    const cheapestRate = item.rates?.[0];
    const cancellable = !!cheapestRate?.conditions?.cancellation?.allowed;
    const nights =
      checkIn && checkOut
        ? Math.max(
            1,
            Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000),
          )
        : 1;
    const city = item.accommodation.location?.address?.city;
    const total = parseFloat(item.cheapest_rate_total_amount);
    const perNight = Number.isFinite(total) ? total / nights : NaN;
    const priceLabel = Number.isFinite(perNight)
      ? fmtPrice(perNight, item.cheapest_rate_currency)
      : item.cheapest_rate_total_amount;
    const rating = item.accommodation.rating;
    const sub = [city, rating ? `★ ${rating}` : ''].filter(Boolean).join(' · ');
    const amenities = (item.accommodation.amenities ?? [])
      .map((a) => a.type)
      .slice(0, 6)
      .join(',');

    return (
      <Pressable
        key={item.id}
        accessibilityRole="button"
        accessibilityLabel={`${item.accommodation.name}${city ? `, ${city}` : ''}, ${priceLabel} par nuit`}
        className="bg-v-surface rounded-[24px] border border-v-border overflow-hidden active:opacity-85"
        style={{ marginBottom: 14 }}
        onPress={() =>
          router.push({
            pathname: '/hotel/[id]',
            params: {
              id: item.id,
              rateId: cheapestRate?.id ?? '',
              hotelName: item.accommodation.name,
              city: city ?? '',
              address: item.accommodation.location?.address?.line_one ?? '',
              photo: photo ?? '',
              rating: String(rating ?? 0),
              perNight: Number.isFinite(perNight) ? String(Math.round(perNight)) : '',
              currency: item.cheapest_rate_currency,
              checkIn,
              checkOut,
              amount: cheapestRate?.total_amount ?? '',
              rateCurrency: cheapestRate?.total_currency ?? '',
              board: cheapestRate?.board_type ?? '',
              room: cheapestRate?.room_type?.name ?? '',
              cancellable: cancellable ? '1' : '',
              amenities,
            },
          } as unknown as Href)
        }
      >
        <PhotoBackdrop uri={photo} scrim="none" style={{ height: 150 }}>
          {!photo ? (
            <View className="absolute inset-0 items-center justify-center">
              <Bed size={40} color={c.textFaint} />
            </View>
          ) : null}
          {cancellable ? (
            <View
              className="absolute rounded-full bg-v-accent"
              style={{ top: 12, left: 12, paddingHorizontal: 10, paddingVertical: 5 }}
            >
              <Txt variant="badge" tone="onaccent">
                Annulation gratuite
              </Txt>
            </View>
          ) : null}
        </PhotoBackdrop>

        <View
          className="flex-row items-end justify-between"
          style={{ paddingVertical: 14, paddingHorizontal: 16 }}
        >
          <View className="flex-1 mr-3">
            <Txt
              style={{ fontSize: 16, lineHeight: 21, fontFamily: fontFamily.extrabold }}
              numberOfLines={2}
            >
              {item.accommodation.name}
            </Txt>
            {sub ? (
              <Txt style={{ fontSize: 13, lineHeight: 18 }} tone="muted" numberOfLines={1}>
                {sub}
              </Txt>
            ) : null}
          </View>
          <View className="items-end">
            <Txt variant="price">{priceLabel}</Txt>
            <Txt style={{ fontSize: 11, lineHeight: 14 }} tone="muted">
              /nuit
            </Txt>
          </View>
        </View>
      </Pressable>
    );
  };

  const dateField = (
    kind: 'checkin' | 'checkout',
    label: string,
    value: string,
    placeholder: string,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} : ${value ? fmtDate(value) : 'non renseignée'}`}
      className="flex-1 h-[54px] bg-v-surface rounded-[16px] px-4 border border-v-border flex-row items-center justify-between active:opacity-80"
      onPress={() => {
        setPickerDate(value ? new Date(value) : new Date());
        setShowDatePicker(kind);
      }}
    >
      <View className="flex-1">
        <Txt variant="meta" tone="muted">
          {label}
        </Txt>
        <Txt variant="label" tone={value ? 'text' : 'faint'} numberOfLines={1}>
          {value ? fmtDate(value) : placeholder}
        </Txt>
      </View>
      <CalendarBlank size={20} color={accentText} />
    </Pressable>
  );

  const stepper = (
    label: string,
    Icon: typeof Users,
    value: number,
    setValue: (n: number) => void,
  ) => (
    <View className="flex-1 min-h-[54px] bg-v-surface rounded-[16px] pl-3 pr-1 border border-v-border flex-row items-center">
      <Icon size={16} color={c.textMuted} />
      <Txt variant="meta" tone="muted" className="ml-1.5 flex-1" numberOfLines={1}>
        {label}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Moins de ${label.toLowerCase()}`}
        disabled={value <= 1}
        onPress={() => setValue(Math.max(1, value - 1))}
        className={`w-[44px] h-[44px] items-center justify-center ${value <= 1 ? 'opacity-40' : 'active:opacity-70'}`}
      >
        <Minus size={18} color={accentText} weight="bold" />
      </Pressable>
      <Txt variant="rowTitle" accessibilityLabel={`${value} ${label.toLowerCase()}`}>
        {value}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Plus de ${label.toLowerCase()}`}
        onPress={() => setValue(value + 1)}
        className="w-[44px] h-[44px] items-center justify-center active:opacity-70"
      >
        <Plus size={18} color={accentText} weight="bold" />
      </Pressable>
    </View>
  );

  return (
    <Screen>
      <View
        className="flex-row items-center"
        style={{ paddingHorizontal: 18, paddingTop: 16, gap: 12 }}
      >
        <BackButton />
        <View className="flex-1">
          <Txt variant="pageTitle" numberOfLines={1} accessibilityRole="header">
            Établissements
          </Txt>
          <Txt style={{ fontSize: 13, lineHeight: 18 }} tone="muted" numberOfLines={1}>
            {subtitle}
          </Txt>
        </View>
        <IconButton
          accessibilityLabel={showForm ? 'Masquer les filtres' : 'Modifier la recherche'}
          onPress={() => setShowForm((v) => !v)}
        >
          <SlidersHorizontal size={20} color={c.text} weight="regular" />
        </IconButton>
      </View>

      <View style={{ marginTop: 14, marginHorizontal: 16 }}>
        <SegmentedInverse items={TABS} value={tab} onChange={setTab} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: 14, paddingBottom: 30 }}
      >
        {tab !== 'stay' ? (
          <View className="items-center py-16 px-8">
            <Sparkle size={40} color={c.textFaint} />
            <Txt tone="muted" className="mt-4 text-center">
              {tab === 'food'
                ? 'Les restaurants partenaires arrivent bientôt.'
                : 'Les activités partenaires arrivent bientôt.'}
            </Txt>
          </View>
        ) : (
          <>
            {!!params.hotelName && (
              <View className="mx-4 mb-4 bg-v-accent-tint rounded-[20px] p-4 border border-v-accent flex-row items-center">
                <Sparkle size={18} color={accentText} weight="fill" />
                <View className="ml-3 flex-1">
                  <Txt variant="section" tone="accent" className="mb-0.5">
                    Suggéré par KIKO
                  </Txt>
                  <Txt variant="rowTitle">{params.hotelName}</Txt>
                </View>
              </View>
            )}

            {showForm ? (
              <View className="px-4 mb-4">
                <Input
                  label="Ville de destination"
                  value={cityText}
                  onChangeText={(t) => {
                    setCityText(t);
                    setIataCode('');
                    setShowCitySuggestions(true);
                  }}
                  onFocus={() => setShowCitySuggestions(true)}
                  placeholder="Tokyo, Paris, TYO, PAR…"
                  autoCapitalize="words"
                />
                {citySuggestions.length > 0 && (
                  <View className="mb-4 -mt-2 bg-v-surface rounded-[16px] border border-v-border overflow-hidden">
                    {citySuggestions.map((cty) => (
                      <Pressable
                        key={cty.iata + cty.city}
                        accessibilityRole="button"
                        accessibilityLabel={`${cty.city}, ${cty.country}, code ${cty.iata}`}
                        onPress={() => {
                          setCityText(cty.city);
                          setIataCode(cty.iata);
                          setShowCitySuggestions(false);
                        }}
                        className="flex-row items-center px-4 min-h-[48px] border-b border-v-border active:opacity-70"
                      >
                        <MapPin size={16} color={accentText} />
                        <Txt variant="rowTitle" className="ml-2">
                          {cty.city}
                        </Txt>
                        <Txt variant="meta" tone="muted" className="ml-1 flex-1" numberOfLines={1}>
                          · {cty.country}
                        </Txt>
                        <View className="bg-v-accent-tint rounded-full px-2.5 h-[22px] justify-center">
                          <Txt variant="badge" tone="accent">
                            {cty.iata}
                          </Txt>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}

                {/* Dates avec calendrier */}
                <View className="flex-row mb-3" style={{ gap: 12 }}>
                  {dateField('checkin', 'Arrivée', checkIn, 'Check-in…')}
                  {dateField('checkout', 'Départ', checkOut, 'Check-out…')}
                </View>

                <View className="flex-row mb-4" style={{ gap: 12 }}>
                  {stepper('Voyageurs', Users, guests, setGuests)}
                  {stepper('Chambres', Bed, rooms, setRooms)}
                </View>

                {error ? <Alert message={error} className="mb-4" /> : null}

                <Button
                  label={loading ? 'Recherche…' : 'Rechercher'}
                  loading={loading}
                  onPress={handleSearch}
                />
              </View>
            ) : error ? (
              <View className="px-4 mb-4">
                <Alert message={error} />
              </View>
            ) : null}

            {/* DateTimePicker natif */}
            {showDatePicker &&
              (Platform.OS === 'android' ? (
                <DateTimePicker
                  value={pickerDate}
                  mode="date"
                  display="default"
                  minimumDate={new Date()}
                  onChange={(_, date) => {
                    setShowDatePicker(null);
                    if (date) {
                      if (showDatePicker === 'checkin') setCheckIn(toDateStr(date));
                      else setCheckOut(toDateStr(date));
                    }
                  }}
                />
              ) : (
                <Modal transparent animationType="slide">
                  <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim }}>
                    <View
                      style={{
                        backgroundColor: c.surface,
                        borderTopLeftRadius: 24,
                        borderTopRightRadius: 24,
                        padding: 20,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          marginBottom: 12,
                        }}
                      >
                        <Pressable
                          accessibilityRole="button"
                          className="min-h-[44px] justify-center"
                          onPress={() => setShowDatePicker(null)}
                        >
                          <Txt variant="label" tone="accent">
                            Annuler
                          </Txt>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          className="min-h-[44px] justify-center"
                          onPress={() => {
                            if (showDatePicker === 'checkin') setCheckIn(toDateStr(pickerDate));
                            else setCheckOut(toDateStr(pickerDate));
                            setShowDatePicker(null);
                          }}
                        >
                          <Txt variant="label" tone="accent">
                            OK
                          </Txt>
                        </Pressable>
                      </View>
                      <DateTimePicker
                        value={pickerDate}
                        mode="date"
                        display="spinner"
                        themeVariant={theme}
                        minimumDate={new Date()}
                        onChange={(_, date) => {
                          if (date) setPickerDate(date);
                        }}
                        style={{ height: 200 }}
                      />
                    </View>
                  </View>
                </Modal>
              ))}

            {results.length > 0 && (
              <View className="px-4">
                <Txt variant="section" tone="muted" className="mb-3">
                  {results.length} hôtel{results.length > 1 ? 's' : ''} disponible
                  {results.length > 1 ? 's' : ''}
                </Txt>
                {results.map(renderResult)}
              </View>
            )}

            {loading && results.length === 0 && !showForm ? (
              <View className="py-16">
                <ActivityIndicator color={accent} />
              </View>
            ) : null}

            {!loading && results.length === 0 && !showForm ? (
              <View className="items-center py-16">
                <Bed size={48} color={c.textFaint} />
                <Txt tone="muted" className="mt-4">
                  Aucun hôtel trouvé
                </Txt>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
