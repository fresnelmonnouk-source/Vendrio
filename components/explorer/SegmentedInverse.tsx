import { Pressable, View } from 'react-native';

import { fontFamily } from '../../constants/theme';
import { Txt, useTheme } from '../ui';

interface Item<K extends string> {
  key: K;
  label: string;
}

interface Props<K extends string> {
  items: Item<K>[];
  value: K;
  onChange: (key: K) => void;
}

// Contrôle segmenté pilule (maquette Établissements) : fond surface, segment actif = fond inversé (crème).
export function SegmentedInverse<K extends string>({ items, value, onChange }: Props<K>) {
  const { c } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row rounded-full bg-v-surface"
      style={{ padding: 4, gap: 6 }}
    >
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable
            key={it.key}
            hitSlop={4}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={it.label}
            onPress={() => onChange(it.key)}
            className={`flex-1 rounded-full items-center justify-center ${on ? 'bg-v-inverse' : 'active:opacity-70'}`}
            style={{ paddingVertical: 9, minHeight: 36 }}
          >
            <Txt
              numberOfLines={1}
              style={{
                fontSize: 13,
                lineHeight: 18,
                fontFamily: fontFamily.bold,
                color: on ? c.inverseText : c.textMuted,
              }}
            >
              {it.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
