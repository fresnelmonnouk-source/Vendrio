import { BellSlash, CheckFat, Files, ListChecks, Sparkle } from 'phosphor-react-native';
import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';

import { Screen, Txt, BackButton, useTheme } from '../../components/ui';
import { fontFamily } from '../../constants/theme';
import { useNotificationStore } from '../../stores/notificationStore';
import type { AppNotification, NotificationType } from '../../types/notification';

const DAY_MS = 86400000;

// « il y a 12 min », « il y a 1 h », puis jour de la semaine / date courte.
function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return "à l'instant";
  if (diff < 3600000) return `il y a ${Math.floor(diff / 60000)} min`;
  if (diff < DAY_MS) return `il y a ${Math.floor(diff / 3600000)} h`;
  const d = new Date(iso);
  if (diff < 7 * DAY_MS) return d.toLocaleDateString('fr-FR', { weekday: 'long' });
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

type Group = 'today' | 'week' | 'earlier';
const GROUP_LABEL: Record<Group, string> = {
  today: "Aujourd'hui",
  week: 'Cette semaine',
  earlier: 'Plus tôt',
};

function groupOf(iso: string): Group {
  const sent = new Date(iso);
  const now = new Date();
  if (sent.toDateString() === now.toDateString()) return 'today';
  return now.getTime() - sent.getTime() < 7 * DAY_MS ? 'week' : 'earlier';
}

type IconKind = 'check' | 'sparkle' | 'list' | 'files';
const KIND: Record<NotificationType, IconKind> = {
  pretrip: 'list',
  passport_alert: 'files',
  bot_response: 'sparkle',
  posttrip: 'check',
  suggestion: 'sparkle',
  system: 'files',
};

export default function NotificationsScreen() {
  const { c, accentText, onAccent } = useTheme();
  const notifications = useNotificationStore((s) => s.notifications);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);

  const groups = (['today', 'week', 'earlier'] as Group[])
    .map((g) => ({ g, items: notifications.filter((n) => groupOf(n.sentAt) === g) }))
    .filter((x) => x.items.length > 0);

  const renderIcon = (n: AppNotification) => {
    const kind = KIND[n.type] ?? 'files';
    const unread = !n.isRead;
    // Lues : pastille grise + icône neutre. Non lues : pastille selon le type.
    let bg = c.border;
    let color = c.text;
    let weight: 'regular' | 'fill' = 'regular';
    if (unread) {
      if (kind === 'check') {
        bg = '';
        color = onAccent;
        weight = 'fill';
      } else {
        color = accentText;
        weight = kind === 'sparkle' ? 'fill' : 'regular';
      }
    }
    const Icon =
      kind === 'check'
        ? CheckFat
        : kind === 'sparkle'
          ? Sparkle
          : kind === 'list'
            ? ListChecks
            : Files;
    const solid = unread && kind === 'check';
    return (
      <View
        className={`w-[40px] h-[40px] rounded-full items-center justify-center ${solid ? 'bg-v-accent' : ''} ${
          unread && !solid ? 'bg-v-accent-tint' : ''
        }`}
        style={!unread ? { backgroundColor: bg } : undefined}
      >
        <Icon size={20} color={color} weight={weight} />
      </View>
    );
  };

  return (
    <Screen>
      {/* En-tête */}
      <View
        className="flex-row items-center"
        style={{ paddingHorizontal: 18, paddingTop: 16, gap: 12 }}
      >
        <BackButton />
        <Txt variant="pageTitle" className="flex-1" accessibilityRole="header">
          Notifications
        </Txt>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tout marquer comme lu"
          hitSlop={12}
          className="active:opacity-70"
          onPress={markAllAsRead}
        >
          <Txt variant="chip" tone="accent">
            Tout lire
          </Txt>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 30,
          gap: 8,
        }}
      >
        {groups.length > 0 ? (
          groups.map(({ g, items }, gi) => (
            <View key={g} style={{ gap: 8, marginTop: gi > 0 ? 4 : 0 }}>
              <Txt variant="section" tone="muted" style={{ padding: 4 }}>
                {GROUP_LABEL[g]}
              </Txt>
              {items.map((notif) => (
                <Pressable
                  key={notif.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${notif.title}${notif.isRead ? '' : ', non lue'}`}
                  onPress={() => markAsRead(notif.id)}
                  className="rounded-[18px] bg-v-surface flex-row active:opacity-80"
                  style={{
                    padding: 14,
                    gap: 12,
                    borderWidth: notif.isRead ? 0 : 1,
                    borderColor: c.accentBorderSoft,
                  }}
                >
                  {renderIcon(notif)}

                  <View className="flex-1">
                    <Txt style={{ fontSize: 14, lineHeight: 19, fontFamily: fontFamily.bold }}>
                      {notif.title}
                    </Txt>
                    <Txt variant="meta" tone="muted" style={{ marginTop: 2 }} numberOfLines={2}>
                      {notif.body
                        ? `${notif.body} · ${relativeTime(notif.sentAt)}`
                        : relativeTime(notif.sentAt)}
                    </Txt>
                  </View>

                  {!notif.isRead && (
                    <View
                      className="rounded-full bg-v-accent"
                      style={{ width: 8, height: 8, marginTop: 6 }}
                    />
                  )}
                </Pressable>
              ))}
            </View>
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
