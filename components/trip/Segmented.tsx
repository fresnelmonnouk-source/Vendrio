import { Pressable, View } from 'react-native';

import { Txt, useTheme } from '../ui';

interface Item<K extends string> {
  key: K;
  label: string;
  /** Pastille de compteur facultative (ex. messages non lus). */
  badge?: number;
}

interface Props<K extends string> {
  items: Item<K>[];
  value: K;
  onChange: (key: K) => void;
  className?: string;
  /** « inverse » = segment actif crème (maquette « Aller-retour / Aller simple »). */
  tone?: 'accent' | 'inverse';
}

// Contrôle segmenté pill (maquette « À venir / Passés ») : segment actif plein accent.
export function Segmented<K extends string>({
  items,
  value,
  onChange,
  className,
  tone = 'accent',
}: Props<K>) {
  const { c, onAccent } = useTheme();
  const inverse = tone === 'inverse';
  return (
    <View
      accessibilityRole="tablist"
      className={`flex-row p-1 rounded-full bg-v-surface ${className ?? ''}`}
    >
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable
            key={it.key}
            hitSlop={4}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={it.badge ? `${it.label}, ${it.badge} non lus` : it.label}
            onPress={() => onChange(it.key)}
            className={`flex-1 h-[36px] rounded-full flex-row items-center justify-center ${
              on ? (inverse ? 'bg-v-inverse' : 'bg-v-accent') : 'active:opacity-70'
            }`}
          >
            <Txt
              variant="chip"
              tone={on ? (inverse ? 'text' : 'onaccent') : 'muted'}
              style={on && inverse ? { color: c.inverseText } : undefined}
              numberOfLines={1}
            >
              {it.label}
            </Txt>
            {it.badge ? (
              <View
                className={`ml-2 min-w-[20px] h-[20px] px-1 rounded-full items-center justify-center ${
                  on ? '' : 'bg-v-accent'
                }`}
                style={on ? { backgroundColor: onAccent } : undefined}
              >
                <Txt variant="badge" tone="onaccent" style={on ? { color: c.text } : undefined}>
                  {it.badge}
                </Txt>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
