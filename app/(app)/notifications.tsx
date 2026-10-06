import React, { useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Bell, BellSlash } from 'phosphor-react-native';
import { Screen, Txt, BackButton, useTheme } from '../../components/ui';

export default function NotificationsScreen() {
  const { c, accentText } = useTheme();
  const [notifications, setNotifications] = useState<any[]>([]); // En V1, les notifications sont gérées par push (Cloud Messaging) ou vides au démarrage

  const markAllAsRead = () => {
    setNotifications(notifications.map((n: any) => ({ ...n, isRead: true })));
  };

  return (
    <Screen>
      {/* En-tête */}
      <View className="px-4 pt-4 pb-4 flex-row items-center">
        <BackButton />
        <Txt variant="pageTitle" className="flex-1 ml-4">
          Notifications
        </Txt>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tout marquer comme lu"
          className="min-h-[44px] justify-center pl-3 active:opacity-70"
          onPress={markAllAsRead}
        >
          <Txt variant="label" tone="accent">
            Tout lire
          </Txt>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingBottom: 24 }}
      >
        {notifications.length > 0 ? (
          notifications.map((notif: any) => (
            <Pressable
              key={notif.id}
              accessibilityRole="button"
              accessibilityLabel={`${notif.title}${notif.isRead ? '' : ', non lue'}`}
              className="mb-2.5 p-4 rounded-[20px] bg-v-surface border border-v-border flex-row items-start active:opacity-80"
            >
              <View className="w-[40px] h-[40px] rounded-full items-center justify-center mr-3 bg-v-accent-tint">
                <Bell size={20} color={accentText} weight="regular" />
              </View>

              <View className="flex-1">
                <Txt variant="rowTitle">{notif.title}</Txt>
                {notif.message ? (
                  <Txt variant="bodySm" tone="muted" className="mt-0.5">
                    {notif.message}
                  </Txt>
                ) : null}
                <Txt variant="meta" tone="muted" className="mt-1">
                  {notif.time}
                </Txt>
              </View>

              {!notif.isRead && <View className="w-2 h-2 rounded-full bg-v-accent mt-2 ml-3" />}
            </Pressable>
          ))
        ) : (
          <View className="flex-1 items-center justify-center py-20 px-6">
            <View
              className="w-[96px] h-[96px] rounded-full items-center justify-center mb-6"
              style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.outline }}
            >
              <BellSlash size={36} color={accentText} weight="regular" />
            </View>
            <Txt variant="cardTitle" className="mb-2 text-center">
              Aucune notification
            </Txt>
            <Txt variant="body" tone="muted" className="text-center">
              Nous vous préviendrons dès qu'il se passera quelque chose d'intéressant !
            </Txt>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
