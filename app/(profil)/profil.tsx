import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
import { Buildings, Camera, CaretRight, MapTrifold } from 'phosphor-react-native';
import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, Image, Pressable, ActivityIndicator, Linking } from 'react-native';

import { EditSheet } from '../../components/profil/EditSheet';
import { ListCard, Row } from '../../components/profil/List';
import { Sheet } from '../../components/profil/Sheet';
import { Screen, Txt, useTheme } from '../../components/ui';
import { accents, avatarBgDark } from '../../constants/theme';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { useVoyageStore } from '../../stores/voyageStore';

// Profil voyageur : avatar, statut, 3 statistiques, liste de navigation, « Autres profils » (affichage seul).
export default function ProfilScreen() {
  const router = useRouter();
  const { c, accent, accentText, theme } = useTheme();
  const { user, profile } = useAuthStore();
  const { voyages, fetchVoyages } = useVoyageStore();
  const unread = useNotificationStore((s) => s.unreadCount);

  useEffect(() => {
    fetchVoyages();
  }, []);

  const statVoyages = voyages.filter(
    (v) => v.status === 'completed' || v.status === 'active',
  ).length;
  const statPays = new Set(voyages.flatMap((v) => v.countries ?? [])).size;
  const statAvis = voyages.filter((v) => v.nps != null).length;

  // Documents : passeport du voyage en cours (sinon en préparation, sinon le plus récent).
  const docsVoyage = useMemo(
    () =>
      voyages.find((v) => v.status === 'active') ??
      voyages.find((v) => v.status === 'preparing') ??
      voyages[0] ??
      null,
    [voyages],
  );

  const [modalType, setModalType] = useState<'profile' | 'help' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const openModal = (type: 'profile' | 'help') => {
    setErrorMsg(null);
    setModalType(type);
  };

  const handleUpdateProfile = async (newName: string) => {
    const sanitized = newName.trim();
    if (sanitized.length < 2 || sanitized.length > 50) {
      setErrorMsg('Le prénom doit faire entre 2 et 50 caractères.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const { success } = await authService.updateProfile({ firstName: sanitized });
      setLoading(false);
      if (success) {
        setModalType(null);
      } else {
        setErrorMsg('Impossible de mettre à jour le profil. Réessayez plus tard.');
      }
    } catch (e) {
      setLoading(false);
      setErrorMsg('Une erreur réseau est survenue.');
    }
  };

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('Nous avons besoin de votre permission pour accéder à vos photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0].uri) {
      setUploading(true);
      try {
        const { success, publicUrl, error } = await authService.uploadAvatar(
          user!.id,
          result.assets[0].uri,
        );
        if (success && publicUrl) {
          await authService.updateProfile({ avatarUrl: publicUrl });
        } else {
          alert(error || "Erreur lors de l'upload de l'image.");
        }
      } catch (e) {
        alert("Une erreur est survenue lors de l'upload.");
      } finally {
        setUploading(false);
      }
    }
  };

  const firstName = profile?.firstName || user?.email?.split('@')[0] || 'Voyageur';
  const lastName = profile?.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim();
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?';
  const avatarUrl = profile?.avatarUrl ?? null;

  const stats = [
    { n: statVoyages, label: statVoyages > 1 ? 'voyages' : 'voyage' },
    { n: statPays, label: 'pays' },
    { n: statAvis, label: 'avis' },
  ];

  const helpItems = [
    {
      label: 'Nous écrire par e-mail',
      sub: 'support@travelflow.app',
      url: 'mailto:support@travelflow.app',
    },
    { label: 'Chat WhatsApp', sub: 'Réponse rapide · 9h-18h', url: 'https://wa.me/33600000000' },
    {
      label: 'FAQ et tutoriels',
      sub: 'Accéder à la documentation',
      url: 'https://travelflow.app/aide',
    },
    {
      label: 'Laisser un avis',
      sub: "Sur l'App Store / Play Store",
      url: 'https://travelflow.app',
    },
  ];

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 20 }}
      >
        {/* Avatar, nom, statut */}
        <View className="items-center" style={{ gap: 8, paddingTop: 10, paddingBottom: 20 }}>
          <View>
            <View
              className="items-center justify-center overflow-hidden"
              style={{
                width: 88,
                height: 88,
                borderRadius: 44,
                backgroundColor: theme === 'dark' ? avatarBgDark : accents.voyageur.tint,
              }}
            >
              {avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={{ width: '100%', height: '100%' }}
                  accessibilityLabel="Photo de profil"
                />
              ) : (
                <Txt
                  variant="greeting"
                  tone="accent"
                  style={{ fontSize: 28, fontFamily: 'Manrope_800ExtraBold' }}
                >
                  {initials}
                </Txt>
              )}
              {uploading ? (
                <View
                  className="absolute inset-0 items-center justify-center"
                  style={{ backgroundColor: c.scrim }}
                >
                  <ActivityIndicator color={accent} />
                </View>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Changer la photo de profil"
              onPress={handlePickImage}
              hitSlop={8}
              className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-v-surface border border-v-border items-center justify-center active:opacity-70"
            >
              <Camera size={14} color={accentText} weight="regular" />
            </Pressable>
          </View>
          <Txt
            variant="greeting"
            accessibilityRole="header"
            style={{ fontFamily: 'Manrope_800ExtraBold' }}
          >
            {fullName}
          </Txt>
          <View
            className="rounded-full bg-v-accent"
            style={{ paddingHorizontal: 11, paddingVertical: 5 }}
          >
            <Txt variant="badge" tone="onaccent" style={{ fontSize: 12 }}>
              VOYAGEUR
            </Txt>
          </View>
        </View>

        {/* 3 statistiques */}
        <View className="flex-row" style={{ gap: 8 }} accessibilityRole="summary">
          {stats.map((s) => (
            <View
              key={s.label}
              className="flex-1 bg-v-surface items-center"
              style={{ borderRadius: 16, padding: 12 }}
            >
              <Txt variant="pageTitle" style={{ fontSize: 20, lineHeight: 26 }}>
                {s.n}
              </Txt>
              <Txt variant="meta" tone="muted">
                {s.label}
              </Txt>
            </View>
          ))}
        </View>

        {/* Liste principale (r22) */}
        <ListCard className="mt-4">
          <Row label="Mes voyages" onPress={() => router.push('/mes-voyages' as Href)} />
          <Row label="Messages" onPress={() => router.push('/messages' as Href)} />
          <Row
            label="Notifications"
            value={unread > 0 ? String(unread) : undefined}
            accentValue={unread > 0}
            trailing={unread > 0 ? 'arrow' : 'caret'}
            accessibilityLabel={unread > 0 ? `Notifications, ${unread} non lues` : 'Notifications'}
            onPress={() => router.push('/notifications' as Href)}
          />
          {docsVoyage ? (
            <Row
              label="Documents"
              onPress={() => router.push(`/passeport/${docsVoyage.id}` as Href)}
            />
          ) : null}
          <Row
            label="Paramètres"
            last
            onPress={() => router.push('/(profil)/parametres' as Href)}
          />
        </ListCard>

        {/* Raccourcis du compte */}
        <ListCard className="mt-3">
          <Row label="Modifier mon profil" onPress={() => openModal('profile')} />
          <Row label="Mes réservations" onPress={() => router.push('/mes-reservations' as Href)} />
          <Row label="Mes proches" onPress={() => router.push('/(profil)/mes-proches' as Href)} />
          <Row label="Aide et retour" last onPress={() => openModal('help')} />
        </ListCard>

        {/* Autres profils (affichage seul, non branché) */}
        <ListCard className="mt-3 p-4">
          <View style={{ gap: 12 }}>
            <Txt variant="section" tone="muted" accessibilityRole="header">
              Autres profils
            </Txt>
            <Txt
              variant="label"
              tone="muted"
              style={{ fontFamily: 'Manrope_400Regular', lineHeight: 19 }}
            >
              Les profils Pro et Agence sont des comptes séparés, avec leurs propres identifiants.
            </Txt>
            {[
              { label: 'Se connecter à un profil Pro', Icon: MapTrifold, color: accents.pro.solid },
              {
                label: 'Se connecter à un profil Agence',
                Icon: Buildings,
                color: accents.agence.solid,
              },
            ].map(({ label, Icon, color }) => (
              <View key={label} className="flex-row items-center" style={{ gap: 12 }}>
                <View
                  className="items-center justify-center bg-v-border"
                  style={{ width: 36, height: 36, borderRadius: 12 }}
                >
                  <Icon size={18} color={color} weight="regular" />
                </View>
                <Txt variant="body" className="flex-1">
                  {label}
                </Txt>
                <CaretRight size={16} color={c.textMuted} weight="regular" />
              </View>
            ))}
          </View>
        </ListCard>
      </ScrollView>

      <EditSheet
        visible={modalType === 'profile'}
        title="Modifier mon profil"
        label="Votre prénom"
        value={firstName}
        onSave={handleUpdateProfile}
        onClose={() => setModalType(null)}
        loading={loading}
        errorMsg={modalType === 'profile' ? errorMsg : null}
      />

      <Sheet
        visible={modalType === 'help'}
        title="Aide et retour"
        onClose={() => setModalType(null)}
      >
        {helpItems.map((item, idx) => (
          <Pressable
            key={item.label}
            accessibilityRole="link"
            accessibilityLabel={`${item.label}, ${item.sub}`}
            onPress={() => Linking.openURL(item.url)}
            className={`min-h-[56px] py-3 justify-center active:opacity-70 ${idx < helpItems.length - 1 ? 'border-b border-v-border' : ''}`}
          >
            <Txt variant="body">{item.label}</Txt>
            <Txt variant="meta" tone="muted">
              {item.sub}
            </Txt>
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}
