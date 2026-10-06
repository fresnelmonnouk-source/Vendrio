import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { fontFamily } from '../../constants/theme';
import { Txt, useTheme } from '../ui';

interface Props extends TextInputProps {
  label?: string;
  minHeight?: number;
  /** Variante compacte de la maquette « avis partenaire » : rayon 12, fond de page, bord outline, texte 13. */
  compact?: boolean;
}

// Champ multiligne : même langage que Input (rayon 16, bordure + fond teintés accent au focus).
export function TextArea({ label, minHeight, compact, onFocus, onBlur, ...rest }: Props) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  const height = minHeight ?? (compact ? 70 : 120);
  return (
    <View className={compact ? '' : 'mb-2'}>
      {label ? (
        <Txt variant="label" tone="muted" className="mb-2 ml-1">
          {label}
        </Txt>
      ) : null}
      <View
        className={
          compact
            ? `rounded-[12px] border px-3 py-[10px] bg-v-bg ${focused ? 'border-v-accent' : 'border-v-outline'}`
            : `rounded-[16px] border p-4 ${focused ? 'border-v-accent bg-v-accent-tint' : 'border-v-border bg-v-surface'}`
        }
      >
        <TextInput
          {...rest}
          multiline
          accessibilityLabel={rest.accessibilityLabel ?? label}
          placeholderTextColor={c.textFaint}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className="text-v-text"
          style={{
            fontFamily: fontFamily.medium,
            fontSize: compact ? 13 : 15,
            lineHeight: compact ? 19 : 22,
            minHeight: compact ? height - 20 : height,
            textAlignVertical: 'top',
          }}
        />
      </View>
    </View>
  );
}
