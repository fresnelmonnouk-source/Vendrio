import { Pressable } from 'react-native';

import { Txt, useTheme } from '../ui';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  className?: string;
}

// Chip de filtre h34 : actif = fond inversé (crème), inactif = contour. Zone tactile étendue à 44 par hitSlop.
export function FilterChip({ label, selected, onPress, className }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={5}
      style={{ paddingHorizontal: 14 }}
      className={`h-[34px] rounded-full items-center justify-center border active:opacity-80 ${
        selected ? 'bg-v-inverse border-v-inverse' : 'bg-transparent border-v-outline'
      } ${className ?? ''}`}
    >
      <Txt variant="chip" style={{ color: selected ? c.inverseText : c.text }}>
        {label}
      </Txt>
    </Pressable>
  );
}
