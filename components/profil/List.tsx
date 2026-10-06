import { ArrowRight, CaretRight } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { radius } from '../../constants/theme';
import { Txt, useTheme } from '../ui';

// Carte de liste : surface, bord 1, overflow hidden. r22 (profil) ou r20 (paramètres).
export function ListCard({
  children,
  round = radius.cardMd,
  className,
}: {
  children: ReactNode;
  round?: number;
  className?: string;
}) {
  return (
    <View
      className={`bg-v-surface border border-v-border overflow-hidden ${className ?? ''}`}
      style={{ borderRadius: round }}
    >
      {children}
    </View>
  );
}

// Titre de section : 13 / 700, interlettrage .12em, muted, padding 4.
export function SectionLabel({ children, first }: { children: string; first?: boolean }) {
  return (
    <Txt
      variant="section"
      tone="muted"
      accessibilityRole="header"
      className={`px-1 pb-1 ${first ? 'pt-1' : 'pt-3'}`}
    >
      {children}
    </Txt>
  );
}

interface RowProps {
  label: string;
  /** Valeur à droite (muted, ou accent si `accentValue`). */
  value?: string;
  accentValue?: boolean;
  /** « caret » (chevron) ou « arrow » (flèche, quand une valeur est affichée). */
  trailing?: 'caret' | 'arrow' | 'none';
  onPress?: () => void;
  /** Dernière ligne : pas de séparateur. */
  last?: boolean;
  /** Contenu libre à droite (ex. interrupteur). */
  right?: ReactNode;
  /** Padding vertical : 16 (profil) ou 15 (paramètres). */
  padV?: number;
  accessibilityLabel?: string;
}

// Ligne de liste : libellé 15 à gauche, valeur / chevron à droite, séparateur `border`. Cible >= 44.
export function Row({
  label,
  value,
  accentValue,
  trailing = 'caret',
  onPress,
  last,
  right,
  padV = 16,
  accessibilityLabel,
}: RowProps) {
  const { c, accentText } = useTheme();
  const Trail = trailing === 'arrow' ? ArrowRight : CaretRight;
  const body = (
    <View
      className={`flex-row items-center justify-between px-4 ${last ? '' : 'border-b border-v-border'}`}
      style={{ paddingVertical: padV, minHeight: 48, gap: 12 }}
    >
      <Txt variant="body" numberOfLines={1} className="flex-shrink">
        {label}
      </Txt>
      {right ?? (
        <View className="flex-row items-center" style={{ gap: 6 }}>
          {value ? (
            <Txt variant="body" tone={accentValue ? 'accent' : 'muted'} numberOfLines={1}>
              {value}
            </Txt>
          ) : null}
          {trailing !== 'none' ? (
            <Trail size={16} color={accentValue ? accentText : c.textMuted} weight="regular" />
          ) : null}
        </View>
      )}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (value ? `${label}, ${value}` : label)}
      onPress={onPress}
      className="active:opacity-70"
    >
      {body}
    </Pressable>
  );
}
