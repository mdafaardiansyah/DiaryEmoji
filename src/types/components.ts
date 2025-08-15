// Shared types for component props and interfaces

import { ReactNode } from 'react';

// Modal Component Types
export interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  closeOnEscape?: boolean;
  closeOnOverlayClick?: boolean;
  showCloseButton?: boolean;
}

export interface ConfirmModalProps extends BaseModalProps {
  message: string;
  onConfirm: () => void;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'danger';
  loading?: boolean;
}

// Profile and User Components
export interface ProfileMenuProps {
  user: {
    id: string;
    email: string;
    display_name?: string;
    avatar_url?: string;
  };
  onSignOut: () => void;
}

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'default' | 'danger';
}

export interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: ProfileData) => Promise<void>;
}

export interface ProfileData {
  display_name: string;
  bio: string;
  avatar?: File;
}

export interface FormErrors {
  display_name?: string;
  bio?: string;
  avatar?: string;
  general?: string;
}

// Notification Components
export interface NotificationMenuProps {
  notifications: any[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDeleteNotification: (id: string) => void;
}

// Mood Entry Components
export interface MoodEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry?: any;
  mode?: 'view' | 'edit';
}

export interface NewMoodEntryProps {
  onEntryCreated?: (entry: any) => void;
  initialEmotion?: string;
}

// Settings Components
export interface PrivacySecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface PrivacySettings {
  dataVisibility: 'private' | 'friends' | 'public';
  activityTracking: boolean;
  analyticsOptIn: boolean;
  thirdPartySharing: boolean;
  locationTracking: boolean;
  profileVisibility: 'private' | 'public';
}

export interface SecuritySettings {
  twoFactorEnabled: boolean;
  sessionTimeout: number;
  loginNotifications: boolean;
  passwordLastChanged: string;
  backupCodesGenerated: boolean;
  accountRecoveryEnabled: boolean;
}

// Help and Support Components
export interface HelpSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export type TabType = 'faq' | 'contact' | 'knowledge' | 'troubleshooting' | 'feedback';

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  tags?: string[];
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  content: string;
  category: string;
  lastUpdated: string;
  readTime: number;
}

export interface TroubleshootingGuide {
  id: string;
  title: string;
  steps: string[];
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

// Error Boundary Components
export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: any;
}

// Layout Components
export interface LayoutProps {
  children: ReactNode;
  title?: string;
  showHeader?: boolean;
  showFooter?: boolean;
  className?: string;
}

export interface HeaderProps {
  title?: string;
  showBackButton?: boolean;
  onBackClick?: () => void;
  actions?: ReactNode;
}

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  position?: 'left' | 'right';
  overlay?: boolean;
}

// Form Components
export interface FormFieldProps {
  label: string;
  name: string;
  type?: 'text' | 'email' | 'password' | 'textarea' | 'select' | 'checkbox' | 'radio';
  value: any;
  onChange: (value: any) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  options?: Array<{ label: string; value: any }>;
  rows?: number; // for textarea
  multiple?: boolean; // for select
}

export interface FormProps {
  onSubmit: (data: any) => void;
  initialData?: any;
  validationSchema?: any;
  loading?: boolean;
  children: ReactNode;
}

// Chart and Analytics Components
export interface ChartProps {
  data: any[];
  type: 'line' | 'bar' | 'pie' | 'doughnut' | 'area';
  title?: string;
  height?: number;
  colors?: string[];
  showLegend?: boolean;
  showTooltip?: boolean;
  responsive?: boolean;
}

export interface StatsCardProps {
  title: string;
  value: string | number;
  change?: {
    value: number;
    type: 'increase' | 'decrease' | 'neutral';
  };
  icon?: ReactNode;
  color?: string;
}

// Media Components
export interface MediaPreviewProps {
  file: File | string;
  type: 'image' | 'audio';
  onRemove?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  isPlaying?: boolean;
  showControls?: boolean;
}

export interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  onRecordingStart?: () => void;
  onRecordingStop?: () => void;
  maxDuration?: number;
  disabled?: boolean;
}

export interface PhotoUploaderProps {
  onPhotosSelected: (files: File[]) => void;
  maxFiles?: number;
  maxFileSize?: number;
  allowedTypes?: string[];
  disabled?: boolean;
  multiple?: boolean;
}

// Calendar and Date Components
export interface CalendarProps {
  value?: Date | Date[];
  onChange: (date: Date | Date[]) => void;
  minDate?: Date;
  maxDate?: Date;
  selectRange?: boolean;
  highlightDates?: Date[];
  disabledDates?: Date[];
  showWeekNumbers?: boolean;
}

export interface DatePickerProps {
  value?: Date;
  onChange: (date: Date) => void;
  placeholder?: string;
  format?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
}

// Filter and Search Components
export interface FilterPanelProps {
  filters: any;
  onFiltersChange: (filters: any) => void;
  onReset: () => void;
  onApply: () => void;
  loading?: boolean;
}

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSearch?: (value: string) => void;
  placeholder?: string;
  suggestions?: string[];
  loading?: boolean;
  disabled?: boolean;
}

// List and Grid Components
export interface ListItemProps {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  image?: string;
  actions?: ReactNode;
  onClick?: () => void;
  selected?: boolean;
  disabled?: boolean;
}

export interface GridItemProps {
  id: string;
  content: ReactNode;
  span?: number;
  onClick?: () => void;
  className?: string;
}

// Navigation Components
export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
  current?: boolean;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  separator?: ReactNode;
  maxItems?: number;
}

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
  badge?: string | number;
}

export interface TabsProps {
  items: TabItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  variant?: 'default' | 'pills' | 'underline';
  size?: 'sm' | 'md' | 'lg';
}

// Utility Component Types
export interface LoadingStateProps {
  loading: boolean;
  error?: string | null;
  children: ReactNode;
  loadingComponent?: ReactNode;
  errorComponent?: ReactNode;
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'danger';
  loading?: boolean;
}