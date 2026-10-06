import { View } from 'react-native';
import { ChatCircle } from 'phosphor-react-native';
import { Screen, Txt, useTheme } from '../../components/ui';

// Messagerie voyageur ↔ Pros/Agences : l'espace Pro/Agence n'existe pas encore → état vide.
export default function Messages() {
  const { c } = useTheme();
  return (
    <Screen>
      <View className="px-4 pt-3">
        <Txt variant="h1">Messages</Txt>
      </View>
      <View className="flex-1 items-center justify-center px-8">
        <View className="w-[84px] h-[84px] rounded-full items-center justify-center bg-v-surface">
          <ChatCircle size={38} color={c.textFaint} weight="regular" />
        </View>
        <Txt variant="h2Heavy" className="mt-5 text-center">
          Aucune conversation
        </Txt>
        <Txt variant="bodySm" tone="muted" className="mt-3 text-center">
          Vos échanges avec les agences et les pros partenaires apparaîtront ici.
        </Txt>
      </View>
    </Screen>
  );
}
