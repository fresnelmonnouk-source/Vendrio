// ─────────────────────────────────────────────────────────────
// app/(app)/passeport/[id].tsx — Vendrio
// Scan & vérification du passeport : « Scanner un document » (caméra) puis « Passeport détecté ».
// ─────────────────────────────────────────────────────────────

import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CheckCircle,
  CheckFat,
  CloudSlash,
  Globe,
  IdentificationCard,
  Images,
  Info,
  Lightning,
  ShieldCheck,
  WarningCircle,
  X,
  XCircle,
} from 'phosphor-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Image, Pressable, ActivityIndicator, Alert } from 'react-native';

import { ScanFrame, ScanVeil } from '../../../components/copilot/ScanFrame';
import { camera, kikoSize } from '../../../components/copilot/tokens';
import { KikoNote } from '../../../components/planning/KikoNote';
import { ListCard, Row } from '../../../components/profil/List';
import { Screen, Txt, Button, BackButton, useTheme } from '../../../components/ui';
import { passportService } from '../../../services/passportService';
import { supabase } from '../../../services/supabase';
import { useCopilotStore } from '../../../stores/copilotStore';
import { PassportData, PassportAlert } from '../../../types/passport';

// ─── Helpers de format ────────────────────────────────────────

const validDate = (iso?: string) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};
const fmtFull = (iso?: string) => {
  const d = validDate(iso);
  return d
    ? d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—';
};
const fmtMonth = (iso?: string) => {
  const d = validDate(iso);
  return d ? `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : '—';
};
const fmtLong = (iso?: string) => {
  const d = validDate(iso);
  return d
    ? d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
    : '—';
};

// ─── Alerte (thème) ───────────────────────────────────────────

const AlertCard = ({ alert }: { alert: PassportAlert }) => {
  const { c, accentText } = useTheme();
  const cfg = {
    critical: { bg: c.dangerBg, fg: c.dangerText, label: 'Critique', Icon: XCircle },
    warning: { bg: c.warningBg, fg: c.warningText, label: 'Attention', Icon: WarningCircle },
    info: { bg: c.surface, fg: accentText, label: 'Info', Icon: Info },
  }[alert.severity];
  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-start border border-v-border"
      style={{ backgroundColor: cfg.bg, borderRadius: 16, padding: 14, gap: 12 }}
    >
      <cfg.Icon size={20} color={cfg.fg} weight="regular" />
      <View className="flex-1">
        <Txt variant="rowTitle" style={{ color: cfg.fg }} className="mb-0.5">
          {cfg.label}
        </Txt>
        <Txt variant="bodySm" tone="strong">
          {alert.message}
        </Txt>
        {alert.actionLabel ? (
          <Txt variant="label" style={{ color: cfg.fg }} className="mt-1">
            {alert.actionLabel}
          </Txt>
        ) : null}
      </View>
    </View>
  );
};

// ─── Ligne de donnée ──────────────────────────────────────────

const DataRow = ({
  label,
  value,
  last,
  icon,
}: {
  label: string;
  value: string;
  last?: boolean;
  icon?: React.ReactNode;
}) => (
  <View
    accessible
    accessibilityLabel={`${label} : ${value}`}
    className={`flex-row items-center justify-between ${last ? '' : 'border-b border-v-border'}`}
    style={{ paddingVertical: 12, gap: 12 }}
  >
    <Txt variant="bodySm" tone="muted">
      {label}
    </Txt>
    <View className="flex-row items-center" style={{ gap: 6 }}>
      <Txt variant="bodySm" style={{ fontFamily: 'Manrope_700Bold' }} numberOfLines={1}>
        {value}
      </Txt>
      {icon}
    </View>
  </View>
);

// ─── Screen ───────────────────────────────────────────────────

type ScreenState = 'loading' | 'has_passport' | 'no_passport' | 'scanning' | 'camera_open';

export default function PasseportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c, accent, accentText, onAccent } = useTheme();
  const botName = useCopilotStore((s) => s.botName);

  const cameraRef = useRef<CameraView>(null);
  const [screenState, setScreenState] = useState<ScreenState>('loading');
  const [passport, setPassport] = useState<PassportData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [voyageDestination, setVoyageDestination] = useState('');
  const [voyageReturnDate, setVoyageReturnDate] = useState('2030-01-01');
  const [torch, setTorch] = useState(false);
  const [area, setArea] = useState({ w: 0, h: 0 });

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

  // Analyse une image (base64) : timer de sécurité indépendant de la chaîne async
  const runScan = async (base64: string) => {
    setScreenState('scanning');
    const safetyTimer = setTimeout(() => {
      setError('Délai dépassé (60s). Vérifiez votre connexion et réessayez.');
      setScreenState('no_passport');
    }, 60_000);

    try {
      const result = await passportService.scanPassport(
        base64,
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

  const handleTakePhoto = async () => {
    if (!cameraRef.current) {
      setError('Caméra non disponible. Réessayez.');
      return;
    }
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.15 });
      if (!photo.base64) throw new Error('Capture échouée — image vide.');
      await runScan(photo.base64);
    } catch {
      setError("Erreur lors du scan. Vérifiez la qualité de l'image.");
      setScreenState('no_passport');
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return;
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
        quality: 0.15,
      });
      const b64 = picked.canceled ? null : picked.assets[0]?.base64;
      if (b64) await runScan(b64);
    } catch {
      setError("Impossible de lire l'image choisie.");
      setScreenState('no_passport');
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

  // ── Loading / analyse ──
  if (screenState === 'loading' || screenState === 'scanning') {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-8" accessibilityLiveRegion="polite">
          <ActivityIndicator size="large" color={accent} />
          <Txt variant="rowTitle" tone="muted" className="mt-4 text-center">
            {screenState === 'scanning' ? 'Analyse du passeport en cours…' : 'Chargement…'}
          </Txt>
          {screenState === 'scanning' && (
            <>
              <Txt variant="bodySm" tone="faint" className="mt-2 text-center">
                Vérification de la validité et des règles visa
              </Txt>
              <Button
                label="Annuler"
                variant="outline"
                small
                className="mt-8 px-8"
                onPress={() => {
                  setError('Scan annulé.');
                  setScreenState('no_passport');
                }}
              />
            </>
          )}
        </View>
      </Screen>
    );
  }

  // ── Scanner un document (caméra) ──
  if (screenState === 'camera_open') {
    return (
      <View className="flex-1 bg-v-bg">
        <View
          className="flex-1 overflow-hidden"
          style={{ backgroundColor: camera.scan }}
          onLayout={(e) =>
            setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })
          }
        >
          <CameraView
            ref={cameraRef}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            facing="back"
            enableTorch={torch}
          />
          {area.w > 0 ? (
            <ScanVeil
              width={area.w}
              height={area.h}
              left={24}
              top={176}
              frameWidth={area.w - 48}
              frameHeight={258}
              color={c.scrim}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: 24, right: 24, top: 176, height: 258 }}
          >
            <ScanFrame scanning showLine borderWidth={3} />
          </View>

          <Txt
            variant="rowTitle"
            className="absolute left-0 right-0 text-center px-10"
            style={{ top: 456, color: camera.onCamera, lineHeight: 21 }}
            accessibilityLiveRegion="polite"
          >
            Placez la page photo du passeport dans le cadre
          </Txt>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer le scan"
            onPress={() => setScreenState(passport ? 'has_passport' : 'no_passport')}
            hitSlop={2}
            className="absolute items-center justify-center active:opacity-70"
            style={{
              top: 56,
              left: 18,
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: camera.chromeStrong,
            }}
          >
            <X size={18} color={camera.onCamera} weight="regular" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={torch ? 'Éteindre le flash' : 'Allumer le flash'}
            accessibilityState={{ selected: torch }}
            onPress={() => setTorch((t) => !t)}
            hitSlop={2}
            className="absolute items-center justify-center active:opacity-70"
            style={{
              top: 56,
              right: 18,
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: torch ? accent : camera.chromeStrong,
            }}
          >
            <Lightning
              size={18}
              color={torch ? onAccent : camera.onCamera}
              weight={torch ? 'fill' : 'regular'}
            />
          </Pressable>
        </View>

        <View
          className="bg-v-bg flex-row items-center justify-around"
          style={{ paddingTop: 20, paddingBottom: 40 }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choisir une image dans la galerie"
            onPress={handlePickFromGallery}
            className="bg-v-surface items-center justify-center active:opacity-70"
            style={{
              width: kikoSize.roundAction,
              height: kikoSize.roundAction,
              borderRadius: kikoSize.roundAction / 2,
            }}
          >
            <Images size={20} color={c.text} weight="regular" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Scanner le passeport"
            onPress={handleTakePhoto}
            style={{
              width: kikoSize.shutterOuter,
              height: kikoSize.shutterOuter,
              borderRadius: kikoSize.shutterOuter / 2,
              borderWidth: 4,
            }}
            className="border-v-inverse items-center justify-center active:opacity-80"
          >
            <View
              className="bg-v-inverse"
              style={{
                width: kikoSize.shutterInner,
                height: kikoSize.shutterInner,
                borderRadius: kikoSize.shutterInner / 2,
              }}
            />
          </Pressable>
          <View style={{ width: kikoSize.roundAction, height: kikoSize.roundAction }} />
        </View>
      </View>
    );
  }

  // ── Aucun passeport ──
  if (screenState === 'no_passport') {
    const benefits = [
      { Icon: ShieldCheck, text: 'Vérification automatique de la validité' },
      { Icon: WarningCircle, text: 'Alertes si renouvellement nécessaire' },
      { Icon: Globe, text: 'Règles visa selon votre nationalité' },
      { Icon: CloudSlash, text: 'Accès hors ligne à vos données' },
    ];
    return (
      <Screen>
        <View className="flex-row items-center px-[18px] pt-2" style={{ gap: 12 }}>
          <BackButton />
          <View className="flex-1">
            <Txt variant="pageTitle" accessibilityRole="header">
              Mon passeport
            </Txt>
            {voyageDestination ? (
              <Txt variant="label" tone="muted">
                {voyageDestination}
              </Txt>
            ) : null}
          </View>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 32, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center mb-8">
            <View
              className="items-center justify-center bg-v-accent-tint mb-6"
              style={{ width: 88, height: 88, borderRadius: 28 }}
            >
              <IdentificationCard size={40} color={accent} weight="regular" />
            </View>
            <Txt variant="cardTitle" className="text-center mb-2">
              Aucun passeport enregistré
            </Txt>
            <Txt variant="body" tone="muted" className="text-center px-4">
              Scannez votre passeport pour vérifier sa validité et les règles visa pour votre
              destination.
            </Txt>
          </View>

          {error ? (
            <View
              accessibilityRole="alert"
              className="flex-row items-center mb-6"
              style={{ backgroundColor: c.dangerBg, borderRadius: 16, padding: 14, gap: 12 }}
            >
              <WarningCircle size={20} color={c.dangerText} weight="regular" />
              <Txt variant="bodySm" tone="danger" className="flex-1">
                {error}
              </Txt>
            </View>
          ) : null}

          <ListCard round={20} className="p-4">
            <Txt variant="rowTitle" className="mb-3">
              Pourquoi scanner ?
            </Txt>
            <View style={{ gap: 12 }}>
              {benefits.map(({ Icon, text }) => (
                <View key={text} className="flex-row items-center" style={{ gap: 12 }}>
                  <View className="w-8 h-8 rounded-full bg-v-accent-tint items-center justify-center">
                    <Icon size={16} color={accentText} weight="regular" />
                  </View>
                  <Txt variant="bodySm" tone="strong" className="flex-1">
                    {text}
                  </Txt>
                </View>
              ))}
            </View>
          </ListCard>
        </ScrollView>

        <View className="px-4 pb-6">
          <Button label="Scanner mon passeport" onPress={handleScanPassport} />
        </View>
      </Screen>
    );
  }

  // ── Passeport détecté ──
  const alerts = passport?.alerts ?? [];
  const visaAlerts = alerts.filter((a) => a.type === 'visa_required');
  const shownAlerts = [
    ...alerts.filter((a) => a.severity === 'critical'),
    ...alerts.filter((a) => a.severity !== 'critical' && a.type !== 'visa_required'),
    ...visaAlerts.filter((a) => a.severity !== 'critical'),
  ];

  const dest = voyageDestination || 'cette destination';
  const validity = passport?.isExpirySufficient
    ? 'Valide plus de 6 mois après le retour.'
    : 'Expire trop tôt : renouvelez votre passeport avant le départ.';
  const visa = passport?.visaRequired
    ? `Visa requis pour ${dest}${passport.visaType ? ` (${passport.visaType})` : ''}.`
    : `Pas de visa requis pour ${dest}.`;

  return (
    <Screen>
      <View className="flex-row items-center px-[18px] pt-2" style={{ gap: 12 }}>
        <BackButton />
        <View className="flex-1">
          <Txt variant="pageTitle" accessibilityRole="header">
            Passeport détecté
          </Txt>
          <Txt variant="label" tone="muted" style={{ fontFamily: 'Manrope_400Regular' }}>
            {`Vérifiez les informations lues par ${botName}`}
          </Txt>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 24,
          gap: 12,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Aperçu du document */}
        <View
          className="bg-v-surface border border-v-border items-center justify-center overflow-hidden"
          style={{ height: 150, borderRadius: 18 }}
        >
          {passport?.imageUrl ? (
            <Image
              source={{ uri: passport.imageUrl }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
              accessibilityLabel="Aperçu du passeport scanné"
            />
          ) : (
            <IdentificationCard size={48} color={c.textFaint} weight="regular" />
          )}
          {passport?.isValid ? (
            <View
              className="absolute items-center justify-center bg-v-accent"
              style={{ top: 12, right: 12, width: 30, height: 30, borderRadius: 15 }}
            >
              <CheckFat size={16} color={onAccent} weight="fill" />
            </View>
          ) : null}
        </View>

        {/* Données lues */}
        <ListCard round={20} className="px-4">
          <DataRow label="Nom" value={(passport?.lastName ?? '—').toUpperCase()} />
          <DataRow label="Prénom" value={passport?.firstName ?? '—'} />
          <DataRow label="Nationalité" value={passport?.nationality ?? '—'} />
          <DataRow label="N° de passeport" value={passport?.passportNumber ?? '—'} />
          <DataRow label="Date de naissance" value={fmtFull(passport?.birthDate)} />
          <DataRow
            label="Expiration"
            value={fmtMonth(passport?.expiryDate)}
            last
            icon={
              passport?.isExpirySufficient ? (
                <CheckCircle size={16} color={accent} weight="fill" />
              ) : (
                <WarningCircle size={16} color={c.dangerText} weight="fill" />
              )
            }
          />
        </ListCard>

        {/* Note KIKO */}
        <KikoNote label={botName}>{`${validity} ${visa}`}</KikoNote>

        {shownAlerts.map((a, i) => (
          <AlertCard key={`${a.type}-${i}`} alert={a} />
        ))}

        {/* Voyage associé */}
        {voyageDestination ? (
          <ListCard round={18}>
            <Row
              label="Associer au voyage"
              value={voyageDestination}
              trailing="none"
              padV={14}
              last
            />
          </ListCard>
        ) : null}

        <Txt variant="meta" tone="faint" className="px-1">
          {`Scanné le ${fmtLong(passport?.scannedAt)}`}
        </Txt>
      </ScrollView>

      <View className="px-4 pb-6" style={{ gap: 4 }}>
        <Button label="Enregistrer dans le wallet" onPress={() => router.back()} />
        <Button label="Re-scanner" variant="ghost" small onPress={handleRescan} />
      </View>
    </Screen>
  );
}
