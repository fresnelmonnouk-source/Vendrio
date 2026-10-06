import type { ReactNode } from 'react';
import { View } from 'react-native';

import { BackButton, Txt } from '../ui';

interface Props {
  title: string;
  subtitle?: string;
  /** Sous-titre en accent (ex. « 6 documents »). */
  subtitleAccent?: boolean;
  trailing?: ReactNode;
  onBack?: () => void;
}

// En-tête de sous-écran (maquette) : retour 40, titre 20/800, sous-titre 13, action à droite.
export function ScreenHeader({ title, subtitle, subtitleAccent, trailing, onBack }: Props) {
  return (
    <View className="flex-row items-center px-[18px] pt-2" style={{ gap: 12 }}>
      <BackButton onPress={onBack} />
      <View className="flex-1">
        <Txt variant="pageTitle" accessibilityRole="header" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt
            variant="bodySm"
            tone={subtitleAccent ? 'accent' : 'muted'}
            style={{ fontSize: 13, lineHeight: 18 }}
            numberOfLines={1}
          >
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {trailing}
    </View>
  );
}
