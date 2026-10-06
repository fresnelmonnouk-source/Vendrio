import { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { Txt } from './Txt';
import { useTheme } from './useTheme';
import { fontFamily } from '../../constants/theme';

interface Props extends TextInputProps {
  label?: string;
  /** Message d'erreur affiché sous le champ. */
  error?: string;
  /** Champ mot de passe avec bouton « Afficher / Masquer ». */
  password?: boolean;
}

// Champ h54 / rayon 16 ; bordure et fond teintés accent au focus (maquette).
export function Input({ label, error, password, onFocus, onBlur, ...rest }: Props) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <View className="mb-4">
      {label ? (
        <Txt variant="label" tone="muted" className="mb-2 ml-1">
          {label}
        </Txt>
      ) : null}
      <View
        className={`h-[54px] rounded-[16px] flex-row items-center px-4 border ${
          error ? 'border-v-danger bg-v-surface' : focused ? 'border-v-accent bg-v-accent-tint' : 'border-v-border bg-v-surface'
        }`}
      >
        <TextInput
          {...rest}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          secureTextEntry={password ? hidden : rest.secureTextEntry}
          placeholderTextColor={c.textFaint}
          cursorColor={undefined}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className="flex-1 h-full text-v-text"
          style={{ fontFamily: fontFamily.medium, fontSize: 15 }}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Afficher le mot de passe' : 'Masquer le mot de passe'}
            hitSlop={10}
            onPress={() => setHidden((h) => !h)}
          >
            <Txt variant="bodySm" tone="faint">
              {hidden ? 'Afficher' : 'Masquer'}
            </Txt>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Txt variant="meta" tone="danger" className="mt-1 ml-1">
          {error}
        </Txt>
      ) : null}
    </View>
  );
}
