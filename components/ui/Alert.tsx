import { View } from 'react-native';
import { WarningCircle, CheckCircle } from 'phosphor-react-native';
import { Txt } from './Txt';
import { useTheme } from './useTheme';

interface Props {
  message: string;
  /** « error » (défaut) ou « success ». */
  kind?: 'error' | 'success';
  className?: string;
}

// Bandeau d'alerte annoncé par les lecteurs d'écran dès qu'il apparaît.
export function Alert({ message, kind = 'error', className }: Props) {
  const { c, accent } = useTheme();
  const error = kind === 'error';
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className={`flex-row items-center rounded-[16px] border px-4 py-3 ${
        error ? 'bg-v-danger-bg border-v-danger' : 'bg-v-accent-tint border-v-accent'
      } ${className ?? ''}`}
    >
      {error ? (
        <WarningCircle size={20} color={c.dangerText} weight="regular" />
      ) : (
        <CheckCircle size={20} color={accent} weight="regular" />
      )}
      <Txt variant="bodySm" tone={error ? 'danger' : 'text'} className="flex-1 ml-3">
        {message}
      </Txt>
    </View>
  );
}
