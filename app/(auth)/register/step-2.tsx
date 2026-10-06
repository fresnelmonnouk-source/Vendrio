import React, { useState } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { useCopilotStore } from '../../../stores/copilotStore';
import { useRouter } from 'expo-router';
import { Sparkle } from 'phosphor-react-native';
import { Screen, Txt, Button, BackButton, StepBar, useTheme } from '../../../components/ui';
import { fontFamily } from '../../../constants/theme';

// Suggestions de noms (remplissent simplement le champ)
const SUGGESTIONS = ['KIKO', 'Atlas', 'Nomade', 'Luna'];

export default function RegisterStep2() {
  const router = useRouter();
  const { c, accentText } = useTheme();
  const setBotNameStore = useCopilotStore((state) => state.setBotName);
  const [customName, setCustomName] = useState('');
  const [focused, setFocused] = useState(false);

  return (
    <Screen keyboard>
      <View className="flex-row items-center px-5 pt-3">
        <BackButton />
        <StepBar step={2} total={4} />
      </View>

      <View className="flex-1 px-5 pt-8">
        <View className="items-center mb-8">
          <View className="w-[88px] h-[88px] rounded-[28px] items-center justify-center bg-v-accent-tint border border-v-accent mb-5">
            <Sparkle size={40} color={accentText} weight="fill" />
          </View>
          <Txt variant="h1" style={{ fontSize: 28, lineHeight: 31 }} className="text-center mb-2">
            Nommez votre assistant
          </Txt>
          <Txt variant="body" tone="muted" className="text-center">
            Il vous accompagnera tout au long de votre voyage.
          </Txt>
        </View>

        <View
          className={`h-[60px] rounded-[18px] px-4 border justify-center ${
            focused ? 'border-v-accent bg-v-accent-tint' : 'border-v-border bg-v-surface'
          }`}
        >
          <TextInput
            accessibilityLabel="Nom de votre assistant"
            className="h-full text-v-text text-center"
            style={{ fontFamily: fontFamily.extrabold, fontSize: 20 }}
            placeholder="KIKO"
            placeholderTextColor={c.textFaint}
            value={customName}
            onChangeText={setCustomName}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoFocus
          />
        </View>

        <View className="flex-row flex-wrap justify-center mt-4" style={{ gap: 8 }}>
          {SUGGESTIONS.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={`Choisir le nom ${name}`}
              className="min-h-[44px] px-4 rounded-full border border-v-outline items-center justify-center active:opacity-70"
              onPress={() => setCustomName(name)}
            >
              <Txt variant="chip" tone="strong">
                {name}
              </Txt>
            </Pressable>
          ))}
        </View>

        <Txt variant="meta" tone="muted" className="mt-5 text-center">
          Vous pourrez changer ce nom à tout moment dans les réglages.
        </Txt>
      </View>

      <View className="px-5 pb-4 pt-2">
        <Button
          label="Continuer"
          disabled={!customName.trim()}
          onPress={() => {
            setBotNameStore(customName.trim());
            router.push('/register/step-2b');
          }}
        />
      </View>
    </Screen>
  );
}
