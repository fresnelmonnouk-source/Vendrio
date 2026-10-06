import { useRouter, type Href } from 'expo-router';
import { Check, Moon, Sun } from 'phosphor-react-native';
import React, { useState } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator } from 'react-native';

import { EditSheet } from '../../components/profil/EditSheet';
import { ListCard, Row, SectionLabel } from '../../components/profil/List';
import { Sheet } from '../../components/profil/Sheet';
import { Screen, Txt, BackButton, useTheme } from '../../components/ui';
import { authService } from '../../services/authService';
import { useCopilotStore } from '../../stores/copilotStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useThemeStore } from '../../stores/themeStore';

const LANGUAGES = [
  'Français',
  'English',
  'Español',
  'Deutsch',
  'Italiano',
  'Português',
  '日本語',
  '中文',
];
const CURRENCIES = [
  'EUR (€)',
  'USD ($)',
  'GBP (£)',
  'JPY (¥)',
  'CHF (Fr)',
  'CAD ($)',
  'AUD ($)',
  'MAD (د.م.)',
];

// Paramètres : ASSISTANT / PRÉFÉRENCES / COMPTE / APPARENCE / SÉCURITÉ puis déconnexion.
export default function ParametresScreen() {
  const router = useRouter();
  const { c, accent, onAccent, theme } = useTheme();
  const setTheme = useThemeStore((s) => s.setTheme);
  const { botName, setBotName } = useCopilotStore();
  const { language, currency, setLanguage, setCurrency, isSyncing } = useSettingsStore();

  const [botSheet, setBotSheet] = useState(false);
  const [langSheet, setLangSheet] = useState(false);
  const [currencySheet, setCurrencySheet] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleUpdateBotName = (newName: string) => {
    const sanitized = newName.trim();
    if (sanitized && sanitized.length <= 30) {
      setBotName(sanitized);
      setBotSheet(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authService.signOut();
      router.replace('/login' as Href);
    } finally {
      setSigningOut(false);
    }
  };

  const options = [
    { key: 'dark' as const, label: 'Sombre', Icon: Moon },
    { key: 'light' as const, label: 'Clair', Icon: Sun },
  ];

  const choiceList = (items: string[], current: string, onPick: (v: string) => void) =>
    items.map((it, idx) => {
      const selected = current === it;
      return (
        <Pressable
          key={it}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          onPress={() => onPick(it)}
          className={`min-h-[48px] flex-row justify-between items-center active:opacity-70 ${idx < items.length - 1 ? 'border-b border-v-border' : ''}`}
        >
          <Txt variant="bodyLg" tone={selected ? 'accent' : 'text'}>
            {it}
          </Txt>
          {selected ? <Check size={20} color={accent} weight="bold" /> : null}
        </Pressable>
      );
    });

  return (
    <Screen>
      <View className="flex-row items-center px-[18px] pt-2" style={{ gap: 12 }}>
        <BackButton />
        <Txt variant="pageTitle" accessibilityRole="header" className="flex-1">
          Paramètres
        </Txt>
        {isSyncing ? (
          <ActivityIndicator
            size="small"
            color={accent}
            accessibilityLabel="Synchronisation en cours"
          />
        ) : null}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 30, gap: 8 }}
      >
        <SectionLabel first>ASSISTANT</SectionLabel>
        <ListCard round={20}>
          <Row
            label="Nom"
            value={botName}
            trailing="none"
            padV={15}
            last
            onPress={() => setBotSheet(true)}
          />
        </ListCard>

        <SectionLabel>PRÉFÉRENCES</SectionLabel>
        <ListCard round={20}>
          <Row
            label="Langue"
            value={language}
            trailing="none"
            padV={15}
            onPress={() => setLangSheet(true)}
          />
          <Row
            label="Devise"
            value={currency}
            trailing="none"
            padV={15}
            last
            onPress={() => setCurrencySheet(true)}
          />
        </ListCard>

        <SectionLabel>COMPTE</SectionLabel>
        <ListCard round={20}>
          <Row
            label="Notifications"
            padV={15}
            last
            onPress={() => router.push('/notifications' as Href)}
          />
        </ListCard>

        <SectionLabel>APPARENCE</SectionLabel>
        <View
          accessibilityRole="radiogroup"
          className="flex-row bg-v-surface border border-v-border"
          style={{ borderRadius: 20, padding: 6, gap: 6 }}
        >
          {options.map(({ key, label, Icon }) => {
            const on = theme === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ selected: on, checked: on }}
                onPress={() => setTheme(key)}
                className={`flex-1 flex-row items-center justify-center active:opacity-80 ${on ? 'bg-v-accent' : ''}`}
                style={{ height: 44, borderRadius: 14, gap: 8 }}
              >
                <Icon
                  size={18}
                  color={on ? onAccent : c.textMuted}
                  weight={on ? 'fill' : 'regular'}
                />
                <Txt
                  variant="bodySm"
                  style={{ fontFamily: 'Manrope_700Bold', color: on ? onAccent : c.textMuted }}
                >
                  {label}
                </Txt>
              </Pressable>
            );
          })}
        </View>

        <SectionLabel>SÉCURITÉ</SectionLabel>
        <ListCard round={20}>
          <Row
            label="Changer le mot de passe"
            padV={15}
            last
            onPress={() => router.push('/(profil)/mot-de-passe' as Href)}
          />
        </ListCard>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Se déconnecter"
          accessibilityState={{ busy: signingOut, disabled: signingOut }}
          disabled={signingOut}
          onPress={handleSignOut}
          className="items-center justify-center border active:opacity-80"
          style={{
            marginTop: 12,
            height: 52,
            borderRadius: 26,
            borderColor: c.dangerBg,
            opacity: signingOut ? 0.5 : 1,
          }}
        >
          <Txt variant="rowTitle" tone="danger">
            Se déconnecter
          </Txt>
        </Pressable>
      </ScrollView>

      <EditSheet
        visible={botSheet}
        title="Nom de l'assistant"
        label="Comment souhaitez-vous l'appeler ?"
        value={botName}
        onSave={handleUpdateBotName}
        onClose={() => setBotSheet(false)}
      />

      <Sheet
        visible={langSheet}
        title="Langue de l'application"
        onClose={() => setLangSheet(false)}
      >
        {choiceList(LANGUAGES, language, (v) => {
          setLanguage(v);
          setLangSheet(false);
        })}
      </Sheet>

      <Sheet visible={currencySheet} title="Devise" onClose={() => setCurrencySheet(false)}>
        {choiceList(CURRENCIES, currency, (v) => {
          setCurrency(v);
          setCurrencySheet(false);
        })}
      </Sheet>
    </Screen>
  );
}
