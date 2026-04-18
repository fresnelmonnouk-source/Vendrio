import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { duffelService, Booking } from '../../services/duffelService';

const statusColors: Record<string, string> = {
  confirmed: 'bg-emerald-50 text-emerald-600',
  cancelled: 'bg-red-50 text-red-500',
  pending: 'bg-amber-50 text-amber-600',
};

const statusLabels: Record<string, string> = {
  confirmed: 'Confirmée',
  cancelled: 'Annulée',
  pending: 'En attente',
};

export default function MesReservationsScreen() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'flight' | 'hotel'>('all');

  useEffect(() => { load(); }, []);

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const data = await duffelService.listBookings();
      setBookings(data);
    } catch (err) {
      console.warn('[MesRéservations]', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filtered = bookings.filter(b => activeTab === 'all' || b.type === activeTab);

  const renderFlight = (b: Booking) => (
    <TouchableOpacity
      key={b.id}
      className="bg-white rounded-3xl p-5 mb-4 border border-gray-100 shadow-sm"
      onPress={() => router.push({ pathname: '/ticket', params: { bookingId: b.id } } as any)}
    >
      <View className="flex-row items-start justify-between mb-4">
        <View className="flex-row items-center">
          <View className="w-10 h-10 bg-blue-50 rounded-xl items-center justify-center mr-3">
            <Ionicons name="airplane" size={20} color="#3B82F6" />
          </View>
          <View>
            <Text className="font-bold text-gray-800">Vol</Text>
            <Text className="text-xs text-gray-400">#{b.duffelOrderId.slice(-8).toUpperCase()}</Text>
          </View>
        </View>
        <View className={`px-3 py-1 rounded-full ${(statusColors[b.status] || 'bg-gray-50 text-gray-500').split(' ')[0]}`}>
          <Text className={`text-xs font-bold ${(statusColors[b.status] || 'bg-gray-50 text-gray-500').split(' ')[1]}`}>
            {statusLabels[b.status] || b.status}
          </Text>
        </View>
      </View>

      {/* Route */}
      <View className="flex-row items-center justify-between bg-gray-50 rounded-2xl p-4">
        <View className="items-center">
          <Text className="text-2xl font-bold text-gray-900">{b.origin}</Text>
          {b.departureAt && (
            <Text className="text-xs text-gray-400 mt-1">
              {new Date(b.departureAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
            </Text>
          )}
        </View>
        <View className="items-center">
          <Ionicons name="airplane" size={20} color="#FF6B35" />
          <View className="flex-row mt-1">
            <View className="w-12 h-[1px] bg-gray-300" />
          </View>
        </View>
        <View className="items-center">
          <Text className="text-2xl font-bold text-gray-900">{b.destination}</Text>
          {b.arrivalAt && (
            <Text className="text-xs text-gray-400 mt-1">
              {new Date(b.arrivalAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
            </Text>
          )}
        </View>
      </View>

      <View className="flex-row items-center justify-between mt-4">
        <Text className="text-primary font-bold text-lg">{b.totalAmount} {b.currency}</Text>
        <View className="flex-row items-center">
          <Text className="text-gray-400 text-xs mr-2">Voir le billet</Text>
          <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderHotel = (b: Booking) => {
    const nights = b.checkIn && b.checkOut
      ? Math.round((new Date(b.checkOut).getTime() - new Date(b.checkIn).getTime()) / 86400000)
      : null;

    return (
      <TouchableOpacity
        key={b.id}
        className="bg-white rounded-3xl p-5 mb-4 border border-gray-100 shadow-sm"
        onPress={() => router.push({ pathname: '/ticket', params: { bookingId: b.id } } as any)}
      >
        <View className="flex-row items-start justify-between mb-4">
          <View className="flex-row items-center">
            <View className="w-10 h-10 bg-orange-50 rounded-xl items-center justify-center mr-3">
              <Ionicons name="bed" size={20} color="#FF6B35" />
            </View>
            <View>
              <Text className="font-bold text-gray-800" numberOfLines={1}>{b.hotelName}</Text>
              <Text className="text-xs text-gray-400">#{b.duffelOrderId.slice(-8).toUpperCase()}</Text>
            </View>
          </View>
          <View className={`px-3 py-1 rounded-full ${(statusColors[b.status] || 'bg-gray-50 text-gray-500').split(' ')[0]}`}>
            <Text className={`text-xs font-bold ${(statusColors[b.status] || 'bg-gray-50 text-gray-500').split(' ')[1]}`}>
              {statusLabels[b.status] || b.status}
            </Text>
          </View>
        </View>

        <View className="bg-gray-50 rounded-2xl p-4 flex-row justify-between">
          <View>
            <Text className="text-[10px] text-gray-400 font-bold uppercase mb-1">Check-in</Text>
            <Text className="font-bold text-gray-800">
              {b.checkIn ? new Date(b.checkIn).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'}
            </Text>
          </View>
          <View className="items-center justify-center">
            {nights && <Text className="text-xs text-gray-400">{nights} nuit{nights > 1 ? 's' : ''}</Text>}
            <Ionicons name="arrow-forward" size={16} color="#D1D5DB" />
          </View>
          <View className="items-end">
            <Text className="text-[10px] text-gray-400 font-bold uppercase mb-1">Check-out</Text>
            <Text className="font-bold text-gray-800">
              {b.checkOut ? new Date(b.checkOut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between mt-4">
          <Text className="text-primary font-bold text-lg">{b.totalAmount} {b.currency}</Text>
          <View className="flex-row items-center">
            <Text className="text-gray-400 text-xs mr-2">Voir le voucher</Text>
            <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
          </View>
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
        <Text className="text-xl font-bold flex-1" style={{ fontFamily: 'PlayfairDisplay_700Bold' }}>
          Mes réservations
        </Text>
      </View>

      {/* Tabs */}
      <View className="flex-row px-6 py-3 border-b border-gray-50">
        {([['all', 'Tout'], ['flight', 'Vols'], ['hotel', 'Hôtels']] as const).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            onPress={() => setActiveTab(key)}
            className={`px-5 py-2 rounded-full mr-2 ${activeTab === key ? 'bg-primary' : 'bg-gray-100'}`}
          >
            <Text className={`font-bold text-sm ${activeTab === key ? 'text-white' : 'text-gray-600'}`}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#FF6B35" />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 24 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#FF6B35" />}
        >
          {filtered.length === 0 ? (
            <View className="items-center py-20">
              <Ionicons name="receipt-outline" size={56} color="#D1D5DB" />
              <Text className="text-gray-400 mt-4 text-center">Aucune réservation pour l'instant</Text>
              <View className="flex-row mt-6 space-x-3">
                <TouchableOpacity
                  className="bg-primary px-5 py-3 rounded-full flex-row items-center mr-3"
                  onPress={() => router.push('/vols' as any)}
                >
                  <Ionicons name="airplane-outline" size={16} color="white" />
                  <Text className="text-white font-bold ml-2">Vols</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="bg-orange-50 px-5 py-3 rounded-full flex-row items-center border border-orange-100"
                  onPress={() => router.push('/hotels' as any)}
                >
                  <Ionicons name="bed-outline" size={16} color="#FF6B35" />
                  <Text className="text-primary font-bold ml-2">Hôtels</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            filtered.map(b => b.type === 'flight' ? renderFlight(b) : renderHotel(b))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
