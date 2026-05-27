import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Alert, Platform, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { duffelService } from '../../services/duffelService';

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
  given_name: '', family_name: '', born_on: '', email: '',
  phone_number: '', gender: 'male', title: 'mr',
});

const Field = ({
  label, value, onChange, placeholder, keyboard, maxLength,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; keyboard?: any; maxLength?: number;
}) => (
  <View className="mb-4">
    <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor="#9CA3AF"
      keyboardType={keyboard}
      maxLength={maxLength}
      className="bg-gray-50 rounded-2xl px-4 py-3.5 text-gray-800 border border-gray-100"
    />
  </View>
);

export default function BookingFlightScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    offerId: string; offerRequestId: string; amount: string; currency: string; passengerIds: string; voyageId?: string;
  }>();
  // Les params de navigation arrivent typés `string | undefined` : on les normalise
  // en chaînes pour le reste de l'écran (les champs requis sont revérifiés par validate()).
  const offerId = params.offerId ?? '';
  const amount = params.amount ?? '';
  const currency = params.currency ?? '';
  const voyageId = params.voyageId;

  const duffelPassengerIds: string[] = params.passengerIds ? JSON.parse(params.passengerIds) : [];

  const [passengers, setPassengers] = useState<PassengerForm[]>([emptyPassenger()]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'form' | 'review'>('form');
  const [datePickerIdx, setDatePickerIdx] = useState<number | null>(null);
  const [pickerDate, setPickerDate] = useState(new Date(2000, 0, 1));

  const updatePassenger = (index: number, field: keyof PassengerForm, value: string) => {
    setPassengers(prev => prev.map((p, i) => i === index ? { ...p, [field]: value } : p));
  };

  const validate = (): string | null => {
    for (const [i, p] of passengers.entries()) {
      if (!p.given_name.trim()) return `Passager ${i + 1} : prénom requis`;
      if (!p.family_name.trim()) return `Passager ${i + 1} : nom requis`;
      if (!p.born_on.match(/^\d{4}-\d{2}-\d{2}$/)) return `Passager ${i + 1} : date de naissance invalide (YYYY-MM-DD)`;
      if (!p.email.includes('@')) return `Passager ${i + 1} : email invalide`;
      if (!p.phone_number.trim()) return `Passager ${i + 1} : téléphone requis`;
    }
    return null;
  };

  const handleBook = async () => {
    const err = validate();
    if (err) { Alert.alert('Champs manquants', err); return; }

    setLoading(true);
    try {
      const booking = await duffelService.bookFlight({
        offerId,
        passengers: passengers.map((p, i) => ({ id: duffelPassengerIds[i] ?? `passenger-${i}`, ...p })),
        amount,
        currency: currency || 'EUR',
        voyageId: voyageId || undefined,
      });
      router.replace({ pathname: '/ticket', params: { bookingId: booking.id } } as any);
    } catch (err: any) {
      const isDuffelServerError = err.message?.includes('Something went wrong') || err.message?.includes('request_id');
      Alert.alert(
        'Réservation impossible',
        isDuffelServerError
          ? "Cette offre n'est plus disponible à la réservation. Veuillez relancer une recherche pour obtenir de nouvelles offres."
          : err.message,
        [
          isDuffelServerError
            ? { text: 'Nouvelle recherche', onPress: () => router.back() }
            : { text: 'OK' },
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 pt-4 pb-3 flex-row items-center border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="chevron-back" size={24} color="#111" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
            Réserver ce vol
          </Text>
          <Text className="text-gray-400 text-xs mt-0.5">
            {amount} {currency} · {passengers.length} passager{passengers.length > 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {/* Steps indicator */}
      <View className="flex-row px-6 py-3">
        {['Passagers', 'Récapitulatif'].map((s, i) => (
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
            {passengers.map((p, idx) => (
              <View key={idx} className="mb-6">
                <Text className="font-bold text-gray-800 text-lg mb-4">
                  Passager {idx + 1}
                </Text>


                {/* Genre */}
                <View className="mb-4">
                  <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Genre</Text>
                  <View className="flex-row">
                    {(['male', 'female'] as const).map(g => (
                      <TouchableOpacity
                        key={g}
                        onPress={() => updatePassenger(idx, 'gender', g)}
                        className={`px-5 py-2.5 rounded-full mr-3 border ${p.gender === g ? 'bg-primary border-primary' : 'bg-gray-50 border-gray-200'}`}
                      >
                        <Text className={`font-medium ${p.gender === g ? 'text-white' : 'text-gray-600'}`}>
                          {g === 'male' ? 'Homme' : 'Femme'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <Field label="Prénom" value={p.given_name} onChange={v => updatePassenger(idx, 'given_name', v)} placeholder="Marie" />
                <Field label="Nom" value={p.family_name} onChange={v => updatePassenger(idx, 'family_name', v)} placeholder="Dupont" />

                {/* Date de naissance avec calendrier */}
                <View className="mb-4">
                  <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Date de naissance</Text>
                  <TouchableOpacity
                    className="bg-gray-50 rounded-2xl px-4 py-3.5 border border-gray-100 flex-row items-center justify-between"
                    onPress={() => {
                      setPickerDate(p.born_on ? new Date(p.born_on) : new Date(2000, 0, 1));
                      setDatePickerIdx(idx);
                    }}
                  >
                    <Text className={p.born_on ? 'text-gray-800 font-medium' : 'text-gray-400'}>
                      {p.born_on ? new Date(p.born_on).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sélectionner…'}
                    </Text>
                    <Ionicons name="calendar-outline" size={18} color="#FF6B35" />
                  </TouchableOpacity>
                </View>

                <Field label="Email" value={p.email} onChange={v => updatePassenger(idx, 'email', v)} placeholder="marie@example.com" keyboard="email-address" />
                <Field label="Téléphone (avec indicatif)" value={p.phone_number} onChange={v => updatePassenger(idx, 'phone_number', v)} placeholder="+33612345678" keyboard="phone-pad" />
              </View>
            ))}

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
            {/* Récap */}
            <View className="bg-gray-50 rounded-3xl p-5 mb-6 border border-gray-100">
              <Text className="font-bold text-gray-800 text-lg mb-4">Récapitulatif</Text>

              {passengers.map((p, i) => (
                <View key={i} className="py-3 border-b border-gray-100 last:border-0">
                  <Text className="font-bold text-gray-700">{p.title.toUpperCase()} {p.given_name} {p.family_name}</Text>
                  <Text className="text-gray-400 text-xs mt-0.5">{p.email} · né(e) le {p.born_on}</Text>
                </View>
              ))}
            </View>

            {/* Paiement */}
            <View className="bg-blue-50 rounded-3xl p-5 mb-6 border border-blue-100">
              <View className="flex-row items-center mb-2">
                <Ionicons name="shield-checkmark-outline" size={18} color="#3B82F6" />
                <Text className="font-bold text-blue-700 ml-2">Paiement sécurisé via Duffel</Text>
              </View>
              <Text className="text-blue-600 text-sm leading-relaxed">
                En mode test, le paiement est débité depuis votre solde de test Duffel. En production, un paiement par carte sera requis.
              </Text>
            </View>

            <View className="bg-white rounded-3xl p-5 mb-6 border border-gray-100">
              <View className="flex-row justify-between items-center">
                <Text className="text-gray-500">Total</Text>
                <Text className="font-bold text-2xl text-primary">{amount} {currency}</Text>
              </View>
              <Text className="text-gray-400 text-xs mt-2">TVA et taxes incluses</Text>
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
                  <Text className="text-white font-bold text-lg ml-2">Confirmer et payer {amount} {currency}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity className="items-center py-3" onPress={() => setStep('form')}>
              <Text className="text-gray-400 text-sm">Modifier les informations</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
      {/* Date picker */}
      {datePickerIdx !== null && (
        Platform.OS === 'android' ? (
          <DateTimePicker
            value={pickerDate}
            mode="date"
            display="default"
            maximumDate={new Date()}
            onChange={(_, date) => {
              setDatePickerIdx(null);
              if (date) updatePassenger(datePickerIdx, 'born_on', toDateStr(date));
            }}
          />
        ) : (
          <Modal transparent animationType="slide">
            <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
              <View style={{ backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  <TouchableOpacity onPress={() => setDatePickerIdx(null)}>
                    <Text style={{ color: '#FF6B35', fontWeight: 'bold', fontSize: 16 }}>Annuler</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => {
                    updatePassenger(datePickerIdx, 'born_on', toDateStr(pickerDate));
                    setDatePickerIdx(null);
                  }}>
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
