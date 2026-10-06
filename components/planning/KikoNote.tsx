import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Sparkle } from 'phosphor-react-native';
import { Txt, useTheme } from '../ui';

interface Props {
  /** Étiquette en capitales (ex. « KIKO », « Pré-rempli par KIKO »). */
  label?: string;
  children: ReactNode;
  className?: string;
  /** `plain` : sans bord, r14, p 12/14 (bloc « Pré-rempli par KIKO »). */
  plain?: boolean;
}

// Encart KIKO : fond accent 8 %, bord accent 30 %, étoile pleine (maquette).
export function KikoNote({ label = 'KIKO', children, className, plain = false }: Props) {
  const { accent, accentText } = useTheme();
  return (
    <View
      className={`${plain ? 'rounded-[14px] px-[14px] py-3' : 'rounded-[20px] border px-4 py-[14px]'} ${className ?? ''}`}
      style={
        plain
          ? { backgroundColor: `${accent}14` }
          : { borderColor: `${accent}4D`, backgroundColor: `${accent}14` }
      }
    >
      <View className={`flex-row items-center ${plain ? 'mb-[6px]' : 'mb-2'}`}>
        <Sparkle size={12} color={accent} weight="fill" />
        <Txt variant="badge" tone="accent" className="ml-[6px] uppercase" style={{ fontSize: 12, letterSpacing: plain ? 0 : 0.96, color: accentText }}>
          {label}
        </Txt>
      </View>
      {typeof children === 'string' ? (
        <Txt variant="bodySm" tone="strong" style={{ fontSize: 13, lineHeight: 19.5 }}>
          {children}
        </Txt>
      ) : (
        children
      )}
    </View>
  );
}
