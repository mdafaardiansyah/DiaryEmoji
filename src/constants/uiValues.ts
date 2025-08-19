/**
 * UI-related constants and magic numbers extracted from components
 * for better maintainability and consistency
 */

import { FIELD_LIMITS, NUMERIC_RANGES } from './validationConstants';

// Component dimensions
export const COMPONENT_SIZES = {
  // Avatar sizes
  AVATAR: {
    SM: 'w-8 h-8',
    MD: 'w-10 h-10',
    LG: 'w-16 h-16'
  },
  
  // Button heights
  BUTTON: {
    SM: 'h-9',
    DEFAULT: 'h-10',
    LG: 'h-11'
  },
  
  // Input heights
  INPUT: {
    DEFAULT: 'h-10',
    LG: 'h-11'
  },
  
  // Icon sizes
  ICON: {
    XS: 'w-3 h-3',
    SM: 'w-4 h-4',
    MD: 'w-5 h-5',
    LG: 'w-8 h-8',
    XL: 'w-12 h-12',
    XXL: 'w-16 h-16'
  }
} as const

// Z-index layers
export const Z_INDEX = {
  DROPDOWN: 50,
  MODAL: 50,
  NOTIFICATION: 50,
  TOOLTIP: 60
} as const

// Animation durations
export const ANIMATION = {
  FAST: 150,
  DEFAULT: 200,
  SLOW: 300
} as const

// Layout constraints
export const LAYOUT = {
  MAX_WIDTH: {
    SM: 'max-w-md',
    MD: 'max-w-2xl',
    LG: 'max-w-4xl',
    FULL: 'max-w-full'
  },
  
  MAX_HEIGHT: {
    MODAL: 'max-h-[90vh]',
    DROPDOWN: 'max-h-96',
    SCROLL_AREA: 'max-h-80'
  },
  
  PADDING: {
    SM: 'p-2',
    MD: 'p-4',
    LG: 'p-6'
  }
} as const

// Form validation limits (using centralized constants)
export const VALIDATION_LIMITS = {
  PASSWORD_MIN_LENGTH: FIELD_LIMITS.PASSWORD_MIN,
  DISPLAY_NAME_MIN: FIELD_LIMITS.DISPLAY_NAME_MIN,
  DISPLAY_NAME_MAX: FIELD_LIMITS.DISPLAY_NAME_MAX,
  SESSION_TIMEOUT_DEFAULT: NUMERIC_RANGES.SESSION_DEFAULT,
  NOTIFICATION_LIMIT: NUMERIC_RANGES.NOTIFICATION_MAX,
  UNREAD_COUNT_MAX: NUMERIC_RANGES.UNREAD_COUNT_MAX
} as const

// Loading and error states
export const UI_STATES = {
  LOADING_SPINNER: 'animate-spin rounded-full border-b-2',
  SKELETON_PULSE: 'animate-pulse rounded-md bg-gray-200 dark:bg-dark-bg-secondary',
  BACKDROP_BLUR: 'backdrop-blur-sm'
} as const

// Common class combinations
export const COMMON_CLASSES = {
  FOCUS_RING: 'focus:outline-none focus:ring-2 focus:ring-offset-2',
  HOVER_TRANSITION: 'transition-colors duration-200',
  BUTTON_TRANSITION: 'transition-colors',
  MODAL_BACKDROP: 'fixed inset-0 bg-black/50 backdrop-blur-sm',
  CARD_SHADOW: 'shadow-lg hover:shadow-md',
  BORDER_SUBTLE: 'border border-gray-200/50 dark:border-dark-border'
} as const