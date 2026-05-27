import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Alert, Platform, Modal,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

const toDateStr = (d: Date) => d.toISOString().split('T')[0];
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { duffelService } from '../../services/duffelService';

const Field = ({
  label, value, onChange, placeholder, keyboard,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; keyboard?: any;
}) => (
  <View className="mb-4">
    <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor="#9CA3AF"
      keyboardType={keyboard}
      className="bg-gray-50 rounded-2xl px-4 py-3.5 text-gray-800 border border-gray-100"
    />
  </View>
);

export default function BookingHotelScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    rateId: string; hotelName: string; checkIn: string; checkOut: string;
    amount: string; currency: string;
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
  const [step, setStep] = useState<'form' | 'review'>('form');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerDate, setPickerDate] = useState(new Date(2000, 0, 1));

  useEffect(() => {
    duffelService.getStayQuote(rateId)
      .then(q => setQuote(q))
      .catch(err => Alert.alert('Erreur', err.message))
      .finally(() => setQuoteLoading(false));
  }, [rateId]);

  const nights = checkIn && checkOut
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

  const handleBook = async () => {
    const err = validate();
    if (err) { Alert.alert('Champs manquants', err); return; }
    if (!quote) { Alert.alert('Erreur', 'Devis non disponible'); return; }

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
      router.replace({ pathname: '/ticket', params: { bookingId: booking.id } } as any);
    } catch (err: any) {
      Alert.alert('Erreur de réservation', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (quoteLoading) return (
    <View className="flex-1 bg-white items-center justify-center">
      <ActivityIndicator size="large" color="#FF6B35" />
      <Text className="text-gray-400 mt-3">Vérification des disponibilités…</Text>
    </View>
  );

  const finalAmount = quote?.total_amount || amount;
  const finalCurrency = quote?.total_currency || currency || 'EUR';

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 pt-4 pb-3 flex-row items-center border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="chevron-back" size={24} color="#111" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }} numberOfLines={1}>
            {hotelName}
          </Text>
          <Text className="text-gray-400 text-xs mt-0.5">
            {nights} nuit{nights > 1 ? 's' : ''} · {finalAmount} {finalCurrency}
          </Text>
        </View>
      </View>

      {/* Steps */}
      <View className="flex-row px-6 py-3">
        {['Voyageur', 'Confirmation'].map((s, i) => (
          <View key={i} className="flex-row items-center mr-4">
            <View className={`w-6 h-6 rounded-full items-center justify-center mr-1.5 ${
              (i === 0 && step === 'form') || (i === 1 && step === 'review') ? 'bg-primary' : 'bg-gray-200'
            }`}>
              <Text className={`text-xs font-bold ${
                (i === 0 && step === 'form') || (i === 1 && step === 'review') ? 'text-white' : 'text-gray-500'
              }`}>{i + 1}</Text>
            </View>
            <Text className={`text-sm font-medium ${
              (i === 0 && step === 'form') || (i === 1 && step === 'review') ? 'text-gray-800' : 'text-gray-400'
            }`}>{s}</Text>
          </View>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24 }}>
        {step === 'form' ? (
          <>
            {/* Dates recap */}
            <View className="bg-orange-50 rounded-2xl p-4 mb-6 border border-orange-100 flex-row justify-between">
              <View className="items-center">
                <View className="flex-row items-center mb-1">
                  <Ionicons name="calendar-outline" size={12} color="#FF6B35" className="mr-1" />
                  <Text className="text-[10px] text-primary font-bold uppercase">Check-in</Text>
                </View>
                <Text className="font-bold text-gray-800">
                  {new Date(checkIn).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                </Text>
              </View>
              <View className="items-center justify-center">
                <Text className="text-gray-400 text-xs">{nights} nuit{nights > 1 ? 's' : ''}</Text>
                <Ionicons name="arrow-forward" size={16} color="#D1D5DB" />
              </View>
              <View className="items-center">
                <View className="flex-row items-center mb-1">
                  <Ionicons name="calendar-outline" size={12} color="#FF6B35" className="mr-1" />
                  <Text className="text-[10px] text-primary font-bold uppercase">Check-out</Text>
                </View>
                <Text className="font-bold text-gray-800">
                  {new Date(checkOut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                </Text>
              </View>
            </View>

            <Text className="font-bold text-gray-800 text-lg mb-4">Informations du voyageur principal</Text>

            <Field label="Prénom" value={given_name} onChange={setGivenName} placeholder="Marie" />
            <Field label="Nom" value={family_name} onChange={setFamilyName} placeholder="Dupont" />
            {/* Date de naissance */}
            <View className="mb-4">
              <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Date de naissance</Text>
              <TouchableOpacity
                className="bg-gray-50 rounded-2xl px-4 py-3.5 border border-gray-100 flex-row items-center justify-between"
                onPress={() => {
                  setPickerDate(born_on ? new Date(born_on) : new Date(2000, 0, 1));
                  setShowDatePicker(true);
                }}
              >
                <Text className={born_on ? 'text-gray-800 font-medium' : 'text-gray-400'}>
                  {born_on ? new Date(born_on).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sélectionner…'}
                </Text>
                <Ionicons name="calendar-outline" size={18} color="#FF6B35" />
              </TouchableOpacity>
            </View>
            <Field label="Email" value={email} onChange={setEmail} placeholder="marie@example.com" keyboard="email-address" />
            <Field label="Téléphone (avec indicatif)" value={phone_number} onChange={setPhone} placeholder="+33612345678" keyboard="phone-pad" />

            <View className="mb-6">
              <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Demandes spéciales (optionnel)</Text>
              <TextInput
                value={special_requests}
                onChangeText={setSpecialRequests}
                placeholder="Chambre haute, lit bébé, arrivée tardive…"
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
                className="bg-gray-50 rounded-2xl px-4 py-3.5 text-gray-800 border border-gray-100"
                style={{ textAlignVertical: 'top', minHeight: 80 }}
              />
            </View>

            <TouchableOpacity
              className="bg-primary h-14 rounded-2xl items-center justify-center flex-row mb-8"
              onPress={() => setStep('review')}
            >
              <Text className="text-white font-bold text-base mr-2">Continuer</Text>
              <Ionicons name="arrow-forward" size={18} color="white" />
            </TouchableOpacity>
          </>
        ) : (
          <>
            {/* Récap hôtel */}
            <View className="bg-gray-50 rounded-3xl p-5 mb-5 border border-gray-100">
              <Text className="font-bold text-gray-800 text-lg mb-3">{hotelName}</Text>
              <View className="flex-row justify-between py-2 border-b border-gray-100">
                <Text className="text-gray-500 text-sm">Check-in</Text>
                <Text className="font-bold text-gray-800 text-sm">
                  {new Date(checkIn).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' })}
                </Text>
              </View>
              <View className="flex-row justify-between py-2 border-b border-gray-100">
                <Text className="text-gray-500 text-sm">Check-out</Text>
                <Text className="font-bold text-gray-800 text-sm">
                  {new Date(checkOut).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' })}
                </Text>
              </View>
              <View className="flex-row justify-between py-2">
                <Text className="text-gray-500 text-sm">Voyageur</Text>
                <Text className="font-bold text-gray-800 text-sm">{given_name} {family_name}</Text>
              </View>
            </View>

            {/* Paiement info */}
            <View className="bg-blue-50 rounded-3xl p-5 mb-5 border border-blue-100">
              <View className="flex-row items-center mb-2">
                <Ionicons name="shield-checkmark-outline" size={18} color="#3B82F6" />
                <Text className="font-bold text-blue-700 ml-2">Paiement sécurisé via Duffel</Text>
              </View>
              <Text className="text-blue-600 text-sm leading-relaxed">
                En mode test, le paiement est débité depuis votre solde de test Duffel.
              </Text>
            </View>

            <View className="bg-white rounded-3xl p-5 mb-6 border border-gray-100">
              <View className="flex-row justify-between items-center">
                <Text className="text-gray-500">{nights} nuit{nights > 1 ? 's' : ''}</Text>
                <Text className="font-bold text-2xl text-primary">{finalAmount} {finalCurrency}</Text>
              </View>
              <Text className="text-gray-400 text-xs mt-2">Taxes incluses</Text>
            </View>

            <TouchableOpacity
              className="bg-primary h-16 rounded-2xl items-center justify-center flex-row mb-4"
              onPress={handleBook}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="card-outline" size={20} color="white" />
                  <Text className="text-white font-bold text-lg ml-2">Confirmer · {finalAmount} {finalCurrency}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity className="items-center py-3" onPress={() => setStep('form')}>
              <Text className="text-gray-400 text-sm">Modifier les informations</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
      {showDatePicker && (
        Platform.OS === 'android' ? (
          <DateTimePicker
            value={pickerDate}
            mode="date"
            display="default"
            maximumDate={new Date()}
            onChange={(_, date) => {
              setShowDatePicker(false);
              if (date) setBornOn(toDateStr(date));
            }}
          />
        ) : (
          <Modal transparent animationType="slide">
            <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
              <View style={{ backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text style={{ color: '#FF6B35', fontWeight: 'bold', fontSize: 16 }}>Annuler</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { setBornOn(toDateStr(pickerDate)); setShowDatePicker(false); }}>
                    <Text style={{ color: '#FF6B35', fontWeight: 'bold', fontSize: 16 }}>OK</Text>
                  </TouchableOpacity>
                </View>
                <DateTimePicker
                  value={pickerDate}
                  mode="date"
                  display="spinner"
                  maximumDate={new Date()}
                  onChange={(_, date) => { if (date) setPickerDate(date); }}
                  style={{ height: 200 }}
                />
              </View>
            </View>
          </Modal>
        )
      )}
    </SafeAreaView>
  );
}
