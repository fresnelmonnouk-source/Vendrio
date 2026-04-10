// ─────────────────────────────────────────────────────────────
// stores/notificationStore.ts — TravelFlow AI V1.0
// Gestion des notifications push et push token Expo
// ─────────────────────────────────────────────────────────────

import { create } from 'zustand';
import { AppNotification, NotificationPreferences, PretripMessage, PushToken } from '../types/notification';

interface NotificationState {
  // État
  expoPushToken: string | null;
  platform: 'ios' | 'android' | null;
  notifications: AppNotification[];
  pretripMessages: PretripMessage[];
  unreadCount: number;
  preferences: NotificationPreferences | null;
  isLoading: boolean;
  error: string | null;

  // Actions token
  setPushToken: (token: string, platform: 'ios' | 'android') => void;
  clearPushToken: () => void;

  // Actions notifications
  setNotifications: (notifications: AppNotification[]) => void;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  addNotification: (notification: AppNotification) => void;

  // Actions PreTrip
  setPretripMessages: (messages: PretripMessage[]) => void;
  markPretripRead: (messageId: string) => void;

  // Actions préférences
  setPreferences: (prefs: NotificationPreferences) => void;
  updatePreference: (key: keyof NotificationPreferences, value: any) => void;

  // Reset
  reset: () => void;
}

const defaultPreferences: NotificationPreferences = {
  userId: '',
  enablePretripPush: true,
  enablePretripEmail: true,
  enablePassportAlerts: true,
  enablePosttripReminders: true,
  preferredHour: 8,
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  // État initial
  expoPushToken: null,
  platform: null,
  notifications: [],
  pretripMessages: [],
  unreadCount: 0,
  preferences: null,
  isLoading: false,
  error: null,

  // Token push
  setPushToken: (token, platform) => {
    set({ expoPushToken: token, platform });
  },

  clearPushToken: () => {
    set({ expoPushToken: null, platform: null });
  },

  // Notifications
  setNotifications: (notifications) => {
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    set({ notifications, unreadCount });
  },

  markAsRead: (notificationId) => {
    set((state) => {
      const updated = state.notifications.map((n) =>
        n.id === notificationId
          ? { ...n, isRead: true, readAt: new Date().toISOString() }
          : n
      );
      const unreadCount = updated.filter((n) => !n.isRead).length;
      return { notifications: updated, unreadCount };
    });
  },

  markAllAsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({
        ...n,
        isRead: true,
        readAt: n.readAt ?? new Date().toISOString(),
      })),
      unreadCount: 0,
    }));
  },

  addNotification: (notification) => {
    set((state) => {
      const notifications = [notification, ...state.notifications];
      const unreadCount = notifications.filter((n) => !n.isRead).length;
      return { notifications, unreadCount };
    });
  },

  // PreTrip messages
  setPretripMessages: (messages) => {
    set({ pretripMessages: messages });
  },

  markPretripRead: (messageId) => {
    set((state) => ({
      pretripMessages: state.pretripMessages.map((m) =>
        m.id === messageId ? { ...m, isRead: true } : m
      ),
    }));
  },

  // Préférences
  setPreferences: (preferences) => {
    set({ preferences });
  },

  updatePreference: (key, value) => {
    set((state) => ({
      preferences: state.preferences
        ? { ...state.preferences, [key]: value }
        : { ...defaultPreferences, [key]: value },
    }));
  },

  // Reset (déconnexion)
  reset: () => {
    set({
      expoPushToken: null,
      platform: null,
      notifications: [],
      pretripMessages: [],
      unreadCount: 0,
      preferences: null,
      isLoading: false,
      error: null,
    });
  },
}));
