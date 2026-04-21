import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../../services/supabase';
import { Voyage } from '../../../types/voyage';
import { passportService } from '../../../services/passportService';
import { PassportData } from '../../../types/passport';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=800&auto=format&fit=crop';

const STATUS_LABELS: Record<string, { label: string; bg: string }> = {
  draft:     { label: 'Brouillon',        bg: '#6B7280' },
  preparing: { label: 'En préparation',   bg: '#FF6B35' },
  active:    { label: 'En cours',          bg: '#10B981' },
  completed: { label: 'Terminé',           bg: '#3B82F6' },
  cancelled: { label: 'Annulé',            bg: '#EF4444' },
};

const VOYAGE_TYPE_LABELS: Record<string, string> = {
  solo: 'Solo', couple: 'Couple', family: 'Famille', friends: 'Amis',
};

const fmt = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const diffDays = (a: string, b: string) => Math.ceil((new Date(b).getTime() - new Date(a).getTime()) / 86400000);

type Tab = 'vue_ensemble' | 'itineraire' | 'budget' | 'docs';

export default function VoyageDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>('vue_ensemble');
  const [voyage, setVoyage] = useState<Voyage | null>(null);
  const [programmeId, setProgrammeId] = useState<string | null>(null);
  const [budgetTotal, setBudgetTotal] = useState<number>(0);
  const [loadingVoyage, setLoadingVoyage] = useState(true);
  const [passport, setPassport] = useState<PassportData | null>(null);
  const [pretripUnread, setPretripUnread] = useState(0);
  const [flightBookings, setFlightBookings] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoadingVoyage(true);
      const { data: v } = await supabase.from('voyages').select('*').eq('id', id).maybeSingle();
      if (v) setVoyage(v as Voyage);

      const { data: prog } = await supabase
        .from('programmes')
        .select('id, totalBudgetApprox')
        .eq('voyageId', id)
        .maybeSingle();
      if (prog) {
        setProgrammeId(prog.id);
        setBudgetTotal(prog.totalBudgetApprox ?? 0);
      }

      const { data: psp } = await passportService.getPassportForVoyage(id);
      if (psp) setPassport(psp);

      const { data: flights } = await supabase
        .from('bookings')
        .select('*')
        .eq('voyageId', id)
        .eq('type', 'flight')
        .order('createdAt', { ascending: false });
      setFlightBookings(flights ?? []);

      const { count } = await supabase
        .from('pretrip_messages')
        .select('*', { count: 'exact', head: true })
        .eq('voyageId', id)
        .eq('isRead', false);
      setPretripUnread(count ?? 0);

      setLoadingVoyage(false);
    };
    load();
  }, [id]);

  const renderTabVueEnsemble = () => (
    <View className="px-6 py-4">
      {/* Grille 2x3 Infos */}
      <View className="flex-row flex-wrap justify-between mb-8">
        <View className="w-[48%] bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-4">
          <View className="mb-4">
            <Ionicons name="calendar-outline" size={20} color="#FF6B35" />
          </View>
          <Text className="text-gray-500 text-xs font-medium">Dates</Text>
          <Text className="text-gray-800 font-bold mt-1 text-sm">
            {voyage ? `${fmt(voyage.startDate)} - ${fmt(voyage.endDate)}` : '—'}
          </Text>
        </View>
        <View className="w-[48%] bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-4">
          <View className="mb-4">
            <Ionicons name="time-outline" size={20} color="#FF6B35" />
          </View>
          <Text className="text-gray-500 text-xs font-medium">Durée</Text>
          <Text className="text-gray-800 font-bold mt-1 text-sm">
            {voyage ? `${diffDays(voyage.startDate, voyage.endDate)} jours` : '—'}
          </Text>
        </View>
        <View className="w-[48%] bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-4">
          <View className="mb-4">
            <Ionicons name="people-outline" size={20} color="#FF6B35" />
          </View>
          <Text className="text-gray-500 text-xs font-medium">Voyageurs</Text>
          <Text className="text-gray-800 font-bold mt-1 text-sm">
            {voyage ? `${voyage.travelerCount} (${VOYAGE_TYPE_LABELS[voyage.voyageType] ?? voyage.voyageType})` : '—'}
          </Text>
        </View>
        <View className="w-[48%] bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-4">
          <View className="mb-4">
            <Ionicons name="wallet-outline" size={20} color="#FF6B35" />
          </View>
          <Text className="text-gray-500 text-xs font-medium">Budget Est.</Text>
          <Text className="text-gray-800 font-bold mt-1 text-sm">
            {budgetTotal > 0 ? `${budgetTotal.toLocaleString('fr-FR')} €` : '—'}
          </Text>
        </View>
        <View className="w-[48%] bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <View className="mb-4">
            <Ionicons name="shield-checkmark-outline" size={20} color="#10B981" />
          </View>
          <Text className="text-gray-500 text-xs font-medium">Assurance</Text>
          <Text className="text-gray-800 font-bold mt-1 text-sm">Chapka ✓</Text>
        </View>
        <View className="w-[48%] bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex-row items-center">
          <Ionicons name="cloud-offline-outline" size={20} color="#10B981" />
          <View className="ml-2 flex-1">
            <Text className="text-green-600 font-bold text-xs">Hors ligne ✓</Text>
          </View>
        </View>
      </View>

      {/* Checklist interactive */}
      <View className="mb-8">
        <Text className="font-bold text-gray-800 text-lg mb-4">À faire avant le départ</Text>
        <View className="bg-white rounded-2xl border border-gray-100 p-2 shadow-sm">
          <TouchableOpacity className="flex-row items-center p-3 border-b border-gray-50">
            <Ionicons name="checkbox" size={24} color="#FF6B35" />
            <Text className="text-gray-800 font-medium ml-3 line-through opacity-70">
              Valider le programme IA
            </Text>
          </TouchableOpacity>
          <TouchableOpacity className="flex-row items-center p-3 border-b border-gray-50">
            <Ionicons name="square-outline" size={24} color="#9CA3AF" />
            <Text className="text-gray-800 font-medium ml-3">Réserver les billets d'avion</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-row items-center p-3 border-b border-gray-50"
            onPress={() => router.push(`/passeport/${id}` as any)}
          >
            <Ionicons name="square-outline" size={24} color="#9CA3AF" />
            <Text className="text-gray-800 font-medium ml-3">Scanner le passeport</Text>
            <View className="ml-auto bg-orange-100 px-2 py-1 rounded">
              <Text className="text-primary text-xs font-bold">Important</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity className="flex-row items-center p-3">
            <Ionicons name="square-outline" size={24} color="#9CA3AF" />
            <Text className="text-gray-800 font-medium ml-3">Uploader les vouchers hôtels</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── PreTrip Banner ── */}
      <TouchableOpacity
        className="mb-6 rounded-2xl overflow-hidden"
        onPress={() => router.push(`/pretrip/${id}`)}
        activeOpacity={0.85}
      >
        <LinearGradient
          colors={['#FF6B35', '#FF8C5A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="p-5"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <View className="flex-row items-center mb-1">
                {pretripUnread > 0 && (
                  <View className="bg-white/30 w-5 h-5 rounded-full items-center justify-center mr-2">
                    <Text className="text-white font-bold text-xs">{pretripUnread}</Text>
                  </View>
                )}
                <Text className="text-white/80 text-xs font-bold uppercase tracking-widest">
                  {pretripUnread > 0 ? 'Non lus' : 'Messages'}
                </Text>
              </View>
              <Text className="text-white font-bold text-lg">Messages Avant Départ</Text>
              <Text className="text-white/80 text-sm mt-0.5">
                J-14 à J-1 · Conseils personnalisés
              </Text>
            </View>
            <View className="bg-white/20 w-12 h-12 rounded-full items-center justify-center ml-4">
              <Ionicons name="mail" size={24} color="white" />
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>

      {/* ── Passeport Card ── */}
      <TouchableOpacity
        className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 flex-row items-center"
        onPress={() => router.push(`/passeport/${id}`)}
        activeOpacity={0.8}
      >
        <View className="bg-green-100 w-12 h-12 rounded-full items-center justify-center mr-4">
          <Ionicons name="id-card-outline" size={24} color="#10B981" />
        </View>
        <View className="flex-1">
          <View className="flex-row items-center">
            <Text className="font-bold text-gray-800 text-base">Passeport</Text>
            {passport?.isValid && (
              <View className="bg-green-100 px-2 py-0.5 rounded-full ml-2">
                <Text className="text-green-700 font-bold text-xs">Valide ✓</Text>
              </View>
            )}
          </View>
          <Text className="text-gray-500 text-sm mt-0.5">
            {passport
              ? `${passport.firstName.toUpperCase()} ${passport.lastName.toUpperCase()} · Expire ${fmt(passport.expiryDate)}`
              : 'Non scanné — appuyez pour scanner'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
      </TouchableOpacity>

      {/* ── Bot Voyage ── */}
      <TouchableOpacity
        className="bg-white rounded-2xl border border-orange-100 shadow-sm p-4 mb-6 flex-row items-center"
        onPress={() => router.push(`/bot-voyage/${id}`)}
        activeOpacity={0.8}
      >
        <View className="bg-orange-100 w-12 h-12 rounded-full items-center justify-center mr-4">
          <Ionicons name="chatbubble-ellipses" size={22} color="#FF6B35" />
        </View>
        <View className="flex-1">
          <Text className="font-bold text-gray-800 text-base">Assistant Voyage</Text>
          <Text className="text-gray-500 text-sm mt-0.5">
            Questions sur votre programme, transports, restaurants…
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
      </TouchableOpacity>

      {/* Infos Vols */}
      <View className="mb-8">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="font-bold text-gray-800 text-lg">Vos Vols</Text>
          <TouchableOpacity onPress={() => router.push({ pathname: '/vols', params: { voyageId: id } } as any)}>
            <Text className="text-primary font-bold">Réserver +</Text>
          </TouchableOpacity>
        </View>
        {flightBookings.length === 0 ? (
          <View className="bg-white rounded-2xl border-dashed border-2 border-gray-200 p-4 flex-row justify-center items-center py-8">
            <Ionicons name="airplane-outline" size={24} color="#9CA3AF" />
            <Text className="text-gray-500 font-medium ml-2">Aucun vol enregistré</Text>
          </View>
        ) : (
          flightBookings.map((b) => (
            <TouchableOpacity
              key={b.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-3 flex-row items-center"
              onPress={() => router.push({ pathname: '/ticket', params: { bookingId: b.id } } as any)}
            >
              <View className="bg-orange-100 w-10 h-10 rounded-full items-center justify-center mr-3">
                <Ionicons name="airplane" size={18} color="#FF6B35" />
              </View>
              <View className="flex-1">
                <Text className="font-bold text-gray-800">{b.origin} → {b.destination}</Text>
                <Text className="text-gray-500 text-xs mt-0.5">
                  {b.departureAt ? new Date(b.departureAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                  {' · '}{b.totalAmount} {b.currency}
                </Text>
              </View>
              <View className="bg-green-100 px-2 py-1 rounded-full">
                <Text className="text-green-700 font-bold text-xs">Confirmé ✓</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Contacts Urgence */}
      <View className="mb-6">
        <Text className="font-bold text-gray-800 text-lg mb-4">Contacts d'urgence</Text>
        <View className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex-row items-center justify-between">
          <View className="flex-row items-center">
            <View className="bg-red-100 w-10 h-10 rounded-full items-center justify-center mr-3">
              <Ionicons name="medkit" size={20} color="#EF4444" />
            </View>
            <View>
              <Text className="font-bold text-gray-800">Urgences {voyage?.destination ?? ''}</Text>
              <Text className="text-gray-500 text-sm">Ambulance : 119</Text>
            </View>
          </View>
          <TouchableOpacity className="bg-red-50 p-2 rounded-full">
            <Ionicons name="call" size={20} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderTabDocs = () => (
    <View className="px-6 py-4">
      <View className="bg-green-50 p-4 rounded-xl border border-green-200 mb-6 flex-row items-center">
        <Ionicons name="checkmark-circle" size={24} color="#10B981" />
        <View className="ml-3 flex-1">
          <Text className="text-green-800 font-bold">Mode hors ligne activé</Text>
          <Text className="text-green-700 text-xs mt-1">
            Ces documents sont accessibles sans connexion internet.
          </Text>
        </View>
      </View>

      <TouchableOpacity
        className="border-2 border-dashed border-gray-300 rounded-2xl p-6 items-center justify-center mb-6 bg-gray-50"
        onPress={() =>
          Alert.alert("L'upload de documents sera disponible dans la prochaine version.")
        }
      >
        <View className="bg-white p-3 rounded-full mb-3 shadow-sm">
          <Ionicons name="cloud-upload-outline" size={28} color="#FF6B35" />
        </View>
        <Text className="text-gray-800 font-bold">Uploader un document</Text>
        <Text className="text-gray-500 text-sm mt-1">
          Billets, réservations, visas (PDF ou images)
        </Text>
      </TouchableOpacity>

      <Text className="font-bold text-gray-800 text-lg mb-4">Vos documents</Text>

      <View className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-4">
        <TouchableOpacity className="flex-row items-center p-4 border-b border-gray-50">
          <View className="bg-orange-100 p-3 rounded-xl mr-4">
            <Ionicons name="document-text" size={24} color="#FF6B35" />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-gray-800">Programme TravelFlow</Text>
            <Text className="text-gray-500 text-xs mt-1">Généré le 12 Avril • PDF</Text>
          </View>
          <Ionicons name="cloud-done" size={20} color="#10B981" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header Immersif */}
      <View className="h-64 relative bg-gray-900">
        <Image
          source={{ uri: voyage?.imageUrl || FALLBACK_IMAGE }}
          className="w-full h-full absolute opacity-70"
          resizeMode="cover"
        />
        <LinearGradient
          colors={['rgba(0,0,0,0.5)', 'transparent', 'rgba(0,0,0,0.8)']}
          className="absolute inset-0"
        />
        <SafeAreaView className="flex-1 justify-between p-6">
          <TouchableOpacity
            className="w-10 h-10 bg-white/20 rounded-full items-center justify-center backdrop-blur-md"
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <View>
            <View className="flex-row items-center mb-2">
              {voyage && diffDays(new Date().toISOString(), voyage.startDate) > 0 && (
                <View className="bg-white/20 px-2 py-1 rounded backdrop-blur-md flex-row items-center">
                  <Ionicons name="time" size={14} color="white" />
                  <Text className="text-white font-bold ml-1 text-xs">J-{diffDays(new Date().toISOString(), voyage.startDate)}</Text>
                </View>
              )}
              {voyage && (
                <View className="px-2 py-1 rounded ml-2" style={{ backgroundColor: STATUS_LABELS[voyage.status]?.bg ?? '#6B7280' }}>
                  <Text className="text-white font-bold text-xs">{STATUS_LABELS[voyage.status]?.label ?? voyage.status}</Text>
                </View>
              )}
            </View>
            <Text className="font-bold text-white text-3xl mb-1">{voyage?.title ?? '...'}</Text>
            <Text className="text-gray-200 font-medium">{voyage?.destination ?? ''}</Text>
          </View>
        </SafeAreaView>
      </View>

      {/* Barre de progression 4 étapes */}
      <View className="bg-white px-6 py-4 border-b border-gray-100 flex-row justify-between items-center relative">
        {/* Ligne de fond */}
        <View className="absolute top-8 left-10 right-10 h-1 bg-gray-100 -z-10" />

        {/* Étapes */}
        <View className="items-center z-10 w-1/4">
          <View className="w-8 h-8 rounded-full bg-green-500 items-center justify-center mb-1">
            <Ionicons name="checkmark" size={16} color="white" />
          </View>
          <Text className="text-xs font-bold text-gray-800">Programme</Text>
        </View>
        <View className="items-center z-10 w-1/4">
          <View className={`w-8 h-8 rounded-full items-center justify-center mb-1 ${flightBookings.length > 0 ? 'bg-green-500' : 'bg-primary'}`}>
            {flightBookings.length > 0
              ? <Ionicons name="checkmark" size={16} color="white" />
              : <Text className="text-white font-bold text-xs">2</Text>}
          </View>
          <Text className={`text-xs font-bold ${flightBookings.length > 0 ? 'text-green-600' : 'text-primary'}`}>Réservations</Text>
        </View>
        <View className="items-center z-10 w-1/4">
          <View className="w-8 h-8 rounded-full bg-white border-2 border-gray-200 items-center justify-center mb-1">
            <Text className="text-gray-400 font-bold text-xs">3</Text>
          </View>
          <Text className="text-xs font-medium text-gray-400">Documents</Text>
        </View>
        <View className="items-center z-10 w-1/4">
          <View className="w-8 h-8 rounded-full bg-white border-2 border-gray-200 items-center justify-center mb-1">
            <Text className="text-gray-400 font-bold text-xs">4</Text>
          </View>
          <Text className="text-xs font-medium text-gray-400">Voyage</Text>
        </View>
      </View>

      {/* Custom Tabs */}
      <View className="flex-row border-b border-gray-100 bg-white shadow-sm z-10">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
          <TouchableOpacity
            className={`px-6 py-4 items-center border-b-2 ${activeTab === 'vue_ensemble' ? 'border-primary' : 'border-transparent'}`}
            onPress={() => setActiveTab('vue_ensemble')}
          >
            <Text
              className={`font-bold ${activeTab === 'vue_ensemble' ? 'text-primary' : 'text-gray-500'}`}
            >
              Vue d'ensemble
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className={`px-6 py-4 items-center border-b-2 ${activeTab === 'itineraire' ? 'border-primary' : 'border-transparent'}`}
            onPress={() => router.push(`/programme/${programmeId ?? id}` as any)}
          >
            <Text className="font-bold text-gray-500">Itinéraire</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className={`px-6 py-4 items-center border-b-2 ${activeTab === 'budget' ? 'border-primary' : 'border-transparent'}`}
            onPress={() => setActiveTab('budget')}
          >
            <Text
              className={`font-bold ${activeTab === 'budget' ? 'text-primary' : 'text-gray-500'}`}
            >
              Budget
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className={`px-6 py-4 items-center border-b-2 ${activeTab === 'docs' ? 'border-primary' : 'border-transparent'}`}
            onPress={() => setActiveTab('docs')}
          >
            <Text
              className={`font-bold ${activeTab === 'docs' ? 'text-primary' : 'text-gray-500'}`}
            >
              Docs
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {activeTab === 'vue_ensemble' && renderTabVueEnsemble()}
        {activeTab === 'budget' && (
          <View className="p-6">
            {loadingVoyage ? (
              <ActivityIndicator color="#FF6B35" className="mt-10" />
            ) : budgetTotal > 0 ? (
              <>
                <View className="bg-orange-50 rounded-3xl p-6 mb-5 items-center border border-orange-100">
                  <Text className="text-gray-500 font-medium mb-1">Budget total estimé</Text>
                  <Text className="text-4xl font-bold text-gray-900">{budgetTotal} €</Text>
                  {voyage && (
                    <Text className="text-gray-400 text-sm mt-1">{voyage.destination}</Text>
                  )}
                </View>
                <TouchableOpacity
                  className="bg-white border border-gray-100 rounded-2xl p-4 flex-row items-center shadow-sm"
                  onPress={() => router.push(`/programme/${programmeId ?? id}` as any)}
                >
                  <Ionicons name="bar-chart-outline" size={22} color="#FF6B35" />
                  <View className="ml-3 flex-1">
                    <Text className="font-bold text-gray-800">Détail par jour</Text>
                    <Text className="text-gray-500 text-sm">Budget jour par jour et activités</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
                </TouchableOpacity>
              </>
            ) : (
              <View className="items-center py-16">
                <Ionicons name="pie-chart-outline" size={48} color="#D1D5DB" />
                <Text className="text-gray-400 mt-4 text-center font-medium">
                  Aucun programme généré pour ce voyage.
                </Text>
                <TouchableOpacity
                  className="mt-6 bg-primary px-6 py-3 rounded-full"
                  onPress={() => router.push('/creer' as any)}
                >
                  <Text className="text-white font-bold">Créer un itinéraire</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        {activeTab === 'docs' && renderTabDocs()}
        <View className="h-12" />
      </ScrollView>
    </SafeAreaView>
  );
}
