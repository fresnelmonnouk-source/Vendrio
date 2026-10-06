import { MagnifyingGlass, XCircle } from 'phosphor-react-native';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { fontFamily } from '../../constants/theme';
import { Txt, useTheme } from '../ui';

interface Props {
  value: string;
  onChangeText: (t: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  busy?: boolean;
  placeholder?: string;
  /** Pastille à droite (ex. mois de la période). */
  trailingBadge?: string;
}

// Barre de recherche h52 pilule (maquette Explorer), pastille de période facultative.
export function SearchBar({
  value,
  onChangeText,
  onSubmit,
  onClear,
  busy,
  placeholder,
  trailingBadge,
}: Props) {
  const { c, accent } = useTheme();
  return (
    <View className="h-[52px] rounded-full flex-row items-center px-[18px] bg-v-surface border border-v-border">
      <MagnifyingGlass size={16} color={c.textMuted} />
      <TextInput
        accessibilityLabel="Rechercher une destination"
        placeholder={placeholder ?? 'Où voulez-vous aller ?'}
        placeholderTextColor={c.textFaint}
        value={value}
        onChangeText={onChangeText}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        className="flex-1 h-full ml-3 text-v-text"
        style={{ fontFamily: fontFamily.medium, fontSize: 15 }}
      />
      {value.length > 0 || busy ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Effacer la recherche"
          hitSlop={12}
          onPress={onClear}
          className="w-[32px] h-[44px] items-center justify-center"
        >
          {busy ? (
            <ActivityIndicator size="small" color={accent} />
          ) : (
            <XCircle size={20} color={c.textMuted} weight="fill" />
          )}
        </Pressable>
      ) : null}
      {trailingBadge ? (
        <View
          className="ml-2 rounded-full bg-v-accent"
          style={{ paddingHorizontal: 10, paddingVertical: 4 }}
        >
          <Txt
            style={{ fontSize: 12, lineHeight: 16, fontFamily: fontFamily.extrabold }}
            tone="onaccent"
          >
            {trailingBadge}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}
