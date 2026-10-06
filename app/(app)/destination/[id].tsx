import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { X, ImagesSquare } from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  Image,
  Pressable,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingCta } from '../../../components/explorer/FloatingCta';
import { PhotoBackdrop } from '../../../components/explorer/PhotoBackdrop';
import { PhotoBackButton } from '../../../components/explorer/PhotoRoundButton';
import { Screen, Txt, Button, IconButton, useTheme } from '../../../components/ui';
import { colors, fontFamily } from '../../../constants/theme';
import { explorerService, ExplorerDestination } from '../../../services/explorerService';
import { unsplashService, UnsplashPhoto } from '../../../services/unsplashService';

const HERO_HEIGHT = 300;

export default function DestinationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c, accent } = useTheme();
  const [dest, setDest] = useState<ExplorerDestination | null>(null);
  const [loading, setLoading] = useState(true);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [expModal, setExpModal] = useState<{
    visible: boolean;
    title: string;
    photos: UnsplashPhoto[];
    loading: boolean;
  }>({
    visible: false,
    title: '',
    photos: [],
    loading: false,
  });

  const handleExpPress = async (exp: string) => {
    setExpModal({ visible: true, title: exp, photos: [], loading: true });
    const photos = await unsplashService.searchDestinationPhotos(`${dest?.name || ''} ${exp}`);
    setExpModal((prev) => ({ ...prev, photos, loading: false }));
  };

  useEffect(() => {
    loadData();
  }, [id]);

  // Vignettes « Lieux » : 1re photo de chaque expérience (échec silencieux → fond neutre).
  useEffect(() => {
    if (!dest) return;
    let cancelled = false;
    Promise.all(
      dest.experiences.slice(0, 6).map(async (exp) => {
        const photos = await unsplashService.searchDestinationPhotos(`${dest.name} ${exp}`);
        return [exp, photos[0]?.urls.small] as const;
      }),
    )
      .then((pairs) => {
        if (cancelled) return;
        const next: Record<string, string> = {};
        pairs.forEach(([k, v]) => {
          if (v) next[k] = v;
        });
        setThumbs(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [dest]);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    const { data } = await explorerService.getDestinationById(id);
    if (data) {
      setDest(data);
    }
    setLoading(false);
  };

  const handlePlanTrip = () => {
    if (!dest) return;
    // Rediriger vers Créer avec le paramètre de destination
    router.replace({
      pathname: '/creer',
      params: { prefilledDestination: dest.name },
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
          <Button
            label="Retour"
            variant="outline"
            small
            className="px-8"
            onPress={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  const month = dest.bestTime
    ? `En ${dest.bestTime.charAt(0).toLowerCase()}${dest.bestTime.slice(1)}`
    : 'Meilleure période';
  const overline = (dest.continent || dest.country || dest.category || '').toUpperCase();

  return (
    <View className="flex-1 bg-v-bg">
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {/* Hero */}
        <PhotoBackdrop uri={dest.imageUrl} scrim="both" style={{ height: HERO_HEIGHT }}>
          <View className="flex-1 justify-end" style={{ paddingHorizontal: 22, paddingBottom: 8 }}>
            {overline ? (
              <Txt
                tone="accent"
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  fontFamily: fontFamily.bold,
                  letterSpacing: 1.44,
                }}
              >
                {overline}
              </Txt>
            ) : null}
            <Txt
              accessibilityRole="header"
              numberOfLines={2}
              style={{
                fontSize: 38,
                lineHeight: 42,
                fontFamily: fontFamily.extrabold,
                letterSpacing: -1.14,
                color: colors.dark.text,
              }}
            >
              {dest.name}
            </Txt>
          </View>
        </PhotoBackdrop>

        {/* Carte synthèse */}
        <View
          className="bg-v-surface border border-v-border rounded-[22px]"
          style={{
            marginTop: 8,
            marginHorizontal: 16,
            paddingVertical: 16,
            paddingHorizontal: 18,
            gap: 10,
          }}
        >
          <View className="flex-row justify-between items-center">
            <Txt
              style={{ fontSize: 15, lineHeight: 20, fontFamily: fontFamily.extrabold }}
              className="flex-1 mr-3"
            >
              {month}
            </Txt>
            {dest.duration ? (
              <Txt style={{ fontSize: 13, lineHeight: 18 }} tone="muted">
                {dest.duration}
              </Txt>
            ) : null}
          </View>
          <Txt variant="bodySm" tone="strong" style={{ lineHeight: 21 }}>
            {dest.description}
          </Txt>
        </View>

        {/* Lieux */}
        {dest.experiences.length > 0 ? (
          <>
            <Txt
              variant="section"
              tone="muted"
              style={{ paddingHorizontal: 22, paddingTop: 20, paddingBottom: 10 }}
            >
              Lieux
            </Txt>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
            >
              {dest.experiences.map((exp, index) => (
                <Pressable
                  key={index}
                  accessibilityRole="button"
                  accessibilityLabel={`${exp}, voir les photos`}
                  onPress={() => handleExpPress(exp)}
                  className="active:opacity-80"
                  style={{ width: 130 }}
                >
                  <View
                    className="bg-v-surface overflow-hidden"
                    style={{ width: 130, height: 96, borderRadius: 16 }}
                  >
                    {thumbs[exp] ? (
                      <Image
                        source={{ uri: thumbs[exp] }}
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        style={{ width: 130, height: 96, resizeMode: 'cover' }}
                      />
                    ) : null}
                  </View>
                  <Txt
                    style={{
                      fontSize: 14,
                      lineHeight: 19,
                      fontFamily: fontFamily.bold,
                      marginTop: 6,
                    }}
                    numberOfLines={2}
                  >
                    {exp}
                  </Txt>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}
      </ScrollView>

      {/* Retour sur photo */}
      <View pointerEvents="box-none" className="absolute" style={{ top: insets.top + 8, left: 18 }}>
        <PhotoBackButton />
      </View>

      {/* Modal photos expérience (couleurs en dur : le Modal est hors de l'arbre de variables CSS) */}
      <Modal
        visible={expModal.visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setExpModal((prev) => ({ ...prev, visible: false }))}
      >
        <View style={{ flex: 1, backgroundColor: c.bg }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingTop: 20,
              paddingBottom: 14,
              borderBottomWidth: 1,
              borderBottomColor: c.border,
            }}
          >
            <Txt variant="pageTitle" className="flex-1 mr-4" numberOfLines={2}>
              {expModal.title}
            </Txt>
            <IconButton
              accessibilityLabel="Fermer"
              onPress={() => setExpModal((prev) => ({ ...prev, visible: false }))}
            >
              <X size={20} color={c.text} />
            </IconButton>
          </View>

          {expModal.loading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color={accent} />
              <Txt tone="muted" className="mt-3">
                Chargement des photos…
              </Txt>
            </View>
          ) : expModal.photos.length === 0 ? (
            <View className="flex-1 items-center justify-center px-10">
              <ImagesSquare size={56} color={c.textFaint} />
              <Txt tone="muted" className="mt-4 text-center">
                Aucune photo disponible pour cette expérience
              </Txt>
            </View>
          ) : (
            <FlatList
              data={expModal.photos}
              keyExtractor={(item) => item.id}
              numColumns={2}
              contentContainerStyle={{ padding: 12 }}
              columnWrapperStyle={{ gap: 8, marginBottom: 8 }}
              renderItem={({ item }) => (
                <View style={{ flex: 1 }}>
                  <Image
                    source={{ uri: item.urls.regular }}
                    accessibilityLabel={`Photo de ${expModal.title}, par ${item.user.name}`}
                    style={{
                      width: '100%',
                      aspectRatio: 1,
                      borderRadius: 16,
                      backgroundColor: c.surface,
                      resizeMode: 'cover',
                    }}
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

      <FloatingCta label="Créer mon carnet avec KIKO" onPress={handlePlanTrip} />
    </View>
  );
}
