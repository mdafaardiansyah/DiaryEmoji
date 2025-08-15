/**
 * Utility functions index - centralized exports for all utility modules
 */

// Error handling utilities
export {
  handleError,
  handleAsyncError,
  createApiError,
  isNetworkError,
  isAuthError,
  getUserFriendlyErrorMessage
} from './errorHandling'

// Loading state management
export {
  useLoadingState,
  LoadingStateManager,
  useLoadingStateManager,
  LOADING_KEYS
} from './loadingStates'
export type { LoadingKey } from './loadingStates'

// Supabase helpers
export {
  SupabaseQueryBuilder,
  moodEntriesQuery,
  profilesQuery,
  mediaQuery,
  uploadFile,
  deleteFile,
  getSignedUrl,
  authHelpers,
  createRealtimeSubscription,
  batchOperations
} from './supabaseHelpers'

// Form validation
export {
  validators,
  validateField,
  validateSchema,
  commonSchemas,
  useFormValidation,
  fileValidators
} from './validation'
export * from './commonValidation'
export type {
  ValidationResult,
  ValidationRule,
  ValidationSchema
} from './validation'

// Data transformations
export {
  dateUtils,
  moodDataTransforms,
  chartDataTransforms,
  textUtils,
  arrayUtils
} from './dataTransforms'

// Re-export existing utils for backward compatibility
// Note: No legacy utils file exists

// Common helper utilities
export * from './commonHelpers'

// Utility function for combining class names
export const cn = (...classes: (string | undefined | null | false)[]): string => {
  return classes.filter(Boolean).join(' ')
}