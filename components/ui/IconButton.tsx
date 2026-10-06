import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import { ArrowLeft } from 'phosphor-react-native';
import { useRouter } from 'expo-router';
import { useTheme } from './useTheme';

interface Props {
  children: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  className?: string;
}

// Bouton rond 40x40 sans bordure (retour, notifications…) ; zone tactile étendue à 44 par hitSlop.
export function IconButton({ children, onPress, accessibilityLabel, className }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={2}
      className={`w-[40px] h-[40px] rounded-full items-center justify-center bg-v-surface active:opacity-70 ${className ?? ''}`}
    >
      {children}
    </Pressable>
  );
}

export function BackButton({ onPress }: { onPress?: () => void }) {
  const router = useRouter();
  const { c } = useTheme();
  // Écran atteint par `replace` (pile à 1 entrée) : « retour » ne ferait rien, donc on le masque.
  if (!onPress && !router.canGoBack()) return null;
  return (
    <IconButton accessibilityLabel="Retour" onPress={onPress ?? (() => router.back())}>
      <ArrowLeft size={20} color={c.text} weight="regular" />
    </IconButton>
  );
}
