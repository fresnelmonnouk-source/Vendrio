import { Pressable, View } from 'react-native';

import { fontFamily } from '../../constants/theme';
import { bubbleRadius } from '../copilot/tokens';
import { Txt, useTheme } from '../ui';

interface BubbleProps {
  /** « send » = message de l'utilisateur (fond crème), « recv » = réponse (surface bordée). */
  side: 'send' | 'recv';
  text: string;
  isError?: boolean;
}

// Bulle de l'assistance voyage (maquette) : texte 14 / interligne 1.45, padding 12/14,
// largeur max 270 (envoyé) / 300 (reçu), angle d'expéditeur à 6.
export function AssistBubble({ side, text, isError }: BubbleProps) {
  const { c } = useTheme();
  const send = side === 'send';
  return (
    <View className={`mb-[10px] ${send ? 'items-end' : 'items-start'}`}>
      <View
        style={[send ? bubbleRadius.send : bubbleRadius.recv, { maxWidth: send ? 270 : 300 }]}
        className={`px-[14px] py-3 ${
          send
            ? 'bg-v-inverse'
            : isError
              ? 'bg-v-danger-bg border border-v-danger'
              : 'bg-v-surface border border-v-border'
        }`}
      >
        <Txt
          variant="bodySm"
          tone={isError ? 'danger' : 'text'}
          style={[{ lineHeight: 20.3 }, send ? { color: c.inverseText } : undefined]}
        >
          {text}
        </Txt>
      </View>
    </View>
  );
}

export interface AssistOptionData {
  title: string;
  subtitle?: string;
  recommended?: boolean;
}

// Carte d'option proposée par l'assistance (ex. deux trains de remplacement) : bord accent + « Conseillé ».
export function AssistOption({
  option,
  onPress,
}: {
  option: AssistOptionData;
  onPress?: () => void;
}) {
  const body = (
    <View
      className={`flex-row items-center justify-between rounded-[18px] bg-v-surface p-[14px] border ${
        option.recommended ? 'border-v-accent' : 'border-v-border'
      }`}
    >
      <View className="flex-1">
        <Txt variant="rowTitle">{option.title}</Txt>
        {option.subtitle ? (
          <Txt variant="meta" tone="muted">
            {option.subtitle}
          </Txt>
        ) : null}
      </View>
      {option.recommended ? (
        <Txt variant="meta" tone="accent" style={{ fontFamily: fontFamily.extrabold }}>
          Conseillé
        </Txt>
      ) : null}
    </View>
  );
  return (
    <View className="mb-[10px]">
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${option.title}${option.subtitle ? `, ${option.subtitle}` : ''}${option.recommended ? ', conseillé' : ''}`}
          onPress={onPress}
          className="active:opacity-80"
        >
          {body}
        </Pressable>
      ) : (
        body
      )}
    </View>
  );
}
