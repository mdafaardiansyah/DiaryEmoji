// Application Constants

import { FILE_VALIDATION, NUMERIC_RANGES, PASSWORD_REQUIREMENTS, FIELD_LIMITS } from './validationConstants';

// File Upload Limits (using centralized constants)
export const FILE_LIMITS = {
  maxSize: FILE_VALIDATION.maxSize,
  maxFiles: FILE_VALIDATION.maxFiles,
  allowedImageTypes: FILE_VALIDATION.allowedImageTypes,
  allowedAudioTypes: FILE_VALIDATION.allowedAudioTypes
} as const;

// Session & Timeout Settings (using centralized constants)
export const SESSION = {
  defaultTimeout: NUMERIC_RANGES.SESSION_DEFAULT, // minutes
  maxTimeout: NUMERIC_RANGES.SESSION_MAX,    // 8 hours
  minTimeout: NUMERIC_RANGES.SESSION_MIN,      // 5 minutes
  refreshThreshold: 5 // minutes before expiry
} as const;

// Data Retention Periods
export const DATA_RETENTION = {
  periods: {
    '3months': '3 months',
    '6months': '6 months',
    '1year': '1 year',
    '2years': '2 years',
    'forever': 'Forever'
  },
  defaultPeriod: '1year'
} as const;

// Pagination (using centralized constants)
export const PAGINATION = {
  defaultPageSize: NUMERIC_RANGES.PAGE_SIZE_DEFAULT,
  maxPageSize: NUMERIC_RANGES.PAGE_SIZE_MAX,
  minPageSize: NUMERIC_RANGES.PAGE_SIZE_MIN
} as const;

// Chart Configuration
export const CHART_CONFIG = {
  defaultHeight: 300,
  colors: {
    primary: '#A8DADC',
    secondary: '#E9C46A',
    tertiary: '#F1C40F',
    quaternary: '#2ECC71'
  },
  animation: {
    duration: 750,
    easing: 'easeInOutQuart'
  }
} as const;

// Intensity Scale (using centralized constants)
export const INTENSITY_SCALE = {
  min: NUMERIC_RANGES.INTENSITY_MIN,
  max: NUMERIC_RANGES.INTENSITY_MAX,
  default: NUMERIC_RANGES.INTENSITY_DEFAULT,
  step: 1
} as const;

// Export Formats
export const EXPORT_FORMATS = {
  csv: 'CSV',
  json: 'JSON',
  pdf: 'PDF'
} as const;

// Import Validation (using centralized constants)
export const IMPORT_VALIDATION = {
  maxEntries: NUMERIC_RANGES.IMPORT_ENTRIES_MAX,
  requiredHeaders: ['date', 'emotion', 'intensity', 'notes'],
  dateFormats: ['YYYY-MM-DD', 'MM/DD/YYYY', 'DD/MM/YYYY']
} as const;

// Notification Types
export const NOTIFICATION_TYPES = {
  success: 'success',
  error: 'error',
  warning: 'warning',
  info: 'info'
} as const;

// Modal Sizes
export const MODAL_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-full'
} as const;

// Loading States
export const LOADING_STATES = {
  idle: 'idle',
  loading: 'loading',
  success: 'success',
  error: 'error'
} as const;

// API Endpoints (relative paths)
export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
    profile: '/auth/profile'
  },
  entries: {
    list: '/mood_entries',
    create: '/mood_entries',
    update: '/mood_entries',
    delete: '/mood_entries'
  },
  settings: {
    privacy: '/user_preferences',
    security: '/user_preferences',
    profile: '/profiles'
  },
  storage: {
    upload: '/storage/upload',
    delete: '/storage/delete'
  }
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  network: 'Network connection error. Please check your internet connection.',
  unauthorized: 'You are not authorized to perform this action.',
  forbidden: 'Access denied. Please contact support if this persists.',
  notFound: 'The requested resource was not found.',
  serverError: 'Server error occurred. Please try again later.',
  validation: 'Please check your input and try again.',
  fileSize: `File size exceeds ${FILE_LIMITS.maxSize / (1024 * 1024)}MB limit.`,
  fileType: 'File type not supported.',
  generic: 'An unexpected error occurred. Please try again.'
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  entrySaved: 'Mood entry saved successfully!',
  entryUpdated: 'Mood entry updated successfully!',
  entryDeleted: 'Mood entry deleted successfully!',
  settingsSaved: 'Settings saved successfully!',
  profileUpdated: 'Profile updated successfully!',
  passwordChanged: 'Password changed successfully!',
  dataExported: 'Data exported successfully!',
  dataImported: 'Data imported successfully!'
} as const;

// Form Validation (using centralized constants)
export const VALIDATION = {
  password: PASSWORD_REQUIREMENTS,
  notes: {
    maxLength: FIELD_LIMITS.NOTES_MAX
  },
  profile: {
    displayName: {
      minLength: FIELD_LIMITS.DISPLAY_NAME_MIN,
      maxLength: FIELD_LIMITS.DISPLAY_NAME_MAX
    },
    bio: {
      maxLength: FIELD_LIMITS.BIO_MAX
    }
  }
} as const;