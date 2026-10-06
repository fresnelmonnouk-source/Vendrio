import { Sparkle } from 'phosphor-react-native';
import { View } from 'react-native';

import { fontFamily } from '../../constants/theme';
import { Txt, useTheme } from '../ui';

interface Props {
  children: string;
  className?: string;
}

// Bloc conseil KIKO (maquette) : fond accent 8 %, bordure accent 30 %, rayon 16, étincelle + « KIKO ».
export function KikoTip({ children, className }: Props) {
  const { accent, accentText } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`KIKO : ${children}`}
      className={`rounded-[16px] border px-[14px] py-3 ${className ?? ''}`}
      style={{ backgroundColor: `${accent}14`, borderColor: `${accent}4D` }}
    >
      <Txt variant="bodySm" tone="strong" style={{ fontSize: 13, lineHeight: 19.5 }}>
        <Sparkle size={13} color={accentText} weight="fill" />
        <Txt
          variant="bodySm"
          tone="accent"
          style={{ fontSize: 13, lineHeight: 19.5, fontFamily: fontFamily.extrabold }}
        >
          {'  KIKO'}
        </Txt>
        {` · ${children}`}
      </Txt>
    </View>
  );
}
