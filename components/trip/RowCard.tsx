import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Txt } from '../ui';

interface Props {
  title: string;
  subtitle?: string;
  /** Pastille / icône à gauche. */
  leading?: ReactNode;
  /** Contenu à droite (statut, prix, caret). */
  trailing?: ReactNode;
  onPress?: () => void;
  /** Bordure accent (ligne mise en avant : « à payer », partenaire actif). */
  highlight?: boolean;
  /** Ligne atténuée sans bordure (« hors plateforme »). */
  plain?: boolean;
  accessibilityLabel?: string;
  children?: ReactNode;
}

// Ligne carte de la maquette : rayon 18, padding 14, gap 12, surface + bordure.
export function RowCard({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  highlight,
  plain,
  accessibilityLabel,
  children,
}: Props) {
  const body = (
    <>
      <View className="flex-row items-center" style={{ gap: 12 }}>
        {leading}
        <View className="flex-1">
          <Txt variant="rowTitle">{title}</Txt>
          {subtitle ? (
            <Txt variant="meta" tone="muted">
              {subtitle}
            </Txt>
          ) : null}
        </View>
        {trailing}
      </View>
      {children}
    </>
  );
  const cls = `rounded-[18px] bg-v-surface p-[14px] ${
    plain ? 'opacity-80' : highlight ? 'border border-v-accent' : 'border border-v-border'
  }`;
  if (!onPress) return <View className={cls}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}. ${subtitle}` : title)}
      onPress={onPress}
      className={`${cls} min-h-[44px] active:opacity-80`}
    >
      {body}
    </Pressable>
  );
}
