import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { fontFamily } from '../../constants/theme';
import { Txt } from '../ui';

interface Props {
  icon: ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
  className?: string;
}

// Tuile d'accès rapide (Vols, Scanner…) : surface bordée, rayon 20, padding 12, titre 13/700, sous-titre 11.
export function QuickTile({ icon, title, subtitle, onPress, className }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      onPress={onPress}
      className={`rounded-[20px] bg-v-surface border border-v-border active:opacity-80 ${className ?? ''}`}
      style={{ padding: 12, gap: 12, minHeight: 44 }}
    >
      {icon}
      <View>
        <Txt
          style={{ fontSize: 13, lineHeight: 17, fontFamily: fontFamily.bold }}
          numberOfLines={1}
        >
          {title}
        </Txt>
        <Txt style={{ fontSize: 11, lineHeight: 15 }} tone="muted" numberOfLines={1}>
          {subtitle}
        </Txt>
      </View>
    </Pressable>
  );
}
