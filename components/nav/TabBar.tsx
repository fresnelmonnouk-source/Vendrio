import type { ComponentProps, ReactElement } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Tabs } from 'expo-router';
import { ChatCircle, ChatTeardropDots, Compass, House, SuitcaseRolling } from 'phosphor-react-native';
import { Txt, useTheme } from '../ui';
import { layout } from '../../constants/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

interface TabDef {
  name: string;
  label: string;
  Icon: typeof House;
  fill?: boolean;
}

// 5 onglets (maquette). Les autres routes restent enregistrées (href: null) mais n'apparaissent pas ici.
const TABS: TabDef[] = [
  { name: 'accueil', label: 'Accueil', Icon: House },
  { name: 'explorer', label: 'Explorer', Icon: Compass },
  { name: 'copilot', label: 'KIKO', Icon: ChatTeardropDots, fill: true },
  { name: 'mes-voyages', label: 'Voyages', Icon: SuitcaseRolling },
  { name: 'messages', label: 'Messages', Icon: ChatCircle },
];

// Seuls ces écrans affichent la barre (les autres sont plein cadre dans la maquette).
// « Mon voyage » (voyage/[id]) allume l'onglet Voyages.
const ACTIVE_TAB: Record<string, string> = {
  accueil: 'accueil',
  explorer: 'explorer',
  copilot: 'copilot',
  'mes-voyages': 'mes-voyages',
  messages: 'messages',
  profil: 'profil', // barre visible, aucun onglet allumé (maquette « Profil voyageur »)
  'voyage/[id]': 'mes-voyages',
};

// Barre d'onglets « Nuit · Lagon » : hauteur 86, icônes 22, libellés 10 bold.
export function TabBar({ state, navigation }: TabBarProps): ReactElement | null {
  const { c, accentText } = useTheme();
  const insets = useSafeAreaInsets();
  const currentName = state.routes[state.index]?.name ?? '';
  const activeName = ACTIVE_TAB[currentName];
  if (!activeName) return null;

  return (
    <View
      className="flex-row bg-v-bg border-t"
      style={{ height: Math.max(layout.tabBarHeight, 62 + insets.bottom), paddingBottom: Math.max(insets.bottom, 12), paddingTop: 12, borderTopColor: c.divider }}
    >
      {TABS.map(({ name, label, Icon, fill }) => {
        const route = state.routes.find((r) => r.name === name);
        if (!route) return null;
        const focused = activeName === name;
        const color = focused ? accentText : c.textFaint;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: focused }}
            onPress={onPress}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            className="flex-1 items-center justify-start min-h-[44px] active:opacity-70"
          >
            <Icon size={layout.tabIconSize} color={color} weight={fill ? 'fill' : 'regular'} />
            <Txt variant="tab" style={{ color, marginTop: 4 }}>
              {label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
