import { ActivityIndicator, View } from 'react-native';
import { Txt, useTheme } from '../ui';

interface Props {
  text: string;
  /** Bulle de KIKO (réception) ou de l'utilisateur (envoi). */
  isBot: boolean;
  /** Affiche un indicateur de chargement (génération en cours). */
  busy?: boolean;
}

// Bulle du brief conversationnel : réception = surface + bord, envoi = ivoire inversé (maquette brief).
// Largeurs max 290 (KIKO) / 270 (utilisateur), padding 12/14, interligne 1,45.
export function ChatBubble({ text, isBot, busy }: Props) {
  const { c } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${isBot ? 'KIKO' : 'Vous'} : ${text}`}
      className={`mb-[10px] flex-row items-center px-[14px] py-3 ${
        isBot
          ? 'max-w-[290px] self-start bg-v-surface border border-v-border'
          : 'max-w-[270px] self-end bg-v-inverse'
      }`}
      style={{
        borderRadius: 20,
        borderBottomLeftRadius: isBot ? 6 : 20,
        borderBottomRightRadius: isBot ? 20 : 6,
      }}
    >
      {busy ? <ActivityIndicator color={c.text} className="mr-3" /> : null}
      <Txt
        variant="bodySm"
        className="flex-shrink"
        style={isBot ? { lineHeight: 20.3 } : { lineHeight: 20.3, color: c.inverseText }}
      >
        {text}
      </Txt>
    </View>
  );
}
