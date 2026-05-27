// ─────────────────────────────────────────────────────────────
// app/(app)/passeport/[id].tsx — TravelFlow AI V1.0
// Écran Scan & Vérification Passeport
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { passportService } from '../../../services/passportService';
import { PassportData, PassportAlert } from '../../../types/passport';
import { supabase } from '../../../services/supabase';

// ─── Alert Card Component ─────────────────────────────────────

const AlertCard = ({ alert }: { alert: PassportAlert }) => {
  const SEVERITY_CONFIG = {
    critical: {
      bg: '#FEF2F2',
      border: '#FECACA',
      icon: 'close-circle',
      color: '#EF4444',
      label: 'Critique',
    },
    warning: {
      bg: '#FFFBEB',
      border: '#FDE68A',
      icon: 'warning',
      color: '#F59E0B',
      label: 'Attention',
    },
    info: {
      bg: '#EFF6FF',
      border: '#BFDBFE',
      icon: 'information-circle',
      color: '#3B82F6',
      label: 'Info',
    },
  };

  const config = SEVERITY_CONFIG[alert.severity];

  return (
    <View
      style={{ backgroundColor: config.bg, borderColor: config.border }}
      className="rounded-2xl p-4 mb-3 border"
    >
      <View className="flex-row items-start">
        <Ionicons name={config.icon as any} size={20} color={config.color} />
        <View className="ml-3 flex-1">
          <Text style={{ color: config.color }} className="font-bold text-sm mb-1">
            {config.label}
          </Text>
          <Text className="text-gray-700 text-sm leading-relaxed">{alert.message}</Text>
          {alert.actionLabel && (
            <TouchableOpacity className="mt-2">
              <Text style={{ color: config.color }} className="font-bold text-sm underline">
                {alert.actionLabel} →
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

// ─── Info Row Component ───────────────────────────────────────

const InfoRow = ({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) => (
  <View className="flex-row items-center justify-between py-3 border-b border-gray-50">
    <Text className="text-gray-500 font-medium text-sm">{label}</Text>
    <Text className={`font-bold text-sm ${highlight ? 'text-green-600' : 'text-gray-800'}`}>
      {value}
    </Text>
  </View>
);

// ─── Screen ───────────────────────────────────────────────────

type ScreenState = 'loading' | 'has_passport' | 'no_passport' | 'scanning' | 'camera_open';

export default function PasseportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const cameraRef = useRef<CameraView>(null);
  const [screenState, setScreenState] = useState<ScreenState>('loading');
  const [passport, setPassport] = useState<PassportData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [voyageDestination, setVoyageDestination] = useState('');
  const [voyageReturnDate, setVoyageReturnDate] = useState('2030-01-01');

  useEffect(() => {
    const loadVoyage = async () => {
      if (!id) return;
      const { data } = await supabase
        .from('voyages')
        .select('destination, endDate')
        .eq('id', id)
        .maybeSingle();
      if (data) {
        setVoyageDestination(data.destination || '');
        setVoyageReturnDate(data.endDate || '2030-01-01');
      }
    };
    loadVoyage();
    loadPassport();
  }, []);

  const loadPassport = async () => {
    setScreenState('loading');
    try {
      const { data, error } = await passportService.getPassportForVoyage(id ?? 'v-1');
      if (error) {
        setError(error);
        setScreenState('no_passport');
      } else if (data) {
        setPassport(data);
        setScreenState('has_passport');
      } else {
        setScreenState('no_passport');
      }
    } catch {
      setError('Impossible de charger les données du passeport.');
      setScreenState('no_passport');
    }
  };

  const handleScanPassport = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert(
          'Permission requise',
          "L'accès à la caméra est nécessaire pour scanner le passeport.",
        );
        return;
      }
    }
    setScreenState('camera_open');
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current) {
      setError('Caméra non disponible. Réessayez.');
      return;
    }
    setScreenState('scanning');

    // Timer de sécurité indépendant de la chaîne async
    const safetyTimer = setTimeout(() => {
      setError('Délai dépassé (60s). Vérifiez votre connexion et réessayez.');
      setScreenState('no_passport');
    }, 60_000);

    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.15 });
      if (!photo.base64) throw new Error('Capture échouée — image vide.');

      const result = await passportService.scanPassport(
        photo.base64,
        id ?? '',
        voyageDestination,
        voyageReturnDate,
      );
      if (result.success && result.data) {
        setPassport(result.data);
        setScreenState('has_passport');
      } else {
        setError(result.error ?? 'Scan échoué. Réessayez en bonnes conditions lumineuses.');
        setScreenState('no_passport');
      }
    } catch {
      setError("Erreur lors du scan. Vérifiez la qualité de l'image.");
      setScreenState('no_passport');
    } finally {
      clearTimeout(safetyTimer);
    }
  };

  const handleRescan = () => {
    Alert.alert(
      'Re-scanner le passeport',
      'Cette action remplacera les données actuelles. Continuer ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Scanner', onPress: handleScanPassport },
      ],
    );
  };

  // ── Loading ──
  if (screenState === 'loading' || screenState === 'scanning') {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center px-8">
        <ActivityIndicator size="large" color="#FF6B35" />
        <Text className="text-gray-600 font-medium mt-4 text-center">
          {screenState === 'scanning' ? 'Analyse du passeport en cours…' : 'Chargement…'}
        </Text>
        {screenState === 'scanning' && (
          <>
            <Text className="text-gray-400 text-sm mt-2 text-center">
              Vérification de la validité et des règles visa
            </Text>
            <TouchableOpacity
              className="mt-8 px-6 py-3 border border-gray-300 rounded-full"
              onPress={() => { setError('Scan annulé.'); setScreenState('no_passport'); }}
            >
              <Text className="text-gray-500 font-medium">Annuler</Text>
            </TouchableOpacity>
          </>
        )}
      </SafeAreaView>
    );
  }

  // ── Camera Open ──
  if (screenState === 'camera_open') {
    return (
      <SafeAreaView className="flex-1 bg-black">
        <View className="absolute top-10 left-6 z-10">
          <TouchableOpacity
            onPress={() => setScreenState('no_passport')}
            className="w-10 h-10 bg-black/50 rounded-full items-center justify-center"
          >
            <Ionicons name="close" size={24} color="white" />
          </TouchableOpacity>
        </View>
        <View style={{ flex: 1 }}>
          <CameraView
            ref={cameraRef}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            facing="back"
          />
          <View className="flex-1 justify-center items-center">
            {/* Zone Photo (Haut) */}
            <View style={{ height: 248 }} className="w-11/12 border-2 border-white/40 rounded-3xl bg-black/20 mb-3 items-center justify-center">
              <Ionicons name="person-outline" size={14} color="rgba(255,255,255,0.3)" />
              <Text className="text-white/40 text-xs font-bold mt-2 uppercase tracking-wider">Zone photo</Text>
            </View>

            {/* Zone MRZ (Bas) */}
            <View style={{ height: 75 }} className="w-11/12 border-2 border-primary/60 rounded-2xl bg-black/10 items-center justify-center">
              <Text className="text-primary/60 text-xs font-bold uppercase tracking-wider">Zone MRZ</Text>
            </View>
            
            <Text className="text-white text-center font-bold mt-4 px-6 py-2.5 bg-black/60 rounded-2xl text-sm">
              Alignez le visage (haut) et la zone MRZ (bas)
            </Text>
          </View>
          <View className="absolute bottom-12 w-full items-center">
            <TouchableOpacity
              onPress={handleTakePhoto}
              className="w-20 h-20 bg-white rounded-full items-center justify-center"
            >
              <View className="w-16 h-16 bg-white border-4 border-black/10 rounded-full" />
            </TouchableOpacity>
            <Text className="text-white text-xs font-bold mt-4 bg-black/40 px-3 py-1 rounded">
              Appuyez pour scanner
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ── No passport ──
  if (screenState === 'no_passport') {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        {/* Header */}
        <View className="bg-white px-6 pt-4 pb-6 border-b border-gray-100">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center mb-4"
          >
            <Ionicons name="arrow-back" size={22} color="#374151" />
          </TouchableOpacity>
          <Text className="font-bold text-gray-800 text-2xl">Mon Passeport</Text>
          <Text className="text-gray-500 font-medium mt-1">{voyageDestination || '—'}</Text>
        </View>

        <ScrollView className="flex-1 px-6 pt-8" showsVerticalScrollIndicator={false}>
          {/* Illustration */}
          <View className="items-center mb-8">
            <View className="w-28 h-28 bg-orange-100 rounded-full items-center justify-center mb-6">
              <Ionicons name="id-card-outline" size={56} color="#FF6B35" />
            </View>
            <Text className="font-bold text-gray-800 text-xl text-center mb-2">
              Aucun passeport enregistré
            </Text>
            <Text className="text-gray-500 text-center leading-relaxed px-4">
              Scannez votre passeport pour vérifier sa validité et les règles visa pour votre
              destination.
            </Text>
          </View>

          {/* Error message */}
          {error && (
            <View className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <View className="flex-row items-center">
                <Ionicons name="alert-circle" size={20} color="#EF4444" />
                <Text className="text-red-700 font-medium ml-2 flex-1">{error}</Text>
              </View>
            </View>
          )}

          {/* Benefits */}
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-6">
            <Text className="font-bold text-gray-800 mb-4">Pourquoi scanner ?</Text>
            {[
              { icon: 'shield-checkmark', text: 'Vérification automatique de la validité' },
              { icon: 'alert-circle', text: 'Alertes si renouvellement nécessaire' },
              { icon: 'globe', text: 'Règles visa selon votre nationalité' },
              { icon: 'cloud-offline', text: 'Accès hors ligne à vos données' },
            ].map((item, idx) => (
              <View key={idx} className="flex-row items-center mb-3 last:mb-0">
                <View className="w-8 h-8 bg-orange-50 rounded-full items-center justify-center mr-3">
                  <Ionicons name={item.icon as any} size={16} color="#FF6B35" />
                </View>
                <Text className="text-gray-700 font-medium text-sm flex-1">{item.text}</Text>
              </View>
            ))}
          </View>

          {/* CTA Scan */}
          <TouchableOpacity
            onPress={handleScanPassport}
            className="bg-primary rounded-2xl py-4 items-center shadow-md mb-12"
            activeOpacity={0.85}
          >
            <View className="flex-row items-center">
              <Ionicons name="camera" size={22} color="white" />
              <Text className="text-white font-bold text-base ml-2">Scanner mon passeport</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Has passport ──
  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  const criticalAlerts = passport?.alerts.filter((a) => a.severity === 'critical') ?? [];
  const otherAlerts = passport?.alerts.filter((a) => a.severity !== 'critical') ?? [];

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* ── Header ── */}
      <LinearGradient
        colors={
          passport?.isValid && passport?.isExpirySufficient
            ? ['#059669', '#10B981']
            : ['#DC2626', '#EF4444']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="px-6 pt-4 pb-6"
      >
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 bg-white/20 rounded-full items-center justify-center mb-4"
        >
          <Ionicons name="arrow-back" size={22} color="white" />
        </TouchableOpacity>

        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-white font-bold text-2xl">Mon Passeport</Text>
            <Text className="text-white/80 font-medium mt-1">
              {passport?.firstName} {passport?.lastName}
            </Text>
          </View>
          {/* Valid badge */}
          <View className="bg-white/20 rounded-xl px-4 py-2 items-center">
            <Ionicons
              name={passport?.isValid ? 'checkmark-circle' : 'close-circle'}
              size={28}
              color="white"
            />
            <Text className="text-white font-bold text-xs mt-1">
              {passport?.isValid && passport?.isExpirySufficient ? 'Valide' : 'À renouveler'}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-4 pt-4 pb-12">
          {/* ── Alertes ── */}
          {criticalAlerts.length > 0 && (
            <View className="mb-4">
              <Text className="font-bold text-gray-800 mb-3">⚠️ Actions requises</Text>
              {criticalAlerts.map((alert, idx) => (
                <AlertCard key={idx} alert={alert} />
              ))}
            </View>
          )}

          {/* ── Données MRZ ── */}
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-4">
            <View className="flex-row items-center mb-4">
              <View className="w-10 h-10 bg-gray-100 rounded-full items-center justify-center mr-3">
                <Ionicons name="id-card" size={20} color="#374151" />
              </View>
              <Text className="font-bold text-gray-800 text-lg">Données du passeport</Text>
            </View>

            <InfoRow label="Nom" value={`${passport?.firstName} ${passport?.lastName}`} />
            <InfoRow label="Nationalité" value={passport?.nationality ?? '—'} />
            <InfoRow label="Date de naissance" value={formatDate(passport?.birthDate ?? '')} />
            <InfoRow label="N° passeport" value={passport?.passportNumber ?? '—'} />
            <InfoRow
              label="Expire le"
              value={formatDate(passport?.expiryDate ?? '')}
              highlight={passport?.isExpirySufficient}
            />
            <InfoRow
              label="Visa requis"
              value={passport?.visaRequired ? `Oui — ${passport.visaType}` : 'Non ✓'}
              highlight={!passport?.visaRequired}
            />
          </View>

          {/* ── Règles d'entrée ── */}
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-4">
            <View className="flex-row items-center mb-4">
              <View className="w-10 h-10 bg-blue-50 rounded-full items-center justify-center mr-3">
                <Ionicons name="globe" size={20} color="#3B82F6" />
              </View>
              <Text className="font-bold text-gray-800 text-lg" numberOfLines={1}>
                Règles d'entrée — {voyageDestination || 'Destination'}
              </Text>
            </View>

            {passport?.visaRequired ? (
              <View className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-3">
                <View className="flex-row items-start">
                  <Ionicons name="warning" size={20} color="#F59E0B" />
                  <View className="ml-3 flex-1">
                    <Text className="font-bold text-amber-800">Visa requis</Text>
                    <Text className="text-amber-700 text-sm mt-1">
                      Un visa {passport.visaType ? `de type « ${passport.visaType} »` : ''} est nécessaire pour entrer à {voyageDestination || 'cette destination'}.
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              <View className="bg-green-50 border border-green-200 rounded-xl p-4 mb-3">
                <View className="flex-row items-start">
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  <View className="ml-3 flex-1">
                    <Text className="font-bold text-green-800">Entrée sans visa</Text>
                    <Text className="text-green-700 text-sm mt-1">
                      Aucun visa requis pour {voyageDestination || 'cette destination'} selon votre nationalité ({passport?.nationality ?? '—'}).
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {passport?.alerts.filter(a => a.type === 'visa_required').map((a, i) => (
              <AlertCard key={i} alert={a} />
            ))}
          </View>

          {/* ── Autres alertes ── */}
          {otherAlerts.length > 0 && (
            <View className="mb-4">
              <Text className="font-bold text-gray-800 mb-3">Informations</Text>
              {otherAlerts.map((alert, idx) => (
                <AlertCard key={idx} alert={alert} />
              ))}
            </View>
          )}

          {/* ── Scanné le / Rescan ── */}
          <View className="bg-gray-100 rounded-2xl p-4 mb-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-gray-500 text-xs font-medium">Scanné le</Text>
                <Text className="text-gray-700 font-bold text-sm">
                  {formatDate(passport?.scannedAt ?? '')}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleRescan}
                className="flex-row items-center bg-white rounded-xl px-4 py-2 shadow-sm"
              >
                <Ionicons name="refresh" size={16} color="#FF6B35" />
                <Text className="text-primary font-bold text-sm ml-1">Re-scanner</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
