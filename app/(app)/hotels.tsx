import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Image, Platform, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { duffelService, StayResult } from '../../services/duffelService';
import { searchCities, CityOption } from '../../utils/cityToIata';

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
    <View className="flex-row">
      {Array.from({ length: 5 }).map((_, i) => (
        <Ionicons key={i} name={i < rating ? 'star' : 'star-outline'} size={11} color={i < rating ? '#F59E0B' : '#D1D5DB'} />
      ))}
    </View>
  );

  const renderResult = (item: StayResult) => {
    const photo = item.accommodation.photos?.[0]?.url;
    const cheapestRate = item.rates?.[0];
    const nights = checkIn && checkOut
      ? Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000)
      : 1;

    return (
      <TouchableOpacity
        key={item.id}
        className="bg-white rounded-3xl mb-4 border border-gray-100 shadow-sm shadow-gray-100 overflow-hidden"
        onPress={() => router.push({ pathname: '/booking-hotel', params: { stayId: item.id, rateId: cheapestRate?.id, hotelName: item.accommodation.name, checkIn, checkOut, amount: cheapestRate?.total_amount, currency: cheapestRate?.total_currency } } as any)}
      >
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: '100%', height: 180 }} className="bg-gray-200" />
        ) : (
          <View style={{ height: 180 }} className="bg-gray-100 items-center justify-center">
            <Ionicons name="bed-outline" size={40} color="#D1D5DB" />
          </View>
        )}

        <View className="p-5">
          <View className="flex-row items-start justify-between mb-2">
            <View className="flex-1 mr-3">
              <Text className="font-bold text-gray-900 text-lg leading-tight" numberOfLines={2}>
                {item.accommodation.name}
              </Text>
              <Text className="text-gray-400 text-xs mt-1">
                {item.accommodation.location?.address?.city}
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-primary font-bold text-xl">
                {item.cheapest_rate_total_amount} {item.cheapest_rate_currency}
              </Text>
              <Text className="text-gray-400 text-xs">{nights} nuit{nights > 1 ? 's' : ''}</Text>
            </View>
          </View>

          {renderStars(item.accommodation.rating)}

          {cheapestRate && (
            <View className="flex-row items-center mt-3 pt-3 border-t border-gray-50">
              <Text className="text-xs text-gray-500 flex-1">
                {BOARD_LABELS[cheapestRate.board_type] || cheapestRate.board_type}
                {' · '}{cheapestRate.room_type?.name}
              </Text>
              {cheapestRate.conditions?.cancellation?.allowed && (
                <View className="flex-row items-center">
                  <Ionicons name="checkmark-circle-outline" size={13} color="#10B981" />
                  <Text className="text-emerald-500 text-xs ml-1">Annulation gratuite</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 pt-4 pb-3 flex-row items-center border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="chevron-back" size={24} color="#111" />
        </TouchableOpacity>
        <Text className="text-xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
          Rechercher un hôtel
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {!!params.hotelName && (
          <View className="mx-6 mt-4 bg-orange-50 rounded-2xl p-4 border border-orange-100 flex-row items-center">
            <Ionicons name="sparkles" size={18} color="#FF6B35" />
            <View className="ml-3 flex-1">
              <Text className="text-xs text-orange-400 font-bold uppercase mb-0.5">Suggéré par KIKO</Text>
              <Text className="text-gray-800 font-bold">{params.hotelName}</Text>
            </View>
          </View>
        )}
        <View className="mx-6 mt-5 bg-gray-50 rounded-3xl p-5 border border-gray-100">
          <View className="bg-white rounded-2xl px-4 py-3 border border-gray-100 mb-1">
            <Text className="text-[10px] text-gray-400 font-bold uppercase mb-1">Ville de destination</Text>
            <TextInput
              value={cityText}
              onChangeText={t => { setCityText(t); setIataCode(''); setShowCitySuggestions(true); }}
              onFocus={() => setShowCitySuggestions(true)}
              placeholder="Tokyo, Paris, TYO, PAR…"
              placeholderTextColor="#9CA3AF"
              className="text-gray-800 font-bold text-base"
              autoCapitalize="words"
            />
          </View>
          {citySuggestions.length > 0 && (
            <View className="mb-2 bg-white rounded-2xl border border-gray-100 overflow-hidden">
              {citySuggestions.map(c => (
                <TouchableOpacity
                  key={c.iata + c.city}
                  onPress={() => { setCityText(c.city); setIataCode(c.iata); setShowCitySuggestions(false); }}
                  className="flex-row items-center px-4 py-3 border-b border-gray-50"
                >
                  <Ionicons name="location-outline" size={16} color="#FF6B35" />
                  <Text className="ml-2 font-bold text-gray-800">{c.city}</Text>
                  <Text className="ml-1 text-gray-400 text-xs">· {c.country}</Text>
                  <View className="ml-auto bg-orange-50 px-2 py-0.5 rounded-full">
                    <Text className="text-primary text-xs font-bold">{c.iata}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Dates avec calendrier */}
          <View className="flex-row mb-3">
            <TouchableOpacity
              className="flex-1 bg-white rounded-2xl px-4 py-3 border border-gray-100 mr-2 flex-row items-center justify-between"
              onPress={() => { setPickerDate(checkIn ? new Date(checkIn) : new Date()); setShowDatePicker('checkin'); }}
            >
              <View>
                <Text className="text-[10px] text-gray-400 font-bold uppercase mb-0.5">Arrivée</Text>
                <Text className={`font-medium ${checkIn ? 'text-gray-800' : 'text-gray-400'}`}>
                  {checkIn ? new Date(checkIn).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Check-in…'}
                </Text>
              </View>
              <Ionicons name="calendar-outline" size={20} color="#FF6B35" />
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-white rounded-2xl px-4 py-3 border border-gray-100 ml-2 flex-row items-center justify-between"
              onPress={() => { setPickerDate(checkOut ? new Date(checkOut) : new Date()); setShowDatePicker('checkout'); }}
            >
              <View>
                <Text className="text-[10px] text-gray-400 font-bold uppercase mb-0.5">Départ</Text>
                <Text className={`font-medium ${checkOut ? 'text-gray-800' : 'text-gray-400'}`}>
                  {checkOut ? new Date(checkOut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Check-out…'}
                </Text>
              </View>
              <Ionicons name="calendar-outline" size={20} color="#FF6B35" />
            </TouchableOpacity>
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
                <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
                  <View style={{ backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                      <TouchableOpacity onPress={() => setShowDatePicker(null)}>
                        <Text style={{ color: '#FF6B35', fontWeight: 'bold', fontSize: 16 }}>Annuler</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => {
                        if (showDatePicker === 'checkin') setCheckIn(toDateStr(pickerDate));
                        else setCheckOut(toDateStr(pickerDate));
                        setShowDatePicker(null);
                      }}>
                        <Text style={{ color: '#FF6B35', fontWeight: 'bold', fontSize: 16 }}>OK</Text>
                      </TouchableOpacity>
                    </View>
                    <DateTimePicker
                      value={pickerDate}
                      mode="date"
                      display="spinner"
                      minimumDate={new Date()}
                      onChange={(_, date) => { if (date) setPickerDate(date); }}
                      style={{ height: 200 }}
                    />
                  </View>
                </View>
              </Modal>
            )
          )}

          <View className="flex-row items-center mb-4 space-x-4">
            <View className="flex-row items-center bg-white rounded-2xl px-4 py-3 border border-gray-100">
              <Ionicons name="people-outline" size={16} color="#6B7280" />
              <Text className="text-gray-500 text-xs ml-1 mr-3">Voyageurs</Text>
              <TouchableOpacity onPress={() => setGuests(Math.max(1, guests - 1))}>
                <Ionicons name="remove-circle-outline" size={22} color="#FF6B35" />
              </TouchableOpacity>
              <Text className="mx-2 font-bold text-gray-800">{guests}</Text>
              <TouchableOpacity onPress={() => setGuests(guests + 1)}>
                <Ionicons name="add-circle-outline" size={22} color="#FF6B35" />
              </TouchableOpacity>
            </View>
            <View className="flex-row items-center bg-white rounded-2xl px-4 py-3 border border-gray-100">
              <Ionicons name="bed-outline" size={16} color="#6B7280" />
              <Text className="text-gray-500 text-xs ml-1 mr-3">Chambres</Text>
              <TouchableOpacity onPress={() => setRooms(Math.max(1, rooms - 1))}>
                <Ionicons name="remove-circle-outline" size={22} color="#FF6B35" />
              </TouchableOpacity>
              <Text className="mx-2 font-bold text-gray-800">{rooms}</Text>
              <TouchableOpacity onPress={() => setRooms(rooms + 1)}>
                <Ionicons name="add-circle-outline" size={22} color="#FF6B35" />
              </TouchableOpacity>
            </View>
          </View>

          {error ? <Text className="text-red-500 text-xs mb-3">{error}</Text> : null}

          <TouchableOpacity
            className="bg-primary h-14 rounded-2xl items-center justify-center flex-row"
            onPress={handleSearch}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="white" /> : (
              <>
                <Ionicons name="search" size={18} color="white" />
                <Text className="text-white font-bold text-base ml-2">Rechercher</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {results.length > 0 && (
          <View className="px-6 mt-6 mb-8">
            <Text className="text-lg font-bold text-gray-900 mb-4">
              {results.length} hôtel{results.length > 1 ? 's' : ''} disponible{results.length > 1 ? 's' : ''}
            </Text>
            {results.map(renderResult)}
          </View>
        )}

        {!loading && results.length === 0 && iataCode && (
          <View className="items-center py-16">
            <Ionicons name="bed-outline" size={48} color="#D1D5DB" />
            <Text className="text-gray-400 mt-4">Aucun hôtel trouvé</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
