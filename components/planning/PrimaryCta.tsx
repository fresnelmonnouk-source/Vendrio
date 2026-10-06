import { ActivityIndicator, Pressable } from 'react-native';
import { Sparkle } from 'phosphor-react-native';
import { Txt, useTheme } from '../ui';

interface Props {
  label: string;
  onPress: () => void;
  /** Étoile pleine à gauche du libellé (« ✦ Générer mon carnet »). */
  sparkle?: boolean;
  disabled?: boolean;
  loading?: boolean;
  /** Hauteur : 58 (brief, validation) ou 56 (barre d'actions du programme). */
  height?: 56 | 58;
  className?: string;
}

// CTA plein pill de la maquette (h58 / r29, texte 16/800, étoile pleine 6 px à gauche).
export function PrimaryCta({ label, onPress, sparkle, disabled, loading, height = 58, className }: Props) {
  const { onAccent } = useTheme();
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      style={{ height, borderRadius: height / 2 }}
      className={`flex-row items-center justify-center bg-v-accent ${off ? 'opacity-50' : 'active:opacity-80'} ${className ?? ''}`}
    >
      {loading ? (
        <ActivityIndicator color={onAccent} className="mr-2" />
      ) : sparkle ? (
        <Sparkle size={16} color={onAccent} weight="fill" style={{ marginRight: 6 }} />
      ) : null}
      <Txt variant="button" tone="onaccent">
        {label}
      </Txt>
    </Pressable>
  );
}
