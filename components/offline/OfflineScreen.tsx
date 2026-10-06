import { WifiSlash } from 'phosphor-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { fontFamily } from '../../constants/theme';
import { Screen, Txt, useTheme } from '../ui';

interface Props {
  /** Heure de dernière synchro (HH:MM) ; masquée si inconnue. */
  lastSync?: string | null;
  checking?: boolean;
  onOpenDocuments: () => void;
  onRetry: () => void;
}

// État « Pas de connexion » (maquette Erreur et mode hors ligne) : bandeau, message, 2 actions.
export function OfflineScreen({ lastSync, checking, onOpenDocuments, onRetry }: Props) {
  const { c } = useTheme();
  return (
    <Screen>
      <View className="flex-1 px-5 pb-10">
        <View
          accessibilityRole="alert"
          className="mt-2 flex-row items-center rounded-[14px]"
          style={{
            backgroundColor: c.warningBg,
            paddingHorizontal: 14,
            paddingVertical: 10,
            gap: 8,
          }}
        >
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.warningText }} />
          <Txt
            style={{
              color: c.warningText,
              fontSize: 13,
              lineHeight: 18,
              fontFamily: fontFamily.bold,
            }}
          >
            {lastSync ? `Hors ligne · dernière synchro ${lastSync}` : 'Hors ligne'}
          </Txt>
        </View>

        <View className="flex-1 items-center justify-center" style={{ gap: 14 }}>
          <View
            className="items-center justify-center"
            style={{
              width: 110,
              height: 110,
              borderRadius: 55,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: c.outline,
            }}
          >
            <WifiSlash size={40} color={c.textFaint} weight="regular" />
          </View>
          <Txt variant="h2Heavy" className="text-center" accessibilityRole="header">
            Pas de connexion
          </Txt>
          <Txt
            variant="body"
            tone="muted"
            className="text-center"
            style={{ maxWidth: 290, lineHeight: 22 }}
          >
            Votre carnet, vos bons de réservation et la traduction vocale restent disponibles.
          </Txt>
        </View>

        <View style={{ gap: 10 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ouvrir mes documents"
            onPress={onOpenDocuments}
            className="h-[56px] rounded-full bg-v-accent items-center justify-center active:opacity-80"
          >
            <Txt variant="button" tone="onaccent">
              Ouvrir mes documents
            </Txt>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Réessayer"
            accessibilityState={{ busy: !!checking, disabled: !!checking }}
            disabled={checking}
            onPress={onRetry}
            className="h-[56px] rounded-full items-center justify-center border active:opacity-80"
            style={{ borderColor: c.outline }}
          >
            {checking ? (
              <ActivityIndicator color={c.text} />
            ) : (
              <Txt style={{ fontSize: 16, lineHeight: 20, fontFamily: fontFamily.bold }}>
                Réessayer
              </Txt>
            )}
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
