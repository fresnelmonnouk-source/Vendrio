import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';
import { Txt } from './Txt';
import { useTheme } from './useTheme';

type Variant = 'primary' | 'outline' | 'ghost';

interface Props extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: Variant;
  loading?: boolean;
  /** Hauteur réduite (44) pour les boutons secondaires côte à côte. */
  small?: boolean;
  className?: string;
}

const container: Record<Variant, string> = {
  primary: 'bg-v-accent',
  outline: 'bg-transparent border border-v-outline',
  ghost: 'bg-transparent',
};

// Bouton pill : h56 / rayon 28 (maquette). Le texte sur fond accent reste #0E0F12 dans les 2 thèmes.
export function Button({ label, variant = 'primary', loading, small, disabled, className, ...rest }: Props) {
  const { onAccent, c } = useTheme();
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      className={`${small ? 'h-[44px]' : 'h-[56px]'} rounded-full items-center justify-center flex-row ${container[variant]} ${off ? 'opacity-50' : 'active:opacity-80'} ${className ?? ''}`}
      {...rest}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' ? onAccent : c.text} className="mr-2" /> : null}
      <Txt
        variant={small ? 'buttonSm' : 'button'}
        tone={variant === 'primary' ? 'onaccent' : variant === 'ghost' ? 'accent' : 'text'}
      >
        {label}
      </Txt>
    </Pressable>
  );
}
