import { useRouter, type Href } from 'expo-router';
import {
  ArrowsLeftRight,
  FirstAidKit,
  Microphone,
  PencilSimple,
  Scan,
  Sparkle,
} from 'phosphor-react-native';
import React, { useEffect, useMemo } from 'react';
import { View, ScrollView, Pressable } from 'react-native';

import { ActionTile } from '../../components/copilot/ActionTile';
import { getLangName } from '../../components/copilot/langs';
import { kikoSize } from '../../components/copilot/tokens';
import { Screen, Txt, useTheme } from '../../components/ui';
import { accents } from '../../constants/theme';
import { useCopilotStore } from '../../stores/copilotStore';
import { useVoyageStore } from '../../stores/voyageStore';

// Accueil KIKO : tuiles d'action, suggestions, champ « Demandez à KIKO… » + micro.
// La traduction vocale (plein cadre, sans barre d'onglets) vit dans la route `copilot-voice`.
export default function CopilotScreen() {
  const { sourceLanguage, targetLanguage, setCopilotMode, botName } = useCopilotStore();
  const { voyages, fetchVoyages } = useVoyageStore();
  const router = useRouter();
  const { c, accent, onAccent } = useTheme();

  useEffect(() => {
    if (voyages.length === 0) fetchVoyages();
  }, []);

  // Carnet actif = voyage en cours, sinon en préparation (source réelle, jamais d'exemple codé en dur).
  const carnet = useMemo(
    () =>
      voyages.find((v) => v.status === 'active') ??
      voyages.find((v) => v.status === 'preparing') ??
      null,
    [voyages],
  );

  const suggestions = carnet?.destination
    ? [
        `Trouve un hébergement à ${carnet.destination}`,
        `Que faire à ${carnet.destination} s'il pleut ?`,
        `Quels sont les numéros d'urgence à ${carnet.destination} ?`,
      ]
    : [
        "Que faire s'il pleut ?",
        'Comment me déplacer sur place ?',
        "Quels sont les numéros d'urgence ?",
      ];

  const openVoice = () => {
    setCopilotMode('voice');
    router.push('/copilot-voice' as Href);
  };

  const openAssistant = (q?: string) => {
    const base = '/bot-voyage/assistance';
    router.push((q ? `${base}?q=${encodeURIComponent(q)}` : base) as Href);
  };

  const src = getLangName(sourceLanguage).toLowerCase();
  const tgt = getLangName(targetLanguage).toLowerCase();

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="items-center" style={{ gap: 12, paddingBottom: 24 }}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="w-[84px] h-[84px] rounded-[28px] bg-v-accent-tint border items-center justify-center"
            style={{ borderColor: accents.voyageur.tintBorder }}
          >
            <Sparkle size={38} color={accent} weight="fill" />
          </View>
          <Txt variant="h2Heavy" accessibilityRole="header" className="text-center">
            Que puis-je faire pour vous ?
          </Txt>
          <Txt variant="bodySm" tone="muted" className="text-center">
            {carnet
              ? `Je connais votre carnet ${carnet.title}.`
              : `Je suis ${botName}, votre assistant de voyage.`}
          </Txt>
        </View>

        <View className="flex-row mb-[10px]" style={{ gap: 10 }}>
          <ActionTile
            icon={<Microphone size={20} color={accent} weight="regular" />}
            title="Traduction vocale"
            subtitleLabel={`${src} vers ${tgt}`}
            subtitle={
              <View className="flex-row items-center" style={{ gap: 4 }}>
                <Txt variant="meta" tone="muted">
                  {getLangName(sourceLanguage)}
                </Txt>
                <ArrowsLeftRight size={12} color={c.textMuted} weight="regular" />
                <Txt variant="meta" tone="muted" numberOfLines={1} className="flex-1">
                  {tgt}
                </Txt>
              </View>
            }
            onPress={openVoice}
          />
          <ActionTile
            icon={<Scan size={20} color={accent} weight="regular" />}
            title="Traduction visuelle"
            subtitle="Menus, panneaux"
            onPress={() => router.push('/copilot-camera' as Href)}
          />
        </View>
        <View className="flex-row" style={{ gap: 10 }}>
          <ActionTile
            icon={<PencilSimple size={20} color={accent} weight="regular" />}
            title="Nouveau carnet"
            subtitle="Lieu, période, saison"
            onPress={() => router.push('/creer' as Href)}
          />
          <ActionTile
            icon={<FirstAidKit size={20} color={accent} weight="regular" />}
            title="Assistance"
            subtitle="Imprévu, urgence"
            onPress={() => openAssistant()}
          />
        </View>

        <Txt
          variant="section"
          tone="muted"
          className="mt-5 mb-[10px] ml-1.5"
          accessibilityRole="header"
        >
          Suggestions
        </Txt>
        {suggestions.map((s) => (
          <Pressable
            key={s}
            accessibilityRole="button"
            accessibilityLabel={`Demander à ${botName} : ${s}`}
            onPress={() => openAssistant(s)}
            className="min-h-[44px] rounded-[16px] border border-v-outline px-[14px] py-3 mb-2 justify-center active:opacity-70"
          >
            <Txt variant="bodySm">{s}</Txt>
          </Pressable>
        ))}
      </ScrollView>

      <View className="flex-row items-center px-4 pt-2 pb-[10px]" style={{ gap: 10 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Poser une question à ${botName}`}
          onPress={() => openAssistant()}
          style={{ height: kikoSize.kikoField }}
          className="flex-1 rounded-full bg-v-surface border border-v-border flex-row items-center pl-[18px] pr-2 active:opacity-80"
        >
          <Txt variant="bodySm" tone="faint" className="flex-1" numberOfLines={1}>
            {`Demandez à ${botName}…`}
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ouvrir la traduction vocale"
          onPress={openVoice}
          hitSlop={4}
          style={{
            width: kikoSize.sendButton,
            height: kikoSize.sendButton,
            borderRadius: kikoSize.sendButton / 2,
          }}
          className="bg-v-accent items-center justify-center active:opacity-80"
        >
          <Microphone size={18} color={onAccent} weight="regular" />
        </Pressable>
      </View>
    </Screen>
  );
}
