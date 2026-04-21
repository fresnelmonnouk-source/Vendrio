import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Image, Platform, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { duffelService, FlightOffer } from '../../services/duffelService';
import { searchCities, CityOption } from '../../utils/cityToIata';

// Convertit une Date en YYYY-MM-DD
const toDateStr = (d: Date) => d.toISOString().split('T')[0];

const cabinLabels: Record<string, string> = {
  economy: 'Économique',
  premium_economy: 'Premium Éco',
  business: 'Business',
  first: 'Première',
};

export default function VolsScreen() {
  const router = useRouter();
  const { voyageId } = useLocalSearchParams<{ voyageId?: string }>();
  const [originText, setOriginText] = useState('');
  const [destText, setDestText] = useState('');
  const [originIata, setOriginIata] = useState('');
  const [destIata, setDestIata] = useState('');
  const [activeField, setActiveField] = useState<'origin' | 'dest' | null>(null);
  const [departureDate, setDepartureDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [passengers, setPassengers] = useState(1);
  const [cabinClass, setCabinClass] = useState<'economy' | 'premium_economy' | 'business' | 'first'>('economy');
  const [offers, setOffers] = useState<FlightOffer[]>([]);
  const [offerRequestId, setOfferRequestId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Date picker state
  const [showDatePicker, setShowDatePicker] = useState<'departure' | 'return' | null>(null);
  const [pickerDate, setPickerDate] = useState(new Date());

  const originSuggestions: CityOption[] = activeField === 'origin' ? searchCities(originText) : [];
  const destSuggestions: CityOption[] = activeField === 'dest' ? searchCities(destText) : [];

  const selectCity = (field: 'origin' | 'dest', city: CityOption) => {
    if (field === 'origin') { setOriginText(city.city); setOriginIata(city.iata); }
    else { setDestText(city.city); setDestIata(city.iata); }
    setActiveField(null);
  };

  const handleSearch = async () => {
    const from = originIata || originText.trim().toUpperCase();
    const to = destIata || destText.trim().toUpperCase();
    if (!from || !to || !departureDate) {
      setError('Remplissez l\'origine, la destination et la date de départ');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await duffelService.searchFlights({
        origin: from,
        destination: to,
        departureDate,
        returnDate: returnDate || undefined,
        passengers,
        cabinClass,
      });
      setOfferRequestId(result.offerRequestId);
      setOffers(result.offers);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderOffer = (offer: FlightOffer) => {
    const slice = offer.slices[0];
    const seg = slice.segments[0];
    const lastSeg = slice.segments[slice.segments.length - 1];
    const stops = slice.segments.length - 1;

    return (
      <TouchableOpacity
        key={offer.id}
        className="bg-white rounded-3xl p-5 mb-4 border border-gray-100 shadow-sm shadow-gray-100"
        onPress={() => router.push({ pathname: '/booking-flight', params: { offerId: offer.id, offerRequestId, amount: offer.total_amount, currency: offer.total_currency, passengerIds: JSON.stringify(offer.passengers.map(p => p.id)), voyageId: voyageId ?? '' } } as any)}
      >
        {/* Airline */}
        <View className="flex-row items-center mb-4">
          {seg.operating_carrier.logo_symbol_url ? (
            <Image source={{ uri: seg.operating_carrier.logo_symbol_url }} className="w-8 h-8 rounded-lg mr-3" />
          ) : (
            <View className="w-8 h-8 rounded-lg bg-gray-100 mr-3 items-center justify-center">
              <Text className="text-xs font-bold text-gray-500">{seg.operating_carrier.iata_code}</Text>
            </View>
          )}
          <Text className="font-bold text-gray-800">{seg.operating_carrier.name}</Text>
          <View className="ml-auto bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
            <Text className="text-primary font-bold">{offer.total_amount} {offer.total_currency}</Text>
          </View>
        </View>

        {/* Route */}
        <View className="flex-row items-center justify-between">
          <View className="items-center">
            <Text className="text-2xl font-bold text-gray-900">{slice.origin.iata_code}</Text>
            <Text className="text-xs text-gray-400 mt-0.5">{new Date(seg.departing_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Text>
          </View>

          <View className="flex-1 mx-4 items-center">
            <Text className="text-xs text-gray-400 mb-1">{duffelService.formatDuration(slice.duration)}</Text>
            <View className="flex-row items-center w-full">
              <View className="w-2 h-2 rounded-full bg-primary" />
              <View className="flex-1 h-[1px] bg-gray-200" />
              {stops > 0 && <View className="w-2 h-2 rounded-full bg-gray-300 mx-1" />}
              {stops > 0 && <View className="flex-1 h-[1px] bg-gray-200" />}
              <Ionicons name="airplane" size={16} color="#FF6B35" />
            </View>
            <Text className="text-[10px] text-gray-400 mt-1">
              {stops === 0 ? 'Direct' : `${stops} escale${stops > 1 ? 's' : ''}`}
            </Text>
          </View>

          <View className="items-center">
            <Text className="text-2xl font-bold text-gray-900">{slice.destination.iata_code}</Text>
            <Text className="text-xs text-gray-400 mt-0.5">{new Date(lastSeg.arriving_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Text>
          </View>
        </View>

        {/* Footer */}
        <View className="flex-row items-center mt-4 pt-4 border-t border-gray-50">
          <Text className="text-xs text-gray-400">{cabinLabels[cabinClass]}</Text>
          {offer.conditions.refund_before_departure?.allowed && (
            <View className="flex-row items-center ml-3">
              <Ionicons name="refresh-outline" size={12} color="#10B981" />
              <Text className="text-xs text-emerald-500 ml-1">Remboursable</Text>
            </View>
          )}
          {offer.conditions.change_before_departure?.allowed && (
            <View className="flex-row items-center ml-3">
              <Ionicons name="swap-horizontal-outline" size={12} color="#3B82F6" />
              <Text className="text-xs text-blue-500 ml-1">Modifiable</Text>
            </View>
          )}
          <TouchableOpacity
            className="ml-auto bg-primary px-5 py-2 rounded-full"
            onPress={() => router.push({ pathname: '/booking-flight', params: { offerId: offer.id, offerRequestId, amount: offer.total_amount, currency: offer.total_currency, passengerIds: JSON.stringify(offer.passengers.map(p => p.id)), voyageId: voyageId ?? '' } } as any)}
          >
            <Text className="text-white font-bold text-sm">Réserver</Text>
          </TouchableOpacity>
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
          Rechercher un vol
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Search form */}
        <View className="mx-6 mt-5 bg-gray-50 rounded-3xl p-5 border border-gray-100">
          {/* Origine / Destination */}
          <View className="flex-row items-center mb-1">
            <View className="flex-1 bg-white rounded-2xl px-4 py-3 border border-gray-100 mr-2">
              <Text className="text-[10px] text-gray-400 font-bold uppercase mb-1">Départ</Text>
              <TextInput
                value={originText}
                onChangeText={t => { setOriginText(t); setOriginIata(''); setActiveField('origin'); }}
                onFocus={() => setActiveField('origin')}
                placeholder="Paris, CDG…"
                placeholderTextColor="#9CA3AF"
                className="text-gray-800 font-bold text-base"
                autoCapitalize="words"
              />
            </View>
            <TouchableOpacity
              className="w-10 h-10 bg-white rounded-full items-center justify-center border border-gray-100 shadow-sm"
              onPress={() => {
                const tText = originText; const tIata = originIata;
                setOriginText(destText); setOriginIata(destIata);
                setDestText(tText); setDestIata(tIata);
              }}
            >
              <Ionicons name="swap-horizontal" size={18} color="#FF6B35" />
            </TouchableOpacity>
            <View className="flex-1 bg-white rounded-2xl px-4 py-3 border border-gray-100 ml-2">
              <Text className="text-[10px] text-gray-400 font-bold uppercase mb-1">Arrivée</Text>
              <TextInput
                value={destText}
                onChangeText={t => { setDestText(t); setDestIata(''); setActiveField('dest'); }}
                onFocus={() => setActiveField('dest')}
                placeholder="Tokyo, NRT…"
                placeholderTextColor="#9CA3AF"
                className="text-gray-800 font-bold text-base"
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Suggestions ville départ */}
          {originSuggestions.length > 0 && (
            <View className="mb-2 bg-white rounded-2xl border border-gray-100 overflow-hidden">
              {originSuggestions.map(c => (
                <TouchableOpacity key={c.iata + c.city} onPress={() => selectCity('origin', c)}
                  className="flex-row items-center px-4 py-3 border-b border-gray-50">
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

          {/* Suggestions ville arrivée */}
          {destSuggestions.length > 0 && (
            <View className="mb-2 bg-white rounded-2xl border border-gray-100 overflow-hidden">
              {destSuggestions.map(c => (
                <TouchableOpacity key={c.iata + c.city} onPress={() => selectCity('dest', c)}
                  className="flex-row items-center px-4 py-3 border-b border-gray-50">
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
              onPress={() => { setPickerDate(departureDate ? new Date(departureDate) : new Date()); setShowDatePicker('departure'); }}
            >
              <View>
                <Text className="text-[10px] text-gray-400 font-bold uppercase mb-0.5">Date départ</Text>
                <Text className={`font-medium ${departureDate ? 'text-gray-800' : 'text-gray-400'}`}>
                  {departureDate ? new Date(departureDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Choisir…'}
                </Text>
              </View>
              <Ionicons name="calendar-outline" size={20} color="#FF6B35" />
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-white rounded-2xl px-4 py-3 border border-gray-100 ml-2 flex-row items-center justify-between"
              onPress={() => { setPickerDate(returnDate ? new Date(returnDate) : new Date()); setShowDatePicker('return'); }}
            >
              <View>
                <Text className="text-[10px] text-gray-400 font-bold uppercase mb-0.5">Retour (opt.)</Text>
                <Text className={`font-medium ${returnDate ? 'text-gray-800' : 'text-gray-400'}`}>
                  {returnDate ? new Date(returnDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Aller simple'}
                </Text>
              </View>
              <Ionicons name="calendar-outline" size={20} color="#9CA3AF" />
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
                    if (showDatePicker === 'departure') setDepartureDate(toDateStr(date));
                    else setReturnDate(toDateStr(date));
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
                        if (showDatePicker === 'departure') setDepartureDate(toDateStr(pickerDate));
                        else setReturnDate(toDateStr(pickerDate));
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

          {/* Passagers + Classe */}
          <View className="flex-row items-center mb-4">
            <View className="flex-row items-center bg-white rounded-2xl px-4 py-3 border border-gray-100 mr-3">
              <Ionicons name="people-outline" size={18} color="#6B7280" />
              <TouchableOpacity onPress={() => setPassengers(Math.max(1, passengers - 1))} className="ml-3">
                <Ionicons name="remove-circle-outline" size={22} color="#FF6B35" />
              </TouchableOpacity>
              <Text className="mx-3 font-bold text-gray-800 text-base">{passengers}</Text>
              <TouchableOpacity onPress={() => setPassengers(Math.min(9, passengers + 1))}>
                <Ionicons name="add-circle-outline" size={22} color="#FF6B35" />
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {(Object.keys(cabinLabels) as Array<keyof typeof cabinLabels>).map(c => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setCabinClass(c as any)}
                  className={`px-3 py-2 rounded-full mr-2 border ${cabinClass === c ? 'bg-primary border-primary' : 'bg-white border-gray-200'}`}
                >
                  <Text className={`text-xs font-bold ${cabinClass === c ? 'text-white' : 'text-gray-600'}`}>
                    {cabinLabels[c]}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {error ? <Text className="text-red-500 text-xs mb-3">{error}</Text> : null}

          <TouchableOpacity
            className="bg-primary h-14 rounded-2xl items-center justify-center flex-row"
            onPress={handleSearch}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Ionicons name="search" size={18} color="white" />
                <Text className="text-white font-bold text-base ml-2">Rechercher</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Results */}
        {offers.length > 0 && (
          <View className="px-6 mt-6 mb-8">
            <Text className="text-lg font-bold text-gray-900 mb-4">
              {offers.length} vol{offers.length > 1 ? 's' : ''} disponible{offers.length > 1 ? 's' : ''}
            </Text>
            {offers.map(renderOffer)}
          </View>
        )}

        {!loading && offers.length === 0 && offerRequestId && (
          <View className="items-center py-16">
            <Ionicons name="airplane-outline" size={48} color="#D1D5DB" />
            <Text className="text-gray-400 mt-4">Aucun vol trouvé pour ces critères</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
