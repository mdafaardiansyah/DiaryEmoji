// Shared types for custom hooks

// Modal Hook Types
export interface UseModalOptions {
  closeOnEscape?: boolean;
  closeOnOverlayClick?: boolean;
  preventScroll?: boolean;
  focusOnOpen?: boolean;
}

export interface UseModalReturn {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

export interface UseConfirmationOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'danger';
  onConfirm: () => void | Promise<void>;
}

export interface UseFormModalOptions<T> {
  initialData?: Partial<T>;
  validationSchema?: Record<string, any>;
  onSubmit: (data: T) => void | Promise<void>;
  resetOnClose?: boolean;
}

// Media Handler Types
export interface MediaFile {
  file: File;
  url: string;
  type: 'image' | 'audio';
  size: number;
  duration?: number; // for audio files
  preview?: string; // for images
}

export interface UseMediaHandlerOptions {
  maxFileSize?: number;
  allowedTypes?: string[];
  maxFiles?: number;
}

export interface AudioRecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  audioBlob?: Blob;
}

export interface AudioPlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
}

// Form with Media Types
export interface UseFormWithMediaOptions {
  maxPhotoSize?: number;
  maxRecordingDuration?: number;
  allowedImageTypes?: string[];
  autoSave?: boolean;
}

export interface UseFormWithMediaReturn {
  // Form state
  formData: {
    emotion: string;
    intensity: number;
    textContent: string;
  };
  // Media state
  photos: MediaFile[];
  recording: AudioRecordingState;
  // Actions
  updateForm: (field: string, value: any) => void;
  addPhoto: (file: File) => void;
  removePhoto: (index: number) => void;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  clearRecording: () => void;
  // Validation
  errors: Record<string, string>;
  isValid: boolean;
  // Submission
  submit: () => Promise<void>;
  reset: () => void;
}

// Notifications Hook Types
export interface UseNotificationsOptions {
  autoRefresh?: boolean;
  refreshInterval?: number;
  markAsReadOnView?: boolean;
}

export interface UseNotificationsReturn {
  notifications: any[];
  unreadCount: number;
  groupedNotifications: Record<string, any[]>;
  loading: boolean;
  error: string | null;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  deleteAllRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

// Analytics Hook Types
export interface UseAnalyticsOptions {
  timeRange?: '7d' | '30d' | '90d' | '1y';
  includeIntensity?: boolean;
  smoothData?: boolean;
}

export interface UseAnalyticsReturn {
  stats: {
    totalEntries: number;
    averageIntensity: number;
    mostCommonEmotion: string;
    streakDays: number;
  };
  chartData: {
    emotionDistribution: any[];
    intensityTrends: any[];
    weeklyPatterns: any[];
  };
  insights: string[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

// Theme Manager Types
export interface UseThemeManagerOptions {
  defaultTheme?: 'light' | 'dark' | 'system';
  storageKey?: string;
  customColors?: Record<string, string>;
}

export interface UseThemeManagerReturn {
  theme: 'light' | 'dark' | 'system';
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleTheme: () => void;
  colors: Record<string, string>;
  isDark: boolean;
  isLight: boolean;
  isSystem: boolean;
}

// Auth Hook Types
export interface UserProfile {
  id: string;
  email: string;
  display_name?: string;
  avatar_url?: string;
  bio?: string;
  created_at: string;
  updated_at: string;
}

export interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
}

export interface SignUpData {
  email: string;
  password: string;
  displayName?: string;
}

export interface SignInData {
  email: string;
  password: string;
}

export interface UpdateProfileData {
  display_name?: string;
  bio?: string;
  avatar_url?: string;
}

export interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface TwoFactorSetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

export interface ActiveSession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export interface LoginHistoryEntry {
  id: string;
  timestamp: string;
  device: string;
  location: string;
  ipAddress: string;
  success: boolean;
}

// User Settings Hook Types
export interface UseUserSettingsReturn {
  // Privacy settings
  privacySettings: {
    dataVisibility: 'private' | 'friends' | 'public';
    activityTracking: boolean;
    analyticsOptIn: boolean;
    thirdPartySharing: boolean;
    locationTracking: boolean;
    profileVisibility: 'private' | 'public';
  };
  // Security settings
  securitySettings: {
    twoFactorEnabled: boolean;
    sessionTimeout: number;
    loginNotifications: boolean;
    passwordLastChanged: string;
    backupCodesGenerated: boolean;
    accountRecoveryEnabled: boolean;
  };
  // Cookie preferences
  cookiePreferences: {
    necessary: boolean;
    analytics: boolean;
    marketing: boolean;
    preferences: boolean;
  };
  // Actions
  updatePrivacySettings: (settings: Partial<any>) => Promise<void>;
  updateSecuritySettings: (settings: Partial<any>) => Promise<void>;
  updateCookiePreferences: (preferences: Partial<any>) => Promise<void>;
  changePassword: (data: PasswordChangeData) => Promise<void>;
  enableTwoFactor: () => Promise<TwoFactorSetup>;
  disableTwoFactor: (code: string) => Promise<void>;
  getActiveSessions: () => Promise<ActiveSession[]>;
  terminateSession: (sessionId: string) => Promise<void>;
  getLoginHistory: () => Promise<LoginHistoryEntry[]>;
  exportData: () => Promise<Blob>;
  deleteAccount: (password: string) => Promise<void>;
  loading: boolean;
  error: string | null;
}

// Mood Data Hook Types
export interface MoodStats {
  totalEntries: number;
  averageIntensity: number;
  mostCommonEmotion: string;
  currentStreak: number;
  longestStreak: number;
}

export interface MoodTrends {
  daily: Array<{ date: string; intensity: number; emotion: string }>;
  weekly: Array<{ week: string; averageIntensity: number }>;
  monthly: Array<{ month: string; emotionCounts: Record<string, number> }>;
}

export interface CreateMoodEntryData {
  emotion: string;
  intensity: number;
  notes?: string;
  photo?: File;
  voiceNote?: Blob;
  tags?: string[];
  activities?: string[];
}

export interface UpdateMoodEntryData extends Partial<CreateMoodEntryData> {
  id: string;
}

export interface MoodFilters {
  dateRange?: { start: Date; end: Date };
  emotions?: string[];
  intensityRange?: { min: number; max: number };
  tags?: string[];
  hasMedia?: boolean;
}