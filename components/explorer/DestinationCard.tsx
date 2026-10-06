import { Pressable, View } from 'react-native';

import { Txt } from '../ui';
import { PhotoBackdrop } from './PhotoBackdrop';
import { colors, fontFamily } from '../../constants/theme';
import type { ExplorerDestination } from '../../services/explorerService';

interface Props {
  item: ExplorerDestination;
  /** hero = pleine largeur (230), tile = demi-largeur (150). */
  variant?: 'hero' | 'tile';
  /** Pastille à droite du nom (ex. « 96 % adapté »), uniquement si la donnée existe. */
  badge?: string;
  onPress: () => void;
}

// Carte destination : photo des données + dégradé + nom/pays. Textes clairs fixes (posés sur voile sombre).
export function DestinationCard({ item, variant = 'tile', badge, onPress }: Props) {
  const hero = variant === 'hero';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}${item.country ? `, ${item.country}` : ''}${badge ? `, ${badge}` : ''}`}
      onPress={onPress}
      className="active:opacity-85"
      style={{ flex: hero ? undefined : 1 }}
    >
      <PhotoBackdrop
        uri={item.imageUrl}
        scrim={hero ? 'hero' : 'bottom'}
        style={{ height: hero ? 230 : 150, borderRadius: hero ? 26 : 22 }}
      >
        <View
          className="flex-1 flex-row justify-between items-end"
          style={
            hero
              ? { paddingHorizontal: 18, paddingBottom: 16 }
              : { paddingHorizontal: 12, paddingBottom: 10 }
          }
        >
          <View className="flex-1">
            <Txt
              style={
                hero
                  ? {
                      fontSize: 26,
                      lineHeight: 30,
                      fontFamily: fontFamily.extrabold,
                      letterSpacing: -0.52,
                      color: colors.dark.text,
                    }
                  : {
                      fontSize: 16,
                      lineHeight: 20,
                      fontFamily: fontFamily.extrabold,
                      color: colors.dark.text,
                    }
              }
              numberOfLines={2}
            >
              {item.name}
            </Txt>
            {item.country ? (
              <Txt
                style={{ fontSize: hero ? 13 : 12, lineHeight: 17, color: colors.dark.textStrong }}
                numberOfLines={1}
              >
                {item.country}
              </Txt>
            ) : null}
          </View>
          {badge ? (
            <View
              className="ml-3 rounded-full bg-v-accent"
              style={{ paddingHorizontal: 11, paddingVertical: 6 }}
            >
              <Txt
                style={{ fontSize: 12, lineHeight: 16, fontFamily: fontFamily.extrabold }}
                tone="onaccent"
              >
                {badge}
              </Txt>
            </View>
          ) : null}
        </View>
      </PhotoBackdrop>
    </Pressable>
  );
}
