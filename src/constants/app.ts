// Application Constants

// File Upload Limits
export const FILE_LIMITS = {
  maxSize: 5 * 1024 * 1024, // 5MB
  maxFiles: 10,
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  allowedAudioTypes: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm']
} as const;

// Session & Timeout Settings
export const SESSION = {
  defaultTimeout: 30, // minutes
  maxTimeout: 480,    // 8 hours
  minTimeout: 5,      // 5 minutes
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

// Pagination
export const PAGINATION = {
  defaultPageSize: 20,
  maxPageSize: 100,
  minPageSize: 5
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

// Intensity Scale
export const INTENSITY_SCALE = {
  min: 1,
  max: 10,
  default: 5,
  step: 1
} as const;

// Export Formats
export const EXPORT_FORMATS = {
  csv: 'CSV',
  json: 'JSON',
  pdf: 'PDF'
} as const;

// Import Validation
export const IMPORT_VALIDATION = {
  maxEntries: 10000,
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

// Form Validation
export const VALIDATION = {
  password: {
    minLength: 8,
    maxLength: 128,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true
  },
  notes: {
    maxLength: 2000
  },
  profile: {
    displayName: {
      minLength: 2,
      maxLength: 50
    },
    bio: {
      maxLength: 500
    }
  }
} as const;