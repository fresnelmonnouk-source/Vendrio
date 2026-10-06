import { Pressable, View } from 'react-native';

import { useTheme } from '../ui';

interface Props {
  value: boolean;
  onValueChange: (next: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
}

// Interrupteur sur mesure 46x28 r14 (maquette) : piste accent / outline, pouce 22 à 3 px du bord.
// Zone tactile étendue à 44 de haut par hitSlop.
export function Toggle({ value, onValueChange, accessibilityLabel, disabled }: Props) {
  const { c, accent, onAccent } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      onPress={() => onValueChange(!value)}
      style={{
        width: 46,
        height: 28,
        borderRadius: 14,
        backgroundColor: value ? accent : c.outline,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 3,
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: value ? onAccent : c.text,
          ...(value ? { right: 3 } : { left: 3 }),
        }}
      />
    </Pressable>
  );
}
