import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, Platform, Modal } from 'react-native';
import {
  Star, MapPin, CalendarBlank, Users, Bed, Minus, Plus, Sparkle, CheckCircle,
} from 'phosphor-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { duffelService, StayResult } from '../../services/duffelService';
import { searchCities, CityOption } from '../../utils/cityToIata';
import { Screen, Txt, Button, Input, BackButton, Alert, useTheme } from '../../components/ui';
import { PhotoBackdrop } from '../../components/explorer/PhotoBackdrop';

const toDateStr = (d: Date) => d.toISOString().split('T')[0];

const BOARD_LABELS: Record<string, string> = {
  room_only: 'Chambre seule',
  breakfast_included: 'Petit-déj inclus',
  half_board: 'Demi-pension',
  full_board: 'Pension complète',
  all_inclusive: 'Tout inclus',
};

export default function HotelsScreen() {
  const router = useRouter();
  const { c, theme, accent, accentText } = useTheme();
  const params = useLocalSearchParams<{ iataCode?: string; checkIn?: string; checkOut?: string; city?: string; hotelName?: string }>();

  const [cityText, setCityText] = useState(params.city || params.iataCode || '');
  const [iataCode, setIataCode] = useState(params.iataCode || '');
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [checkIn, setCheckIn] = useState(params.checkIn || '');
  const [checkOut, setCheckOut] = useState(params.checkOut || '');
  const [guests, setGuests] = useState(1);
  const [rooms, setRooms] = useState(1);
  const [results, setResults] = useState<StayResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Date picker
  const [showDatePicker, setShowDatePicker] = useState<'checkin' | 'checkout' | null>(null);
  const [pickerDate, setPickerDate] = useState(new Date());

  useEffect(() => {
    if (params.city) {
      const matches = searchCities(params.city);
      if (matches.length > 0) {
        setCityText(matches[0].city);
        setIataCode(matches[0].iata);
      }
    }
  }, []);

  const citySuggestions: CityOption[] = showCitySuggestions ? searchCities(cityText) : [];

  const handleSearch = async () => {
    const code = iataCode || cityText.trim().toUpperCase();
    if (!code || !checkIn || !checkOut) {
      setError('Remplissez la ville et les dates');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await duffelService.searchStays({ iataCode: code, checkIn, checkOut, guests, rooms });
      setResults(Array.isArray(data) ? data : []);
    } catch (err: any) {
      const isNotEnabled = err.message?.includes('not enabled') || err.message?.includes('403') || err.message?.includes('contact sales');
      setError(isNotEnabled
        ? "La réservation d'hôtels via Duffel n'est pas encore activée sur ce compte. Contactez Duffel pour l'activer : duffel.com/contact-us"
        : err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating: number) => (
    <View className="flex-row" accessible accessibilityLabel={`${rating} étoiles sur 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={12} color={i < rating ? '#F5C451' : c.outline} weight={i < rating ? 'fill' : 'regular'} />
      ))}
    </View>
  );

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

  const renderResult = (item: StayResult) => {
    const photo = item.accommodation.photos?.[0]?.url;
    const cheapestRate = item.rates?.[0];
    const cancellable = !!cheapestRate?.conditions?.cancellation?.allowed;
    const nights = checkIn && checkOut
      ? Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000)
      : 1;
    const city = item.accommodation.location?.address?.city;

    return (
      <Pressable
        key={item.id}
        accessibilityRole="button"
        accessibilityLabel={`${item.accommodation.name}${city ? `, ${city}` : ''}, ${item.cheapest_rate_total_amount} ${item.cheapest_rate_currency} pour ${nights} nuit${nights > 1 ? 's' : ''}`}
        className="bg-v-surface rounded-[24px] mb-4 border border-v-border overflow-hidden active:opacity-85"
        onPress={() => router.push({ pathname: '/booking-hotel', params: { stayId: item.id, rateId: cheapestRate?.id, hotelName: item.accommodation.name, checkIn, checkOut, amount: cheapestRate?.total_amount, currency: cheapestRate?.total_currency } } as any)}
      >
        <PhotoBackdrop uri={photo} scrim="none" style={{ height: 170 }}>
          {!photo ? (
            <View className="absolute inset-0 items-center justify-center">
              <Bed size={40} color={c.textFaint} />
            </View>
          ) : null}
          {cancellable ? (
            <View
              className="absolute flex-row items-center rounded-full"
              style={{ top: 12, left: 12, height: 28, paddingHorizontal: 12, backgroundColor: accent }}
            >
              <Txt variant="badge" tone="onaccent">Annulation gratuite</Txt>
            </View>
          ) : null}
        </PhotoBackdrop>

        <View className="p-4">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-3">
              <Txt variant="cardTitle" numberOfLines={2}>
                {item.accommodation.name}
              </Txt>
              {city ? (
                <Txt variant="meta" tone="muted" className="mt-1" numberOfLines={1}>
                  {city}
                </Txt>
              ) : null}
              <View className="mt-2">{renderStars(item.accommodation.rating)}</View>
            </View>
            <View className="items-end">
              <Txt variant="cardTitle">
                {item.cheapest_rate_total_amount} {item.cheapest_rate_currency}
              </Txt>
              <Txt variant="meta" tone="muted">{nights} nuit{nights > 1 ? 's' : ''}</Txt>
            </View>
          </View>

          {cheapestRate ? (
            <View className="flex-row items-center mt-3 pt-3 border-t border-v-border">
              <Txt variant="meta" tone="muted" className="flex-1" numberOfLines={2}>
                {BOARD_LABELS[cheapestRate.board_type] || cheapestRate.board_type}
                {' · '}{cheapestRate.room_type?.name}
              </Txt>
              {cancellable ? (
                <View className="flex-row items-center ml-2">
                  <CheckCircle size={14} color={accentText} weight="fill" />
                  <Txt variant="meta" tone="accent" className="ml-1">Remboursable</Txt>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </Pressable>
    );
  };

  const dateField = (kind: 'checkin' | 'checkout', label: string, value: string, placeholder: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} : ${value ? fmtDate(value) : 'non renseignée'}`}
      className="flex-1 h-[54px] bg-v-surface rounded-[16px] px-4 border border-v-border flex-row items-center justify-between active:opacity-80"
      onPress={() => { setPickerDate(value ? new Date(value) : new Date()); setShowDatePicker(kind); }}
    >
      <View className="flex-1">
        <Txt variant="meta" tone="muted">{label}</Txt>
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
      <Txt variant="meta" tone="muted" className="ml-1.5 flex-1" numberOfLines={1}>{label}</Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Moins de ${label.toLowerCase()}`}
        disabled={value <= 1}
        onPress={() => setValue(Math.max(1, value - 1))}
        className={`w-[44px] h-[44px] items-center justify-center ${value <= 1 ? 'opacity-40' : 'active:opacity-70'}`}
      >
        <Minus size={18} color={accentText} weight="bold" />
      </Pressable>
      <Txt variant="rowTitle" accessibilityLabel={`${value} ${label.toLowerCase()}`}>{value}</Txt>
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
      <View className="px-4 pt-4 pb-4 flex-row items-center">
        <BackButton />
        <View className="ml-3 flex-1">
          <Txt variant="pageTitle" numberOfLines={1}>Établissements</Txt>
          <Txt variant="bodySm" tone="muted" numberOfLines={1}>
            {checkIn && checkOut ? `${fmtDate(checkIn)} – ${fmtDate(checkOut)}` : 'Rechercher un hôtel'}
          </Txt>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 }}>
        {!!params.hotelName && (
          <View className="mx-4 mb-4 bg-v-accent-tint rounded-[20px] p-4 border border-v-accent flex-row items-center">
            <Sparkle size={18} color={accentText} weight="fill" />
            <View className="ml-3 flex-1">
              <Txt variant="section" tone="accent" className="mb-0.5">Suggéré par KIKO</Txt>
              <Txt variant="rowTitle">{params.hotelName}</Txt>
            </View>
          </View>
        )}

        <View className="px-4">
          <Input
            label="Ville de destination"
            value={cityText}
            onChangeText={t => { setCityText(t); setIataCode(''); setShowCitySuggestions(true); }}
            onFocus={() => setShowCitySuggestions(true)}
            placeholder="Tokyo, Paris, TYO, PAR…"
            autoCapitalize="words"
          />
          {citySuggestions.length > 0 && (
            <View className="mb-4 -mt-2 bg-v-surface rounded-[16px] border border-v-border overflow-hidden">
              {citySuggestions.map(cty => (
                <Pressable
                  key={cty.iata + cty.city}
                  accessibilityRole="button"
                  accessibilityLabel={`${cty.city}, ${cty.country}, code ${cty.iata}`}
                  onPress={() => { setCityText(cty.city); setIataCode(cty.iata); setShowCitySuggestions(false); }}
                  className="flex-row items-center px-4 min-h-[48px] border-b border-v-border active:opacity-70"
                >
                  <MapPin size={16} color={accentText} />
                  <Txt variant="rowTitle" className="ml-2">{cty.city}</Txt>
                  <Txt variant="meta" tone="muted" className="ml-1 flex-1" numberOfLines={1}>· {cty.country}</Txt>
                  <View className="bg-v-accent-tint rounded-full px-2.5 h-[22px] justify-center">
                    <Txt variant="badge" tone="accent">{cty.iata}</Txt>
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

          {/* DateTimePicker natif */}
          {showDatePicker && (
            Platform.OS === 'android' ? (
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
                <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(5,6,7,0.45)' }}>
                  <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                      <Pressable accessibilityRole="button" className="min-h-[44px] justify-center" onPress={() => setShowDatePicker(null)}>
                        <Txt variant="label" tone="accent">Annuler</Txt>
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
                        <Txt variant="label" tone="accent">OK</Txt>
                      </Pressable>
                    </View>
                    <DateTimePicker
                      value={pickerDate}
                      mode="date"
                      display="spinner"
                      themeVariant={theme}
                      minimumDate={new Date()}
                      onChange={(_, date) => { if (date) setPickerDate(date); }}
                      style={{ height: 200 }}
                    />
                  </View>
                </View>
              </Modal>
            )
          )}

          <View className="flex-row mb-4" style={{ gap: 12 }}>
            {stepper('Voyageurs', Users, guests, setGuests)}
            {stepper('Chambres', Bed, rooms, setRooms)}
          </View>

          {error ? <Alert message={error} className="mb-4" /> : null}

          <Button label={loading ? 'Recherche…' : 'Rechercher'} loading={loading} onPress={handleSearch} />
        </View>

        {results.length > 0 && (
          <View className="px-4 mt-8">
            <Txt variant="section" tone="muted" className="mb-3">
              {results.length} hôtel{results.length > 1 ? 's' : ''} disponible{results.length > 1 ? 's' : ''}
            </Txt>
            {results.map(renderResult)}
          </View>
        )}

        {!loading && results.length === 0 && iataCode ? (
          <View className="items-center py-16">
            <Bed size={48} color={c.textFaint} />
            <Txt tone="muted" className="mt-4">Aucun hôtel trouvé</Txt>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
