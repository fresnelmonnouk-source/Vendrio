import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Txt } from '../ui';

interface Props {
  icon: ReactNode;
  title: string;
  /** Sous-titre texte ou nœud (ex. paire de langues avec icône). */
  subtitle: ReactNode;
  /** Libellé d'accessibilité du sous-titre quand c'est un nœud. */
  subtitleLabel?: string;
  onPress: () => void;
  className?: string;
}

// Tuile d'action de l'accueil KIKO : carte r22 bordée, icône 20 en haut, titre 15/700 + sous-titre en bas.
export function ActionTile({ icon, title, subtitle, subtitleLabel, onPress, className }: Props) {
  const label = typeof subtitle === 'string' ? subtitle : (subtitleLabel ?? '');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ? `${title}, ${label}` : title}
      onPress={onPress}
      className={`flex-1 min-h-[116px] rounded-[22px] bg-v-surface border border-v-border p-4 justify-between active:opacity-70 ${className ?? ''}`}
    >
      <View className="h-[20px] items-start justify-center">{icon}</View>
      <View className="mt-[18px]">
        <Txt variant="rowTitle" numberOfLines={1}>
          {title}
        </Txt>
        {typeof subtitle === 'string' ? (
          <Txt variant="meta" tone="muted" className="mt-1" numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : (
          <View className="mt-1">{subtitle}</View>
        )}
      </View>
    </Pressable>
  );
}
