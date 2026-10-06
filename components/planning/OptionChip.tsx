import { Pressable } from 'react-native';
import { Txt } from '../ui';

interface Props {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

// Puce de réponse : sélectionnée = fond accent + texte #0E0F12, sinon bord outline (maquette brief).
// Visuel 34 px (padding 9/14, gap 8) ; zone tactile portée à 44 par hitSlop.
export function OptionChip({ label, selected = false, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={5}
      className={`justify-center rounded-full px-[14px] py-[9px] mr-2 mb-2 active:opacity-80 ${
        selected ? 'bg-v-accent border border-v-accent' : 'bg-transparent border border-v-outline'
      }`}
    >
      <Txt variant="chip" tone={selected ? 'onaccent' : 'text'}>
        {label}
      </Txt>
    </Pressable>
  );
}
