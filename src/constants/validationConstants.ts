/**
 * Centralized validation constants to eliminate duplication across the codebase
 * These constants are used by validation utilities, forms, and components
 */

// Field length limits
export const FIELD_LIMITS = {
  // Display name
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 50,
  
  // Password
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
  
  // Notes and descriptions
  NOTES_MAX: 2000,
  BIO_MAX: 500,
  DESCRIPTION_MAX: 1000,
  
  // Email and general text
  EMAIL_MAX: 255,
  TITLE_MAX: 100,
  
  // Short text fields
  TAG_MIN: 1,
  TAG_MAX: 50,
  
  // Long text fields
  FEEDBACK_MIN: 20,
  FEEDBACK_MAX: 2000,
  
  // Search and filter
  SEARCH_MIN: 1,
  SEARCH_MAX: 100
} as const;

// Numeric ranges
export const NUMERIC_RANGES = {
  // Mood intensity scale
  INTENSITY_MIN: 1,
  INTENSITY_MAX: 10,
  INTENSITY_DEFAULT: 5,
  
  // Rating scales
  RATING_MIN: 1,
  RATING_MAX: 5,
  
  // Age limits
  AGE_MIN: 0,
  AGE_MAX: 120,
  
  // Session timeouts (minutes)
  SESSION_MIN: 5,
  SESSION_MAX: 480,
  SESSION_DEFAULT: 30,
  
  // Pagination
  PAGE_SIZE_MIN: 5,
  PAGE_SIZE_MAX: 100,
  PAGE_SIZE_DEFAULT: 20,
  
  // File limits
  FILE_SIZE_MAX: 5 * 1024 * 1024, // 5MB
  FILE_COUNT_MAX: 10,
  
  // UI limits
  NOTIFICATION_MAX: 20,
  UNREAD_COUNT_MAX: 99,
  IMPORT_ENTRIES_MAX: 10000
} as const;

// Validation patterns
export const VALIDATION_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PASSWORD_UPPERCASE: /[A-Z]/,
  PASSWORD_LOWERCASE: /[a-z]/,
  PASSWORD_NUMBERS: /\d/,
  PASSWORD_SPECIAL: /[!@#$%^&*(),.?":{}|<>]/,
  PHONE: /^[\+]?[1-9][\d]{0,15}$/,
  URL: /^https?:\/\/.+/,
  ALPHANUMERIC: /^[a-zA-Z0-9]+$/,
  SLUG: /^[a-z0-9-]+$/
} as const;

// Password requirements
export const PASSWORD_REQUIREMENTS = {
  minLength: FIELD_LIMITS.PASSWORD_MIN,
  maxLength: FIELD_LIMITS.PASSWORD_MAX,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  patterns: {
    uppercase: VALIDATION_PATTERNS.PASSWORD_UPPERCASE,
    lowercase: VALIDATION_PATTERNS.PASSWORD_LOWERCASE,
    numbers: VALIDATION_PATTERNS.PASSWORD_NUMBERS,
    special: VALIDATION_PATTERNS.PASSWORD_SPECIAL
  }
} as const;

// File validation
export const FILE_VALIDATION = {
  maxSize: NUMERIC_RANGES.FILE_SIZE_MAX,
  maxFiles: NUMERIC_RANGES.FILE_COUNT_MAX,
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  allowedAudioTypes: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'],
  allowedDocumentTypes: ['application/pdf', 'text/plain', 'text/csv']
} as const;

// Intensity range for mood tracking
export const INTENSITY_RANGE = {
  min: NUMERIC_RANGES.INTENSITY_MIN,
  max: NUMERIC_RANGES.INTENSITY_MAX,
  default: NUMERIC_RANGES.INTENSITY_DEFAULT,
  step: 1
} as const;

// Common validation error messages
export const VALIDATION_ERRORS = {
  REQUIRED: 'This field is required',
  EMAIL_INVALID: 'Please enter a valid email address',
  PASSWORD_TOO_SHORT: `Password must be at least ${FIELD_LIMITS.PASSWORD_MIN} characters`,
  PASSWORD_TOO_LONG: `Password must not exceed ${FIELD_LIMITS.PASSWORD_MAX} characters`,
  PASSWORD_WEAK: 'Password must contain uppercase, lowercase, numbers, and special characters',
  DISPLAY_NAME_TOO_SHORT: `Display name must be at least ${FIELD_LIMITS.DISPLAY_NAME_MIN} characters`,
  DISPLAY_NAME_TOO_LONG: `Display name must not exceed ${FIELD_LIMITS.DISPLAY_NAME_MAX} characters`,
  NOTES_TOO_LONG: `Notes must not exceed ${FIELD_LIMITS.NOTES_MAX} characters`,
  FILE_TOO_LARGE: `File size must not exceed ${NUMERIC_RANGES.FILE_SIZE_MAX / (1024 * 1024)}MB`,
  FILE_TYPE_INVALID: 'File type is not supported',
  NUMERIC_INVALID: 'Please enter a valid number',
  RANGE_INVALID: (min: number, max: number) => `Value must be between ${min} and ${max}`,
  LENGTH_INVALID: (min: number, max: number) => `Length must be between ${min} and ${max} characters`
} as const;