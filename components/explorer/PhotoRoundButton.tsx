import { useRouter } from 'expo-router';
import { ArrowLeft } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { useTheme } from '../ui';
import { withAlpha } from './alpha';

interface Props {
  accessibilityLabel: string;
  onPress: () => void;
  children: ReactNode;
}

// Bouton rond 40 « sur photo » : fond translucide (couleur de page .6), sans bordure ; zone tactile ≥ 44 (hitSlop).
export function PhotoRoundButton({ accessibilityLabel, onPress, children }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={4}
      className="w-[40px] h-[40px] rounded-full items-center justify-center active:opacity-70"
      style={{ backgroundColor: withAlpha(c.bg, 0.6) }}
    >
      {children}
    </Pressable>
  );
}

export function PhotoBackButton() {
  const router = useRouter();
  const { c } = useTheme();
  if (!router.canGoBack()) return null;
  return (
    <PhotoRoundButton accessibilityLabel="Retour" onPress={() => router.back()}>
      <ArrowLeft size={18} color={c.text} weight="regular" />
    </PhotoRoundButton>
  );
}
