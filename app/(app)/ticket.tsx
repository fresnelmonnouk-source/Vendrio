import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { duffelService, Booking } from '../../services/duffelService';

const Row = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-row justify-between items-center py-3 border-b border-dashed border-gray-100">
    <Text className="text-gray-400 text-sm">{label}</Text>
    <Text className="font-bold text-gray-800 text-sm text-right flex-1 ml-4">{value}</Text>
  </View>
);

export default function TicketScreen() {
  const router = useRouter();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) { setLoading(false); return; }
    duffelService.getBooking(bookingId).then(b => { setBooking(b); setLoading(false); }).catch(() => setLoading(false));
  }, [bookingId]);

  if (loading) return (
    <View className="flex-1 bg-white items-center justify-center">
      <ActivityIndicator size="large" color="#FF6B35" />
    </View>
  );

  if (!booking) return (
    <View className="flex-1 bg-white items-center justify-center p-10">
      <Text className="text-gray-500 text-center">Réservation introuvable</Text>
      <TouchableOpacity className="mt-4" onPress={() => router.back()}>
        <Text className="text-primary font-bold">Retour</Text>
      </TouchableOpacity>
    </View>
  );

  const isFlight = booking.type === 'flight';
  const raw = booking.rawData;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="px-6 pt-4 pb-3 flex-row items-center bg-white border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="chevron-back" size={24} color="#111" />
        </TouchableOpacity>
        <Text className="text-xl font-bold" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
          {isFlight ? 'Billet d\'avion' : 'Voucher hôtel'}
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24 }}>
        {/* Ticket card */}
        <View className="bg-white rounded-3xl overflow-hidden shadow-sm shadow-gray-200">
          {/* Header */}
          <View className="bg-primary px-6 py-6">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center">
                <View className="w-10 h-10 bg-white/20 rounded-full items-center justify-center mr-3">
                  <Ionicons name={isFlight ? 'airplane' : 'bed'} size={20} color="white" />
                </View>
                <View>
                  <Text className="text-white/70 text-xs">
                    {isFlight ? 'Vol confirmé' : 'Réservation confirmée'}
                  </Text>
                  <Text className="text-white font-bold">
                    #{booking.duffelOrderId.slice(-8).toUpperCase()}
                  </Text>
                </View>
              </View>
              <View className="bg-white/20 px-3 py-1 rounded-full">
                <Text className="text-white text-xs font-bold">
                  {booking.status === 'confirmed' ? '✓ Confirmé' : booking.status}
                </Text>
              </View>
            </View>

            {isFlight ? (
              <View className="flex-row items-center justify-between">
                <View className="items-center">
                  <Text className="text-white text-4xl font-bold">{booking.origin}</Text>
                  {booking.departureAt && (
                    <Text className="text-white/70 text-xs mt-1">
                      {new Date(booking.departureAt).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </Text>
                  )}
                </View>
                <View className="items-center">
                  <Ionicons name="airplane" size={24} color="rgba(255,255,255,0.6)" />
                </View>
                <View className="items-center">
                  <Text className="text-white text-4xl font-bold">{booking.destination}</Text>
                  {booking.arrivalAt && (
                    <Text className="text-white/70 text-xs mt-1">
                      {new Date(booking.arrivalAt).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </Text>
                  )}
                </View>
              </View>
            ) : (
              <View>
                <Text className="text-white text-2xl font-bold">{booking.hotelName}</Text>
                <View className="flex-row mt-2">
                  <Text className="text-white/70 text-sm">
                    {booking.checkIn ? new Date(booking.checkIn).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : ''}
                    {' → '}
                    {booking.checkOut ? new Date(booking.checkOut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : ''}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Perforated separator */}
          <View className="flex-row items-center px-4">
            <View className="w-6 h-6 rounded-full bg-gray-50 -ml-3" />
            <View className="flex-1 border-t border-dashed border-gray-200 mx-2" />
            <View className="w-6 h-6 rounded-full bg-gray-50 -mr-3" />
          </View>

          {/* Details */}
          <View className="px-6 pb-6">
            {isFlight && raw?.slices?.[0]?.segments?.map((seg: any, i: number) => (
              <View key={i} className="mb-4">
                <Text className="font-bold text-gray-700 text-sm mb-2 mt-2">
                  Segment {i + 1} — {seg.operating_carrier?.name}
                </Text>
                <Row label="Vol" value={`${seg.operating_carrier?.iata_code}${seg.marketing_carrier_flight_number || ''}`} />
                <Row label="Départ" value={`${seg.origin?.iata_code} — ${new Date(seg.departing_at).toLocaleString('fr-FR', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}`} />
                <Row label="Arrivée" value={`${seg.destination?.iata_code} — ${new Date(seg.arriving_at).toLocaleString('fr-FR', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}`} />
                <Row label="Durée" value={duffelService.formatDuration(seg.duration)} />
              </View>
            ))}

            {!isFlight && (
              <>
                <Row label="Hôtel" value={booking.hotelName || '—'} />
                {raw?.accommodation?.location?.address?.line_one && (
                  <Row label="Adresse" value={raw.accommodation.location.address.line_one} />
                )}
                <Row label="Check-in" value={booking.checkIn ? new Date(booking.checkIn).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '—'} />
                <Row label="Check-out" value={booking.checkOut ? new Date(booking.checkOut).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '—'} />
                {raw?.guests?.[0] && (
                  <Row label="Voyageur" value={`${raw.guests[0].given_name} ${raw.guests[0].family_name}`} />
                )}
              </>
            )}

            {/* Passengers for flights */}
            {isFlight && raw?.passengers?.map((p: any, i: number) => (
              <Row key={i} label={`Passager ${i + 1}`} value={`${p.given_name} ${p.family_name}`} />
            ))}

            <View className="mt-4 pt-4 border-t border-gray-100 flex-row justify-between items-center">
              <Text className="text-gray-400 font-bold">Total payé</Text>
              <Text className="text-primary font-bold text-2xl">{booking.totalAmount} {booking.currency}</Text>
            </View>
          </View>
        </View>

        <Text className="text-center text-gray-400 text-xs mt-6">
          Réservation Duffel · {new Date(booking.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
