import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';

import { Txt, useTheme } from '../ui';

interface Props {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  /** « outline » = bouton secondaire contour (maquette « Wallet », « Mes documents »). */
  variant?: 'primary' | 'outline';
  /** Hauteur 56 / rayon 28 (boutons doubles) au lieu de 58 / 29. */
  compact?: boolean;
  className?: string;
}

// CTA bas d'écran de la maquette : h58, rayon 29, accent plein, icône optionnelle devant le libellé.
export function PrimaryCta({
  label,
  onPress,
  icon,
  loading,
  disabled,
  variant = 'primary',
  compact,
  className,
}: Props) {
  const { onAccent } = useTheme();
  const off = disabled || loading;
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      className={`${compact ? 'h-[56px] rounded-[28px]' : 'h-[58px] rounded-[29px]'} flex-row items-center justify-center ${
        primary ? 'bg-v-accent' : 'border border-v-outline'
      } ${off ? 'opacity-50' : 'active:opacity-80'} ${className ?? ''}`}
      style={{ gap: 8 }}
    >
      {loading ? <ActivityIndicator color={primary ? onAccent : undefined} /> : icon}
      <Txt variant="button" tone={primary ? 'onaccent' : 'text'}>
        {label}
      </Txt>
    </Pressable>
  );
}
