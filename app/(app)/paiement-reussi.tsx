import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CheckFat } from 'phosphor-react-native';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fmtAmount } from '../../components/trip/format';
import { Txt, Button, useTheme } from '../../components/ui';
import { fontFamily } from '../../constants/theme';

interface Item {
  label: string;
  amount: string;
  currency: string;
}

// « Paiement réussi » (maquette « Succès paiement ») : pastille accent 96, « C'est réservé »,
// récapitulatif payé, actions « Voir mon voyage » / « Mes documents ».
export default function PaiementReussiScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { accent, onAccent, theme } = useTheme();
  const { items: itemsParam, voyageId } = useLocalSearchParams<{
    items?: string;
    voyageId?: string;
    bookingId?: string;
  }>();

  let items: Item[] = [];
  try {
    items = itemsParam ? (JSON.parse(itemsParam) as Item[]) : [];
  } catch {
    items = [];
  }
  const currency = items[0]?.currency;
  const sameCurrency = items.length > 0 && items.every((i) => i.currency === currency);
  const total = sameCurrency
    ? items.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0)
    : null;

  return (
    <View
      className="flex-1 bg-v-bg"
      style={{
        paddingTop: insets.top + 6,
        paddingBottom: Math.max(insets.bottom, 24),
        paddingHorizontal: 20,
      }}
    >
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <LinearGradient
        colors={[`${accent}33`, `${accent}00`]}
        locations={[0, 0.6]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View className="flex-1 items-center justify-center" style={{ gap: 14 }}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="w-[96px] h-[96px] rounded-full bg-v-accent items-center justify-center"
        >
          <CheckFat size={44} color={onAccent} weight="fill" />
        </View>
        <Txt variant="h1" accessibilityRole="header" className="text-center">
          C'est réservé
        </Txt>
        <Txt
          variant="body"
          tone="muted"
          className="text-center"
          style={{ maxWidth: 290, lineHeight: 22.5 }}
        >
          Réservations confirmées. Vos bons de réservation sont disponibles dans votre wallet.
        </Txt>

        {items.length > 0 ? (
          <View
            className="w-full rounded-[22px] border border-v-border bg-v-surface p-4 mt-[10px]"
            style={{ gap: 10 }}
          >
            {items.map((i) => (
              <View
                key={`${i.label}-${i.amount}`}
                className="flex-row justify-between"
                style={{ gap: 12 }}
              >
                <Txt variant="bodySm" className="flex-1" numberOfLines={2}>
                  {i.label}
                </Txt>
                <Txt variant="bodySm">{fmtAmount(i.amount, i.currency)}</Txt>
              </View>
            ))}
            {total !== null ? (
              <View className="flex-row justify-between pt-[10px] border-t border-v-border">
                <Txt variant="bodySm" style={{ fontFamily: fontFamily.extrabold }}>
                  Payé
                </Txt>
                <Txt variant="bodySm" tone="accent" style={{ fontFamily: fontFamily.extrabold }}>
                  {fmtAmount(total, currency)}
                </Txt>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={{ gap: 10 }}>
        <Button
          label="Voir mon voyage"
          onPress={() =>
            router.replace((voyageId ? `/voyage/${voyageId}` : '/mes-voyages') as Href)
          }
        />
        <Button
          label="Mes documents"
          variant="outline"
          onPress={() =>
            router.replace((voyageId ? `/wallet?voyageId=${voyageId}` : '/wallet') as Href)
          }
        />
      </View>
    </View>
  );
}
