// ─────────────────────────────────────────────────────────────
// types/notification.ts — TravelFlow AI V1.0
// Types pour les notifications push et PreTrip messages
// ─────────────────────────────────────────────────────────────

export type NotificationType =
  | 'pretrip'
  | 'passport_alert'
  | 'bot_response'
  | 'posttrip'
  | 'suggestion'
  | 'system';

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, any>;
  isRead: boolean;
  sentAt: string;
  readAt: string | null;
}

export interface PretripMessage {
  id: string;
  voyageId: string;
  userId: string;
  daysBeforeDeparture: number; // J-14 à J-1
  title: string;
  content: string;
  category: PretripCategory;
  isRead: boolean;
  sentAt: string;
}

export type PretripCategory =
  | 'checklist'
  | 'meteo'
  | 'packing'
  | 'transport'
  | 'sante'
  | 'argent'
  | 'culture'
  | 'motivation';

export interface NotificationPreferences {
  userId: string;
  enablePretripPush: boolean;
  enablePretripEmail: boolean;
  enablePassportAlerts: boolean;
  enablePosttripReminders: boolean;
  preferredHour: number; // 0-23
}

export interface PushToken {
  token: string;
  platform: 'ios' | 'android';
  registeredAt: string;
}
