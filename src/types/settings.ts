// TypeScript types for Privacy & Security Settings

// Privacy Settings Types
export interface PrivacySettings {
  dataVisibility: 'private' | 'friends' | 'public';
  activityTracking: boolean;
  analyticsOptIn: boolean;
  thirdPartySharing: boolean;
  locationTracking: boolean;
  profileVisibility: 'private' | 'public';
}

// Security Settings Types
export interface SecuritySettings {
  twoFactorEnabled: boolean;
  sessionTimeout: number;
  loginNotifications: boolean;
  passwordLastChanged: string;
  backupCodesGenerated: boolean;
  accountRecoveryEnabled: boolean;
}

// Password Form Types
export interface PasswordForm {
  current: string;
  new: string;
  confirm: string;
}

// Session Types
export interface UserSession {
  id: string;
  device: string;
  browser: string;
  location: string;
  lastActive: string;
  current: boolean;
  ipAddress?: string;
}

// Login History Types
export interface LoginHistoryEntry {
  id: string;
  timestamp: string;
  location: string;
  device: string;
  browser?: string;
  success: boolean;
  ipAddress?: string;
  userAgent?: string;
}

// Cookie Preferences Types
export interface CookiePreferences {
  essential: boolean; // Always true
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
}

// Data Management Types
export interface DataExportOptions {
  format: 'json' | 'csv';
  includeMedia: boolean;
  includeMetadata: boolean;
  dateRange?: {
    start: string;
    end: string;
  };
}

export interface DataRetentionSettings {
  period: '3months' | '6months' | '1year' | '2years' | 'forever';
  autoDelete: boolean;
  notifyBeforeDelete: boolean;
}

export interface SelectiveDeleteOptions {
  type: 'media' | 'old' | 'specific';
  criteria?: {
    olderThan?: string;
    mediaType?: 'photos' | 'voice' | 'all';
    entryIds?: string[];
  };
}

// Compliance Types
export interface ComplianceSettings {
  gdprConsent: boolean;
  ccpaOptOut: boolean;
  dataProcessingConsent: boolean;
  marketingCommunications: boolean;
  termsAccepted: boolean;
  privacyPolicyAccepted: boolean;
  cookiePolicyAccepted: boolean;
}

// User Preferences (General Settings)
export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  timezone: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  notifications: {
    dailyReminders: boolean;
    reminderTime: string;
    weeklyReports: boolean;
    achievementAlerts: boolean;
  };
  privacy: PrivacySettings;
  security: SecuritySettings;
  dataRetention: string;
  compliance: ComplianceSettings;
}

// API Response Types
export interface SecurityOperationResult {
  success: boolean;
  message: string;
  data?: any;
  errors?: string[];
}

export interface DataExportResult {
  success: boolean;
  downloadUrl?: string;
  filename?: string;
  size?: number;
  expiresAt?: string;
  error?: string;
}

// Form Validation Types
export interface ValidationError {
  field: string;
  message: string;
  errorCode?: string;
}

export interface FormValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// Two-Factor Authentication Types
export interface TwoFactorSetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
  verified: boolean;
}

// Account Recovery Types
export interface RecoveryOptions {
  email: string;
  phone?: string;
  backupCodes: string[];
  securityQuestions?: {
    question: string;
    answer: string;
  }[];
}

// Audit Log Types
export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  resource: string;
  userId: string;
  ipAddress: string;
  userAgent: string;
  success: boolean;
  details?: Record<string, any>;
}

// Settings State Types
export interface SettingsState {
  loading: boolean;
  saving: boolean;
  error: string | null;
  preferences: UserPreferences;
  privacySettings: PrivacySettings;
  securitySettings: SecuritySettings;
  cookiePreferences: CookiePreferences;
  complianceSettings: ComplianceSettings;
}

// Modal State Types
export interface ModalState {
  showPasswordChange: boolean;
  showTwoFactorSetup: boolean;
  showDeleteConfirm: boolean;
  showAccountDeleteConfirm: boolean;
  showCookiePreferences: boolean;
  showSelectiveDelete: {
    show: boolean;
    type: 'media' | 'old' | null;
  };
}

// Error Types
export interface SettingsError extends Error {
  errorCode: string;
  field?: string;
  details?: Record<string, any>;
}

export class ValidationErrorClass extends Error {
  constructor(
    message: string,
    public field: string,
    public errorCode: string = 'VALIDATION_ERROR'
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class SecurityError extends Error {
  constructor(
    message: string,
    public errorCode: string = 'SECURITY_ERROR',
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'SecurityError';
  }
}

// Utility Types
export type SettingsSection = 'privacy' | 'security' | 'data' | 'compliance' | 'general';
export type SecurityAction = 'password_change' | 'enable_2fa' | 'disable_2fa' | 'terminate_session' | 'delete_account';
export type DataAction = 'export' | 'import' | 'delete' | 'selective_delete';
export type ComplianceAction = 'accept_terms' | 'update_consent' | 'opt_out' | 'request_data';