import { Pressable } from 'react-native';

import { Txt } from '../ui';

interface Props {
  label: string;
  selected?: boolean;
  onPress: () => void;
  className?: string;
  accessibilityLabel?: string;
}

// Pastille de filtre / choix (h44, pill). Sélection = teinte accent + bordure accent (maquette).
export function Chip({ label, selected = false, onPress, className, accessibilityLabel }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`h-[44px] px-4 rounded-full border items-center justify-center active:opacity-80 ${
        selected ? 'bg-v-accent border-v-accent' : 'bg-transparent border-v-outline'
      } ${className ?? ''}`}
    >
      <Txt variant="chip" tone={selected ? 'onaccent' : 'text'} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}
