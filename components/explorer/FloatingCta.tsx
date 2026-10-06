import { Sparkle } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { colors } from '../../constants/theme';
import { Txt, useTheme } from '../ui';

interface Props {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
}

// CTA flottant pilule h58 (accent), icône sparkle fill, ombre portée, sans barre de fond.
export function FloatingCta({ label, onPress, icon }: Props) {
  const { onAccent } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="absolute flex-row items-center justify-center rounded-full bg-v-accent active:opacity-85"
      style={{
        left: 16,
        right: 16,
        bottom: 30,
        height: 58,
        shadowColor: colors.dark.bg,
        shadowOpacity: 0.5,
        shadowRadius: 30,
        shadowOffset: { width: 0, height: 10 },
        elevation: 12,
      }}
    >
      {icon ?? <Sparkle size={18} color={onAccent} weight="fill" style={{ marginRight: 6 }} />}
      <Txt variant="button" tone="onaccent">
        {label}
      </Txt>
    </Pressable>
  );
}
