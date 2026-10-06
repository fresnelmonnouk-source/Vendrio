import { LinearGradient } from 'expo-linear-gradient';
import { Star } from 'phosphor-react-native';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Txt, useTheme } from '../ui';
import { DAY_MS, diffDays, fmtRange, onPhoto, plural } from './format';
import type { Voyage } from '../../types/voyage';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1488085061387-422e29b40080?q=80&w=600&auto=format&fit=crop';

interface Props {
  voyage: Voyage;
  onPress: () => void;
  /** Appui long : propose la suppression (le bouton corbeille n'existe pas dans la maquette). */
  onDelete: () => void;
  /** Voyage terminé sans avis : propose « Laisser un avis ». */
  onReview?: () => void;
}

// Carte « voyage à venir » : photo + voile, eyebrow accent, titre, dates · voyageurs.
// Carte « voyage passé » : miniature à gauche, note, lien « Revoir ».
export function VoyageCard({ voyage, onPress, onDelete, onReview }: Props) {
  const { accentText, c } = useTheme();
  const isCompleted = voyage.status === 'completed';
  const imageUrl = voyage.imageUrl || FALLBACK_IMAGE;
  const range = fmtRange(voyage.startDate, voyage.endDate);
  const nights = Math.max(0, diffDays(voyage.startDate, voyage.endDate));
  const days = nights + 1;
  const deleteAction = [{ name: 'delete', label: `Supprimer le voyage ${voyage.title}` }];
  const onAction = (e: { nativeEvent: { actionName: string } }) => {
    if (e.nativeEvent.actionName === 'delete') onDelete();
  };

  if (isCompleted) {
    const rated = voyage.nps != null;
    return (
      <View className="mb-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${voyage.title}, ${range}, ${plural(days, 'jour', 'jours')}${rated ? `, noté ${voyage.nps} sur 10` : ''}`}
          accessibilityActions={deleteAction}
          onAccessibilityAction={onAction}
          onPress={onPress}
          onLongPress={onDelete}
          className="flex-row rounded-[20px] overflow-hidden bg-v-surface border border-v-border active:opacity-90"
        >
          <Image
            source={{ uri: imageUrl }}
            style={{ width: 112, height: 128, resizeMode: 'cover' }}
          />
          <View className="flex-1 px-4 py-3 justify-center">
            <Txt variant="cardTitle" style={{ fontSize: 16, lineHeight: 21 }} numberOfLines={2}>
              {voyage.title}
            </Txt>
            <Txt variant="bodySm" tone="muted" className="mt-1">
              {range}
            </Txt>
            <Txt variant="bodySm" tone="muted">
              {plural(days, 'jour', 'jours')} ·{' '}
              {voyage.voyageType === 'solo'
                ? 'solo'
                : plural(voyage.travelerCount, 'voyageur', 'voyageurs')}
            </Txt>
            <View className="flex-row items-center justify-between mt-2">
              {rated ? (
                <View className="flex-row items-center">
                  <Star size={14} color={c.warningText} weight="fill" />
                  <Txt variant="label" className="ml-1" style={{ color: c.warningText }}>
                    Noté {voyage.nps}/10
                  </Txt>
                </View>
              ) : onReview ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Laisser un avis sur ce voyage"
                  hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                  onPress={onReview}
                  className="active:opacity-70"
                >
                  <Txt variant="label" tone="accent">
                    Laisser un avis
                  </Txt>
                </Pressable>
              ) : (
                <View />
              )}
              <Txt variant="label" tone="accent">
                Revoir
              </Txt>
            </View>
          </View>
        </Pressable>
      </View>
    );
  }

  const daysUntilStart = Math.ceil((new Date(voyage.startDate).getTime() - Date.now()) / DAY_MS);
  const eyebrow =
    daysUntilStart > 0 ? `Départ dans ${plural(daysUntilStart, 'jour', 'jours')}` : null;

  return (
    <View className="mb-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${voyage.title}, ${range}${eyebrow ? `, ${eyebrow}` : ''}`}
        accessibilityActions={deleteAction}
        onAccessibilityAction={onAction}
        onPress={onPress}
        onLongPress={onDelete}
        className="rounded-[22px] overflow-hidden bg-v-surface active:opacity-90"
      >
        <View style={{ height: 150 }}>
          <Image
            source={{ uri: imageUrl }}
            style={{ width: '100%', height: 150, resizeMode: 'cover' }}
          />
          <LinearGradient
            colors={['rgba(14,15,18,0.1)', 'rgba(14,15,18,0.88)']}
            style={StyleSheet.absoluteFill}
          />
          <View className="absolute left-4 right-4 bottom-3">
            {eyebrow ? (
              <Txt variant="section" className="mb-1" style={{ color: accentText }}>
                {eyebrow}
              </Txt>
            ) : null}
            <Txt variant="cardTitle" numberOfLines={2} style={{ color: onPhoto.text }}>
              {voyage.title}
            </Txt>
            <Txt variant="bodySm" style={{ color: onPhoto.sub }}>
              {range} · {plural(voyage.travelerCount, 'voyageur', 'voyageurs')}
            </Txt>
          </View>
        </View>
      </Pressable>
    </View>
  );
}
