export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  read_status: boolean;
  created_at: string;
  updated_at: string;
}

export type NotificationType = 
  | 'general'
  | 'mood_reminder'
  | 'streak_milestone'
  | 'weekly_summary'
  | 'system'
  | 'achievement';

export interface NotificationGroup {
  date: string;
  notifications: Notification[];
}

export interface NotificationStats {
  total: number;
  unread: number;
  byType: Record<NotificationType, number>;
}