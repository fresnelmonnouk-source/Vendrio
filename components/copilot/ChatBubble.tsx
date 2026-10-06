import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Txt } from '../ui';
import { bubbleMaxWidth, bubbleRadius, bubbleTone } from './tokens';
import { useTheme } from '../ui/useTheme';

interface Props {
  /** « send » = message de l'utilisateur (fond crème), « recv » = réponse (surface bordée). */
  side: 'send' | 'recv';
  text: string;
  /** Texte secondaire sous un filet (traduction, détail). */
  secondary?: string;
  /** Texte secondaire en turquoise (réponse traduite). */
  secondaryAccent?: boolean;
  /** Contenu additionnel sous le texte (ex. bouton d'écoute). */
  footer?: ReactNode;
  isError?: boolean;
}

// Bulle de message KIKO : radius 20 avec angle d'expéditeur à 6, largeur max 290, texte 15, padding 14/16.
export function ChatBubble({ side, text, secondary, secondaryAccent, footer, isError }: Props) {
  const { c, theme } = useTheme();
  const send = side === 'send';
  const tone = bubbleTone[theme];
  return (
    <View className={`${send ? 'items-end' : 'items-start'}`}>
      <View
        style={[send ? bubbleRadius.send : bubbleRadius.recv, { maxWidth: bubbleMaxWidth }]}
        className={`px-4 py-[14px] ${
          send
            ? 'bg-v-inverse'
            : isError
              ? 'bg-v-danger-bg border border-v-danger'
              : 'bg-v-surface border border-v-border'
        }`}
      >
        <Txt
          variant="body"
          tone={isError ? 'danger' : 'text'}
          style={[{ lineHeight: 22 }, send ? { color: c.inverseText } : null]}
        >
          {text}
        </Txt>
        {secondary ? (
          <View
            className="mt-2 pt-2 border-t"
            style={{ borderTopColor: send ? tone.divider : c.border }}
          >
            <Txt
              variant="bodySm"
              tone={secondaryAccent ? 'accent' : 'muted'}
              style={send ? { color: tone.secondary } : undefined}
            >
              {secondary}
            </Txt>
          </View>
        ) : null}
        {footer}
      </View>
    </View>
  );
}
