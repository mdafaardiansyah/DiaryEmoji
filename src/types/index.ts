// Re-export specific types to avoid conflicts
// Common types
export type { 
  ApiResponse, ApiError, LoadingState, AsyncState, PaginationOptions,
  SortOptions, SearchOptions, FormField, FormState, ValidationRule, ValidationError,
  FileUpload, FileUploadOptions, DateRange, TimeRange, ThemeMode, ThemeConfig,
  ChartDataPoint, ChartConfig
} from './common';

// UI component types
export type {
  BaseComponentProps, ButtonProps, InputProps, TextareaProps, SelectProps,
  CardProps, BadgeProps, AvatarProps, SpinnerProps, SkeletonProps, ProgressProps,
  TooltipProps, DropdownProps, DropdownItem, AccordionProps, AccordionItem,
  TableColumn, TableProps, ListProps, ListItem
} from './ui';

// Notification types
export * from './notifications';

// Settings types (with prefixes to avoid conflicts)
export type {
  PrivacySettings as UserPrivacySettings,
  SecuritySettings as UserSecuritySettings,
  PasswordForm, UserSession, LoginHistoryEntry, CookiePreferences,
  DataExportOptions, DataRetentionSettings, SelectiveDeleteOptions,
  ComplianceSettings, SecurityOperationResult,
  DataExportResult, TwoFactorSetup, RecoveryOptions, AuditLogEntry,
  SettingsState, ModalState
} from './settings';

// Export UserPreferences separately to avoid conflicts
export type { UserPreferences } from './settings';

// Component types (with prefixes to avoid conflicts)
export type {
  BaseModalProps, ConfirmModalProps, ProfileMenuProps,
  MenuItem as ComponentMenuItem, EditProfileModalProps, ProfileData, FormErrors,
  NotificationMenuProps, MoodEntryModalProps, NewMoodEntryProps,
  PrivacySecurityModalProps, HelpSupportModalProps,
  TabType, FAQItem, KnowledgeArticle, TroubleshootingGuide,
  ErrorBoundaryProps, ErrorBoundaryState, LayoutProps, HeaderProps,
  SidebarProps, FormFieldProps, FormProps
} from './components';

// Hook types
export * from './hooks';

// API types
export * from './api';

// Core application types
export type EmotionType = 
  | 'happy' | 'sad' | 'anxious' | 'calm' | 'excited'
  | 'frustrated' | 'peaceful' | 'overwhelmed' | 'grateful' | 'angry';

export type MoodIntensity = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface MoodEntry {
  id: string;
  user_id: string;
  emotion: EmotionType;
  intensity: number; // 1-10 scale
  notes?: string;
  created_at: string;
  updated_at: string;
  // Media attachments
  photo_url?: string;
  voice_note_url?: string;
  media_files?: string[]; // Array of media file URLs
  // Additional metadata
  tags?: string[];
  location?: string;
  weather?: string;
  activities?: string[];
}

// Media attachment types
export type MediaType = 'photo' | 'voice';

export interface MediaAttachment {
  id: string;
  entry_id: string;
  type: MediaType;
  url: string;
  filename: string;
  size: number;
  created_at: string;
}

// User Preferences (imported from settings.ts)
// UserPreferences is already imported above from settings.ts

// Form interfaces
export interface NewMoodEntryForm {
  emotion: EmotionType
  notes: string
  intensity: number
  photos: File[]
  voice_recording?: Blob
  photo_url: string
  voice_note_url: string
}

// Analytics types
export interface AnalyticsData {
  totalEntries: number;
  averageIntensity: number;
  mostCommonEmotion: EmotionType;
  streakDays: number;
  emotionDistribution: Record<EmotionType, number>;
  intensityTrends: { date: string; intensity: number }[];
  weeklyPatterns: Record<string, number>;
  monthlyPatterns: Record<string, number>;
}

export interface TrendData {
  emotion: EmotionType;
  count: number;
  averageIntensity: number;
  trend: 'up' | 'down' | 'stable';
  changePercentage: number;
}

// Export/Import types
export interface ExportData {
  entries: MoodEntry[];
  preferences: any; // Using any temporarily to resolve the circular reference issue
  exportedAt: string;
  version: string;
}

export interface ImportResult {
  success: boolean;
  importedCount: number;
  skippedCount: number;
  errors: string[];
}

// Theme types
export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  info: string;
}

// Chart data interfaces
export interface MoodTrendData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    borderColor: string;
    backgroundColor: string;
    tension?: number;
  }>;
}

export interface EmotionDistribution {
  emotion: EmotionType;
  count: number;
  percentage: number;
}

export interface IntensityTrend {
  date: string;
  averageIntensity: number;
  entryCount: number;
}

// Legacy modal types - use ui.ts types for new components
export interface LegacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export interface LegacyConfirmModalProps extends LegacyModalProps {
  message: string;
  onConfirm: () => void;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'danger';
}

export interface WordCloudData {
  text: string;
  value: number;
}

// Mood entry statistics
export interface MoodEntryStats {
  totalEntries: number;
  currentStreak: number;
  longestStreak: number;
  averageIntensity: number;
  mostCommonEmotion: EmotionType | null;
  entriesThisWeek: number;
  entriesThisMonth: number;
}

// UI state interfaces
export interface FilterOptions {
  dateRange: {
    start: Date
    end: Date
  }
  emotions: EmotionType[]
  intensityRange: {
    min: number
    max: number
  }
}

export interface ViewMode {
  type: 'timeline' | 'calendar' | 'grid'
}

// ApiResponse and PaginationOptions are imported from common.ts to avoid duplication

// Emotion configuration
export interface EmotionConfig {
  emotion: EmotionType
  label: string
  color: string
  icon: string
  description: string
}

// Streak data
export interface MoodStreak {
  current_streak: number
  longest_streak: number
  last_entry_date: string
}