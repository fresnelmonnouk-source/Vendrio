import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import {
  AirplaneLanding,
  ArrowsDownUp,
  MagnifyingGlass,
  MapPin,
  Minus,
  Plus,
  Sparkle,
} from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, TextInput, Alert, Platform, Modal } from 'react-native';

import { FilterPill } from '../../components/trip/FilterPill';
import { KikoTip } from '../../components/trip/KikoTip';
import { PrimaryCta } from '../../components/trip/PrimaryCta';
import { RowCard } from '../../components/trip/RowCard';
import { ScreenHeader } from '../../components/trip/ScreenHeader';
import { SectionLabel } from '../../components/trip/SectionLabel';
import { Segmented } from '../../components/trip/Segmented';
import {
  fmtAmount,
  fmtDay,
  fmtDow,
  fmtDuration,
  fmtTime,
  plural,
} from '../../components/trip/format';
import { Screen, Txt, useTheme } from '../../components/ui';
import { fontFamily } from '../../constants/theme';
import { duffelService, FlightOffer } from '../../services/duffelService';
import { supabase } from '../../services/supabase';
import type { Voyage } from '../../types/voyage';
import { searchCities, CityOption } from '../../utils/cityToIata';

// Convertit une Date en YYYY-MM-DD
const toDateStr = (d: Date) => d.toISOString().split('T')[0];

type Cabin = 'economy' | 'premium_economy' | 'business' | 'first';
const CABINS: Cabin[] = ['economy', 'premium_economy', 'business', 'first'];
const cabinLabels: Record<Cabin, string> = {
  economy: 'Économie',
  premium_economy: 'Premium éco',
  business: 'Business',
  first: 'Première',
};

type TripType = 'round' | 'oneway' | 'multi';
const TRIP_TYPES: { key: TripType; label: string }[] = [
  { key: 'round', label: 'Aller-retour' },
  { key: 'oneway', label: 'Aller simple' },
  { key: 'multi', label: 'Multi-villes' },
];

type Sort = 'best' | 'cheapest' | 'fastest';

const durationMinutes = (iso: string) => {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  return m ? parseInt(m[1] ?? '0', 10) * 60 + parseInt(m[2] ?? '0', 10) : 0;
};

export default function VolsScreen() {
  const router = useRouter();
  const { c, accentText, onAccent } = useTheme();
  const { voyageId } = useLocalSearchParams<{ voyageId?: string }>();
  const [view, setView] = useState<'form' | 'results'>('form');
  const [tripType, setTripType] = useState<TripType>('round');
  const [originText, setOriginText] = useState('');
  const [destText, setDestText] = useState('');
  const [originIata, setOriginIata] = useState('');
  const [destIata, setDestIata] = useState('');
  const [activeField, setActiveField] = useState<'origin' | 'dest' | null>(null);
  const [departureDate, setDepartureDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [passengers, setPassengers] = useState(1);
  const [cabinClass, setCabinClass] = useState<Cabin>('economy');
  const [offers, setOffers] = useState<FlightOffer[]>([]);
  const [offerRequestId, setOfferRequestId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sort, setSort] = useState<Sort>('best');
  const [directOnly, setDirectOnly] = useState(false);

  // Carnet lié : dernière étape du programme → suggestion de vol retour
  const [voyage, setVoyage] = useState<Voyage | null>(null);
  const [lastCity, setLastCity] = useState('');
  const [homeIata, setHomeIata] = useState('');

  // Date picker state
  const [showDatePicker, setShowDatePicker] = useState<'departure' | 'return' | null>(null);
  const [pickerDate, setPickerDate] = useState(new Date());

  useEffect(() => {
    if (!voyageId) return;
    (async () => {
      const { data: v } = await supabase
        .from('voyages')
        .select('*')
        .eq('id', voyageId)
        .maybeSingle();
      if (v) setVoyage(v as Voyage);
      const { data: prog } = await supabase
        .from('programmes')
        .select('id')
        .eq('voyageId', voyageId)
        .maybeSingle();
      if (prog?.id) {
        const { data: days } = await supabase
          .from('programme_days')
          .select('city, dayNumber')
          .eq('programmeId', prog.id)
          .order('dayNumber', { ascending: false })
          .limit(1);
        if (days?.[0]?.city) setLastCity(days[0].city as string);
      }
      const { data: fl } = await supabase
        .from('bookings')
        .select('origin')
        .eq('voyageId', voyageId)
        .eq('type', 'flight')
        .order('departureAt', { ascending: true })
        .limit(1);
      if (fl?.[0]?.origin) setHomeIata(fl[0].origin as string);
    })();
  }, [voyageId]);

  const lastCityIata = lastCity ? (searchCities(lastCity)[0]?.iata ?? '') : '';

  const originSuggestions: CityOption[] = activeField === 'origin' ? searchCities(originText) : [];
  const destSuggestions: CityOption[] = activeField === 'dest' ? searchCities(destText) : [];

  const selectCity = (field: 'origin' | 'dest', city: CityOption) => {
    if (field === 'origin') {
      setOriginText(city.city);
      setOriginIata(city.iata);
    } else {
      setDestText(city.city);
      setDestIata(city.iata);
    }
    setActiveField(null);
  };

  const prefillReturn = () => {
    setOriginText(lastCity);
    setOriginIata(lastCityIata);
    if (homeIata) {
      setDestText(homeIata);
      setDestIata(homeIata);
    }
    if (voyage) setDepartureDate(toDateStr(new Date(voyage.endDate)));
    setTripType('oneway');
    setReturnDate('');
  };

  const handleSearch = async () => {
    const from = originIata || originText.trim().toUpperCase();
    const to = destIata || destText.trim().toUpperCase();
    if (!from || !to || !departureDate) {
      setError("Remplissez l'origine, la destination et la date de départ");
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await duffelService.searchFlights({
        origin: from,
        destination: to,
        departureDate,
        returnDate: tripType === 'round' && returnDate ? returnDate : undefined,
        passengers,
        cabinClass,
      });
      setOfferRequestId(result.offerRequestId);
      setOffers(result.offers);
      setSort('best');
      setDirectOnly(false);
      setView('results');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openOffer = (offer: FlightOffer) => {
    const slice = offer.slices[0];
    const seg = slice.segments[0];
    const lastSeg = slice.segments[slice.segments.length - 1];
    // Résumé du vol pour l'écran de réservation (compagnie, horaires, durée)
    const summary = {
      carrier: seg.operating_carrier.name,
      flightNo:
        `${seg.operating_carrier.iata_code} ${(seg as any).marketing_carrier_flight_number ?? ''}`.trim(),
      depAt: seg.departing_at,
      depIata: slice.origin.iata_code,
      arrAt: lastSeg.arriving_at,
      arrIata: slice.destination.iata_code,
      duration: slice.duration,
      stops: slice.segments.length - 1,
    };
    router.push({
      pathname: '/booking-flight',
      params: {
        summary: JSON.stringify(summary),
        offerId: offer.id,
        offerRequestId,
        amount: offer.total_amount,
        currency: offer.total_currency,
        passengerIds: JSON.stringify(offer.passengers.map((p) => p.id)),
        voyageId: voyageId ?? '',
      },
    } as unknown as Href);
  };

  // ── Résultats : tri / filtre / recommandation ──
  const price = (o: FlightOffer) => parseFloat(o.total_amount);
  const duration = (o: FlightOffer) => durationMinutes(o.slices[0].duration);
  const minPrice = offers.length ? Math.min(...offers.map(price)) : 1;
  const minDur = offers.length ? Math.min(...offers.map(duration)) || 1 : 1;
  // « Meilleur » = meilleur compromis prix / durée.
  const score = (o: FlightOffer) => 0.6 * (price(o) / minPrice) + 0.4 * (duration(o) / minDur);
  const bestId = offers.length ? [...offers].sort((a, b) => score(a) - score(b))[0].id : '';

  const shown = offers
    .filter((o) => !directOnly || o.slices[0].segments.length === 1)
    .sort((a, b) =>
      sort === 'cheapest'
        ? price(a) - price(b)
        : sort === 'fastest'
          ? duration(a) - duration(b)
          : score(a) - score(b),
    );

  const nextDayArrival = offers.some((o) => {
    const s = o.slices[0];
    return (
      new Date(s.segments[0].departing_at).toDateString() !==
      new Date(s.segments[s.segments.length - 1].arriving_at).toDateString()
    );
  });

  const renderOffer = (offer: FlightOffer) => {
    const slice = offer.slices[0];
    const seg = slice.segments[0];
    const lastSeg = slice.segments[slice.segments.length - 1];
    const stops = slice.segments.length - 1;
    const best = offer.id === bestId && sort === 'best';
    const flightNo =
      `${seg.operating_carrier.iata_code} ${(seg as any).marketing_carrier_flight_number ?? ''}`.trim();
    return (
      <Pressable
        key={offer.id}
        accessibilityRole="button"
        accessibilityLabel={`${seg.operating_carrier.name}, ${fmtAmount(offer.total_amount, offer.total_currency)}, départ ${fmtTime(seg.departing_at)}, arrivée ${fmtTime(lastSeg.arriving_at)}, ${stops === 0 ? 'direct' : plural(stops, 'escale', 'escales')}`}
        onPress={() => openOffer(offer)}
        className={`rounded-[22px] bg-v-surface p-4 border active:opacity-90 ${best ? 'border-v-accent' : 'border-v-border'}`}
        style={{ gap: 12 }}
      >
        {best ? (
          <View
            className="self-start flex-row items-center rounded-full bg-v-accent px-[10px] py-1"
            style={{ gap: 4 }}
          >
            <Sparkle size={11} color={onAccent} weight="fill" />
            <Txt variant="badge" tone="onaccent">
              CONSEILLÉ PAR KIKO
            </Txt>
          </View>
        ) : null}
        <View className="flex-row items-center justify-between" style={{ gap: 12 }}>
          <Txt
            variant="label"
            tone="muted"
            className="flex-1"
            numberOfLines={1}
            style={{ fontFamily: fontFamily.bold }}
          >
            {`${seg.operating_carrier.name} · ${flightNo}`}
          </Txt>
          <Txt variant="price">{fmtAmount(offer.total_amount, offer.total_currency)}</Txt>
        </View>
        <View className="flex-row items-center" style={{ gap: 10 }}>
          <View>
            <Txt variant="pageTitle">{fmtTime(seg.departing_at)}</Txt>
            <Txt variant="meta" tone="muted">
              {slice.origin.iata_code}
            </Txt>
          </View>
          <View className="flex-1 items-center" style={{ gap: 4 }}>
            <Txt variant="badge" tone="muted" style={{ fontFamily: fontFamily.regular }}>
              {fmtDuration(slice.duration)}
            </Txt>
            <View className="w-full h-[2px] bg-v-outline" />
            <Txt
              variant="badge"
              tone={stops === 0 ? 'accent' : 'muted'}
              style={{ fontFamily: fontFamily.bold }}
            >
              {stops === 0
                ? 'Direct'
                : `${plural(stops, 'escale', 'escales')} · ${seg.destination.iata_code}`}
            </Txt>
          </View>
          <View className="items-end">
            <Txt variant="pageTitle">{fmtTime(lastSeg.arriving_at)}</Txt>
            <Txt variant="meta" tone="muted">
              {slice.destination.iata_code}
            </Txt>
          </View>
        </View>
      </Pressable>
    );
  };

  const dateTile = (kind: 'departure' | 'return') => {
    const value = kind === 'departure' ? departureDate : returnDate;
    const active = kind === 'departure';
    const disabled = kind === 'return' && tripType !== 'round';
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${kind === 'departure' ? 'Aller' : 'Retour'} : ${value ? fmtDow(value) : disabled ? 'Aller simple' : 'à choisir'}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          setPickerDate(value ? new Date(value) : new Date());
          setShowDatePicker(kind);
        }}
        className={`flex-1 rounded-[16px] bg-v-surface px-[14px] py-3 border active:opacity-80 ${active ? 'border-v-accent' : 'border-v-border'} ${disabled ? 'opacity-50' : ''}`}
      >
        <Txt variant="meta" tone="muted">
          {kind === 'departure' ? 'Aller' : 'Retour'}
        </Txt>
        <Txt
          variant="rowTitle"
          style={{ fontSize: 16, lineHeight: 21, fontFamily: fontFamily.extrabold }}
        >
          {value ? fmtDow(value) : disabled ? 'Aller simple' : 'Choisir'}
        </Txt>
      </Pressable>
    );
  };

  const stepper = (icon: React.ReactNode, label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      className="w-[32px] h-[32px] rounded-full border border-v-outline items-center justify-center active:opacity-70"
    >
      {icon}
    </Pressable>
  );

  const suggestions = (list: CityOption[], field: 'origin' | 'dest') =>
    list.length > 0 ? (
      <View className="rounded-[18px] border border-v-border bg-v-surface overflow-hidden">
        {list.map((city) => (
          <Pressable
            key={city.iata + city.city}
            accessibilityRole="button"
            accessibilityLabel={`${city.city}, ${city.country}, ${city.iata}`}
            onPress={() => selectCity(field, city)}
            className="min-h-[48px] flex-row items-center px-4 border-b border-v-border active:opacity-70"
            style={{ gap: 8 }}
          >
            <MapPin size={16} color={accentText} weight="regular" />
            <Txt variant="rowTitle">{city.city}</Txt>
            <Txt variant="meta" tone="muted" className="flex-1">
              {`· ${city.country}`}
            </Txt>
            <Txt variant="meta" tone="accent" style={{ fontFamily: fontFamily.bold }}>
              {city.iata}
            </Txt>
          </Pressable>
        ))}
      </View>
    ) : null;

  const datePicker = showDatePicker ? (
    Platform.OS === 'android' ? (
      <DateTimePicker
        value={pickerDate}
        mode="date"
        display="default"
        minimumDate={new Date()}
        onChange={(_, date) => {
          const kind = showDatePicker;
          setShowDatePicker(null);
          if (date) {
            if (kind === 'departure') setDepartureDate(toDateStr(date));
            else setReturnDate(toDateStr(date));
          }
        }}
      />
    ) : (
      <Modal transparent animationType="slide">
        <View className="flex-1 justify-end" style={{ backgroundColor: c.scrim }}>
          <View className="bg-v-surface rounded-t-[24px] p-5">
            <View className="flex-row justify-between mb-3">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Annuler"
                hitSlop={10}
                onPress={() => setShowDatePicker(null)}
              >
                <Txt variant="button" tone="accent">
                  Annuler
                </Txt>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Valider la date"
                hitSlop={10}
                onPress={() => {
                  if (showDatePicker === 'departure') setDepartureDate(toDateStr(pickerDate));
                  else setReturnDate(toDateStr(pickerDate));
                  setShowDatePicker(null);
                }}
              >
                <Txt variant="button" tone="accent">
                  OK
                </Txt>
              </Pressable>
            </View>
            <DateTimePicker
              value={pickerDate}
              mode="date"
              display="spinner"
              minimumDate={new Date()}
              onChange={(_, date) => {
                if (date) setPickerDate(date);
              }}
              style={{ height: 200 }}
            />
          </View>
        </View>
      </Modal>
    )
  ) : null;

  // ── Écran résultats ──
  if (view === 'results') {
    const fromLabel = originText || originIata;
    const toLabel = destText || destIata;
    return (
      <Screen>
        <ScreenHeader
          title={`${fromLabel} → ${toLabel}`}
          subtitle={`${departureDate ? `${fmtDow(departureDate)} · ` : ''}${plural(passengers, 'adulte', 'adultes')} · ${plural(offers.length, 'vol', 'vols')}`}
          onBack={() => setView('form')}
        />
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              gap: 8,
              paddingHorizontal: 16,
              paddingTop: 14,
              alignItems: 'center',
            }}
            style={{ flexGrow: 0 }}
          >
            <FilterPill
              label="Meilleur"
              accessibilityLabel="Trier : meilleur"
              selected={sort === 'best'}
              onPress={() => setSort('best')}
            />
            <FilterPill
              label="Moins cher"
              accessibilityLabel="Trier : moins cher"
              selected={sort === 'cheapest'}
              onPress={() => setSort('cheapest')}
            />
            <FilterPill
              label="Plus rapide"
              accessibilityLabel="Trier : plus rapide"
              selected={sort === 'fastest'}
              onPress={() => setSort('fastest')}
            />
            <FilterPill
              label="Direct"
              accessibilityLabel="Vols directs uniquement"
              selected={directOnly}
              onPress={() => setDirectOnly((d) => !d)}
            />
          </ScrollView>
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: 30,
            gap: 12,
          }}
        >
          {shown.length === 0 ? (
            <View className="items-center py-16">
              <AirplaneLanding size={48} color={c.textFaint} weight="regular" />
              <Txt variant="body" tone="muted" className="mt-4 text-center">
                Aucun vol trouvé pour ces critères
              </Txt>
            </View>
          ) : (
            <>
              {shown.map(renderOffer)}
              <Txt variant="meta" tone="faint" className="text-center">
                {`${nextDayArrival ? 'Arrivée le lendemain · ' : ''}prix pour ${plural(passengers, 'adulte', 'adultes')}, taxes incluses`}
              </Txt>
            </>
          )}
        </ScrollView>
      </Screen>
    );
  }

  // ── Écran recherche ──
  return (
    <Screen>
      <ScreenHeader title="Réserver un vol" subtitle="Comparez plus de 400 compagnies" />
      <Segmented
        tone="inverse"
        className="mx-4 mt-[14px]"
        items={TRIP_TYPES}
        value={tripType}
        onChange={(k) => {
          if (k === 'multi') {
            Alert.alert('Multi-villes', 'Cette option sera bientôt disponible.');
            return;
          }
          setTripType(k);
          if (k === 'oneway') setReturnDate('');
        }}
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 20, gap: 8 }}
      >
        {/* Départ / Arrivée empilés */}
        <View className="rounded-[20px] border border-v-border bg-v-surface">
          <View className="px-4 py-[14px] border-b border-v-border">
            <Txt variant="meta" tone="muted">
              Départ
            </Txt>
            <TextInput
              accessibilityLabel="Départ"
              value={originIata && originText ? `${originText} · ${originIata}` : originText}
              onChangeText={(t) => {
                setOriginText(t.split(' · ')[0]);
                setOriginIata('');
                setActiveField('origin');
              }}
              onFocus={() => setActiveField('origin')}
              placeholder="Ville ou aéroport"
              placeholderTextColor={c.textFaint}
              autoCapitalize="words"
              className="text-v-text p-0 pr-12"
              style={{ fontFamily: fontFamily.extrabold, fontSize: 17, lineHeight: 22 }}
            />
          </View>
          <View className="px-4 py-[14px]">
            <Txt variant="meta" tone="muted">
              Arrivée
            </Txt>
            <TextInput
              accessibilityLabel="Arrivée"
              value={destIata && destText ? `${destText} · ${destIata}` : destText}
              onChangeText={(t) => {
                setDestText(t.split(' · ')[0]);
                setDestIata('');
                setActiveField('dest');
              }}
              onFocus={() => setActiveField('dest')}
              placeholder="Ville ou aéroport"
              placeholderTextColor={c.textFaint}
              autoCapitalize="words"
              className="text-v-text p-0 pr-12"
              style={{ fontFamily: fontFamily.extrabold, fontSize: 17, lineHeight: 22 }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Inverser départ et arrivée"
            hitSlop={2}
            onPress={() => {
              const tText = originText;
              const tIata = originIata;
              setOriginText(destText);
              setOriginIata(destIata);
              setDestText(tText);
              setDestIata(tIata);
            }}
            className="absolute right-4 w-[40px] h-[40px] rounded-full bg-v-border border border-v-outline items-center justify-center active:opacity-70"
            style={{ top: '50%', marginTop: -20 }}
          >
            <ArrowsDownUp size={18} color={c.text} weight="regular" />
          </Pressable>
        </View>

        {suggestions(originSuggestions, 'origin')}
        {suggestions(destSuggestions, 'dest')}

        <View className="flex-row" style={{ gap: 8 }}>
          {dateTile('departure')}
          {dateTile('return')}
        </View>

        <View className="flex-row" style={{ gap: 8 }}>
          <View className="flex-1 flex-row items-center justify-between rounded-[16px] border border-v-border bg-v-surface px-[14px] py-3">
            <View>
              <Txt variant="meta" tone="muted">
                Voyageurs
              </Txt>
              <Txt
                variant="rowTitle"
                style={{ fontSize: 16, lineHeight: 21, fontFamily: fontFamily.extrabold }}
              >
                {plural(passengers, 'adulte', 'adultes')}
              </Txt>
            </View>
            <View className="flex-row" style={{ gap: 6 }}>
              {stepper(
                <Minus size={14} color={c.text} weight="regular" />,
                'Un voyageur de moins',
                () => setPassengers((p) => Math.max(1, p - 1)),
              )}
              {stepper(
                <Plus size={14} color={c.text} weight="regular" />,
                'Un voyageur de plus',
                () => setPassengers((p) => Math.min(9, p + 1)),
              )}
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Cabine : ${cabinLabels[cabinClass]}. Appuyez pour changer`}
            onPress={() => setCabinClass(CABINS[(CABINS.indexOf(cabinClass) + 1) % CABINS.length])}
            className="flex-1 rounded-[16px] border border-v-border bg-v-surface px-[14px] py-3 active:opacity-80"
          >
            <Txt variant="meta" tone="muted">
              Cabine
            </Txt>
            <Txt
              variant="rowTitle"
              style={{ fontSize: 16, lineHeight: 21, fontFamily: fontFamily.extrabold }}
            >
              {cabinLabels[cabinClass]}
            </Txt>
          </Pressable>
        </View>

        {lastCity ? (
          <>
            <KikoTip>
              {`Votre carnet se termine à ${lastCity}${lastCityIata ? `. Je vous propose un retour depuis ${lastCityIata}.` : '.'}`}
            </KikoTip>
            <SectionLabel className="px-1 pt-3 pb-[2px]">Vols de vos carnets</SectionLabel>
            <RowCard
              title={`${lastCity}${lastCityIata ? ` ${lastCityIata}` : ''}${homeIata ? ` → ${homeIata}` : ''}`}
              subtitle={voyage ? `${voyage.title} · ${fmtDay(voyage.endDate)}` : undefined}
              leading={<AirplaneLanding size={20} color={accentText} weight="regular" />}
              trailing={
                <Txt variant="meta" style={{ color: c.warningText, fontFamily: fontFamily.bold }}>
                  À réserver
                </Txt>
              }
              onPress={prefillReturn}
            />
          </>
        ) : null}

        {error ? (
          <Txt variant="meta" tone="danger" accessibilityLiveRegion="polite">
            {error}
          </Txt>
        ) : null}
      </ScrollView>

      <View className="px-4 pb-[30px]">
        <PrimaryCta
          label="Rechercher les vols"
          loading={loading}
          icon={<MagnifyingGlass size={18} color={onAccent} weight="regular" />}
          onPress={handleSearch}
        />
      </View>
      {datePicker}
    </Screen>
  );
}
