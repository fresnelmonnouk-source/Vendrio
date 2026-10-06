import React, { useEffect, useState } from 'react';
import { View, ScrollView, Image, Pressable, ActivityIndicator, Modal, FlatList } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  Heart, MapPin, CalendarBlank, Clock, Star, Camera, ImagesSquare, X, CaretRight,
} from 'phosphor-react-native';

import { explorerService, ExplorerDestination } from '../../../services/explorerService';
import { unsplashService, UnsplashPhoto } from '../../../services/unsplashService';
import { Screen, Txt, Button, IconButton, BackButton, useTheme } from '../../../components/ui';
import { PhotoBackdrop } from '../../../components/explorer/PhotoBackdrop';

const HERO_HEIGHT = 380;

export default function DestinationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c, accent, accentText } = useTheme();
  const [dest, setDest] = useState<ExplorerDestination | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [expModal, setExpModal] = useState<{ visible: boolean; title: string; photos: UnsplashPhoto[]; loading: boolean }>({
    visible: false, title: '', photos: [], loading: false,
  });

  const handleExpPress = async (exp: string) => {
    setExpModal({ visible: true, title: exp, photos: [], loading: true });
    const photos = await unsplashService.searchDestinationPhotos(`${dest?.name || ''} ${exp}`);
    setExpModal(prev => ({ ...prev, photos, loading: false }));
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    const { data } = await explorerService.getDestinationById(id);
    if (data) {
      setDest(data);
      setIsFavorite(data.isFavorite || false);
    }
    setLoading(false);
  };

  const handleToggleFavorite = async () => {
    if (!dest) return;
    const { success, isFavorite: newStatus } = await explorerService.toggleFavorite(dest.id);
    if (success) {
      setIsFavorite(newStatus || false);
    }
  };

  const handlePlanTrip = () => {
    if (!dest) return;
    // Rediriger vers Créer avec le paramètre de destination
    router.replace({
      pathname: '/creer',
      params: { prefilledDestination: dest.name }
    } as any);
  };

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={accent} />
        </View>
      </Screen>
    );
  }

  if (!dest) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center p-10">
          <Txt tone="muted" className="text-center mb-6">
            Destination introuvable.
          </Txt>
          <Button label="Retour" variant="outline" small className="px-8" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  const location = [dest.country, dest.continent].filter(Boolean).join(' · ');
  const stats = [
    { Icon: CalendarBlank, label: 'Meilleur moment', value: dest.bestTime },
    { Icon: Clock, label: 'Durée idéale', value: dest.duration },
    { Icon: Star, label: 'Note globale', value: '4.9/5' },
  ];

  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style="light" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Hero */}
        <PhotoBackdrop uri={dest.imageUrl} scrim="both" style={{ height: HERO_HEIGHT }}>
          <View className="flex-1 justify-end px-4 pb-6">
            <Txt variant="section" tone="accent" className="mb-1" numberOfLines={1}>
              {[dest.category, dest.country].filter(Boolean).join(' · ')}
            </Txt>
            <Txt variant="h1Hero" style={{ color: '#F3EFE7' }} numberOfLines={2}>
              {dest.name}
            </Txt>
          </View>
        </PhotoBackdrop>

        <View className="px-4 -mt-1">
          {/* Carte synthèse */}
          <View className="bg-v-surface border border-v-border rounded-[24px] p-[18px] mt-4">
            <View className="flex-row justify-between items-center mb-2">
              <Txt variant="rowTitle" className="flex-1 mr-3" numberOfLines={1}>
                À propos
              </Txt>
              <View className="bg-v-accent-tint rounded-full px-3 h-[26px] justify-center">
                <Txt variant="badge" tone="accent" accessibilityLabel={`Budget ${dest.budgetLevel}`}>
                  {dest.budgetLevel}
                </Txt>
              </View>
            </View>
            {location ? (
              <View className="flex-row items-center mb-2">
                <MapPin size={14} color={c.textMuted} />
                <Txt variant="meta" tone="muted" className="ml-1">
                  {location}
                </Txt>
              </View>
            ) : null}
            <Txt variant="body" tone="strong">
              {dest.description}
            </Txt>
          </View>

          {/* Stats */}
          <View className="flex-row mt-3" style={{ gap: 8 }}>
            {stats.map(({ Icon, label, value }) => (
              <View key={label} className="flex-1 bg-v-surface border border-v-border rounded-[20px] p-3 items-center">
                <Icon size={20} color={accentText} />
                <Txt variant="meta" tone="muted" className="mt-2 text-center">
                  {label}
                </Txt>
                <Txt variant="label" className="mt-0.5 text-center">
                  {value}
                </Txt>
              </View>
            ))}
          </View>

          {/* Top expériences */}
          <View className="flex-row justify-between items-center mt-8 mb-3">
            <Txt variant="section" tone="muted">
              Lieux & expériences
            </Txt>
            <View className="flex-row items-center">
              <Camera size={14} color={accentText} />
              <Txt variant="meta" tone="accent" className="ml-1">
                Touchez pour les photos
              </Txt>
            </View>
          </View>
          {dest.experiences.map((exp, index) => (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={`${exp}, voir les photos`}
              onPress={() => handleExpPress(exp)}
              className="flex-row items-center mb-3 bg-v-surface p-3 rounded-[20px] border border-v-border min-h-[64px] active:opacity-80"
            >
              <View className="w-[40px] h-[40px] rounded-[14px] bg-v-accent-tint items-center justify-center mr-3">
                <Txt variant="rowTitle" tone="accent">
                  {index + 1}
                </Txt>
              </View>
              <Txt variant="rowTitle" className="flex-1" numberOfLines={3}>
                {exp}
              </Txt>
              <ImagesSquare size={20} color={accentText} />
              <CaretRight size={16} color={c.textFaint} style={{ marginLeft: 6 }} />
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Boutons flottants sur la photo */}
      <View
        pointerEvents="box-none"
        className="absolute left-0 right-0 flex-row justify-between px-4"
        style={{ top: insets.top + 8 }}
      >
        <BackButton />
        <IconButton
          accessibilityLabel={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          onPress={handleToggleFavorite}
        >
          <Heart size={20} color={isFavorite ? accent : c.text} weight={isFavorite ? 'fill' : 'regular'} />
        </IconButton>
      </View>

      {/* Modal photos expérience (couleurs en dur : le Modal est hors de l'arbre de variables CSS) */}
      <Modal
        visible={expModal.visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setExpModal(prev => ({ ...prev, visible: false }))}
      >
        <View style={{ flex: 1, backgroundColor: c.bg }}>
          <View
            style={{
              flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
              paddingHorizontal: 16, paddingTop: 20, paddingBottom: 14,
              borderBottomWidth: 1, borderBottomColor: c.border,
            }}
          >
            <Txt variant="pageTitle" className="flex-1 mr-4" numberOfLines={2}>
              {expModal.title}
            </Txt>
            <IconButton
              accessibilityLabel="Fermer"
              onPress={() => setExpModal(prev => ({ ...prev, visible: false }))}
            >
              <X size={20} color={c.text} />
            </IconButton>
          </View>

          {expModal.loading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color={accent} />
              <Txt tone="muted" className="mt-3">Chargement des photos…</Txt>
            </View>
          ) : expModal.photos.length === 0 ? (
            <View className="flex-1 items-center justify-center px-10">
              <ImagesSquare size={56} color={c.textFaint} />
              <Txt tone="muted" className="mt-4 text-center">Aucune photo disponible pour cette expérience</Txt>
            </View>
          ) : (
            <FlatList
              data={expModal.photos}
              keyExtractor={item => item.id}
              numColumns={2}
              contentContainerStyle={{ padding: 12 }}
              columnWrapperStyle={{ gap: 8, marginBottom: 8 }}
              renderItem={({ item }) => (
                <View style={{ flex: 1 }}>
                  <Image
                    source={{ uri: item.urls.regular }}
                    accessibilityLabel={`Photo de ${expModal.title}, par ${item.user.name}`}
                    style={{ width: '100%', aspectRatio: 1, borderRadius: 16, backgroundColor: c.surface, resizeMode: 'cover' }}
                  />
                  <Txt variant="meta" tone="faint" className="mt-1 ml-1" numberOfLines={1}>
                    © {item.user.name}
                  </Txt>
                </View>
              )}
            />
          )}
        </View>
      </Modal>

      {/* CTA fixe */}
      <View
        className="absolute bottom-0 left-0 right-0 px-4 pt-3 bg-v-bg border-t border-v-border"
        style={{ paddingBottom: Math.max(insets.bottom, 12) + 4 }}
      >
        <Button label="Créer mon carnet avec KIKO" onPress={handlePlanTrip} />
      </View>
    </View>
  );
}
