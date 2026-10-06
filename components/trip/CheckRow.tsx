import { CheckFat } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Txt, useTheme } from '../ui';

interface Props {
  label: string;
  done: boolean;
  /** Absent = ligne en lecture seule (case non interactive). */
  onPress?: () => void;
  /** Contenu à droite (badge, chevron…). */
  trailing?: ReactNode;
  className?: string;
}

// Ligne de checklist (maquette) : padding 12/14, rayon 16, case 22 rayon 7, libellé 14 régulier ;
// cochée = accent plein + coche, libellé barré en gris moyen.
export function CheckRow({ label, done, onPress, trailing, className }: Props) {
  const { onAccent } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: done, disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      className={`min-h-[44px] flex-row items-center rounded-[16px] bg-v-surface px-[14px] py-3 ${
        onPress ? 'active:opacity-80' : ''
      } ${className ?? ''}`}
    >
      <View
        className={`w-[22px] h-[22px] rounded-[7px] items-center justify-center ${
          done ? 'bg-v-accent' : 'border-2 border-v-accent'
        }`}
      >
        {done ? <CheckFat size={12} color={onAccent} weight="fill" /> : null}
      </View>
      <Txt
        variant="bodySm"
        tone={done ? 'muted' : 'text'}
        className="flex-1 ml-3"
        style={done ? { textDecorationLine: 'line-through' } : undefined}
      >
        {label}
      </Txt>
      {trailing}
    </Pressable>
  );
}
