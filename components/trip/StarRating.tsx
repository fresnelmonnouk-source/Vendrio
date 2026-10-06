import { Star } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Txt, useTheme } from '../ui';

interface Props {
  label: string;
  subtitle?: string;
  value: number;
  onChange: (v: number) => void;
  /** Ligne active (bordure accent) : affiche `children` en dessous (champ d'avis). */
  active?: boolean;
  onPressRow?: () => void;
  children?: ReactNode;
}

// Note 1–5 (maquette) : nom + sous-titre à gauche, étoiles accent à droite, rayon 18 / padding 14.
// Chaque étoile garde une cible 28×44 et est annoncée « n étoiles sur 5 ».
export function StarRating({
  label,
  subtitle,
  value,
  onChange,
  active,
  onPressRow,
  children,
}: Props) {
  const { accent, c } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={`${label}, note ${value} sur 5`}
      className={`rounded-[18px] bg-v-surface p-[14px] border ${active ? 'border-v-accent' : 'border-v-border'}`}
      style={{ gap: children ? 10 : 0 }}
    >
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Écrire un avis sur ${label}`}
          disabled={!onPressRow}
          onPress={onPressRow}
          className="flex-1 min-h-[44px] justify-center pr-2"
        >
          <Txt variant="rowTitle" numberOfLines={1}>
            {label}
          </Txt>
          {subtitle ? (
            <Txt variant="meta" tone="muted" numberOfLines={1}>
              {subtitle}
            </Txt>
          ) : null}
        </Pressable>
        <View className="flex-row">
          {[1, 2, 3, 4, 5].map((star) => {
            const on = star <= value;
            return (
              <Pressable
                key={star}
                accessibilityRole="radio"
                accessibilityLabel={`${star} étoile${star > 1 ? 's' : ''} sur 5`}
                accessibilityState={{ selected: star === value }}
                onPress={() => onChange(star)}
                className="w-[28px] h-[44px] items-center justify-center active:opacity-70"
              >
                <Star size={18} color={on ? accent : c.outline} weight="fill" />
              </Pressable>
            );
          })}
        </View>
      </View>
      {children}
    </View>
  );
}
