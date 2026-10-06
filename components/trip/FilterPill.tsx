import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { Txt, useTheme } from '../ui';

interface Props {
  label?: string;
  selected?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  children?: ReactNode;
}

// Puce de filtre/tri de la maquette : active = fond crème inversé, inactive = contour.
// Hauteur visuelle 36, zone tactile portée à 44 par hitSlop.
export function FilterPill({
  label,
  selected = false,
  onPress,
  accessibilityLabel,
  children,
}: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      hitSlop={4}
      onPress={onPress}
      className={`h-[36px] px-[14px] rounded-full items-center justify-center flex-row active:opacity-80 ${
        selected ? 'bg-v-inverse' : 'border border-v-outline'
      }`}
    >
      {label ? (
        <Txt variant="chip" style={selected ? { color: c.inverseText } : undefined}>
          {label}
        </Txt>
      ) : (
        children
      )}
    </Pressable>
  );
}
