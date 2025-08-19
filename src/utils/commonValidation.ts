/**
 * Common validation utilities shared across the application
 * Extracted from various components to reduce code duplication
 */

import { VALIDATION_LIMITS } from '../constants/uiValues'
import { VALIDATION_PATTERNS, FIELD_LIMITS, VALIDATION_ERRORS } from '../constants/validationConstants'

// Use centralized validation patterns
const EMAIL_REGEX = VALIDATION_PATTERNS.EMAIL

// Password strength validation (using centralized patterns)
const PASSWORD_STRENGTH_REGEX = {
  hasUpperCase: VALIDATION_PATTERNS.PASSWORD_UPPERCASE,
  hasLowerCase: VALIDATION_PATTERNS.PASSWORD_LOWERCASE,
  hasNumbers: VALIDATION_PATTERNS.PASSWORD_NUMBERS,
  hasSpecialChar: VALIDATION_PATTERNS.PASSWORD_SPECIAL
}

/**
 * Validates email format
 */
export const validateEmail = (email: string): boolean => {
  return EMAIL_REGEX.test(email.trim())
}

/**
 * Validates password strength
 */
export const validatePassword = (password: string): {
  isValid: boolean
  errors: string[]
} => {
  const errors: string[] = []
  
  if (password.length < VALIDATION_LIMITS.PASSWORD_MIN_LENGTH) {
    errors.push(`Password must be at least ${VALIDATION_LIMITS.PASSWORD_MIN_LENGTH} characters long`)
  }
  
  if (!PASSWORD_STRENGTH_REGEX.hasUpperCase.test(password)) {
    errors.push('Password must contain at least one uppercase letter')
  }
  
  if (!PASSWORD_STRENGTH_REGEX.hasLowerCase.test(password)) {
    errors.push('Password must contain at least one lowercase letter')
  }
  
  if (!PASSWORD_STRENGTH_REGEX.hasNumbers.test(password)) {
    errors.push('Password must contain at least one number')
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Validates display name length and format
 */
export const validateDisplayName = (name: string): {
  isValid: boolean
  error?: string
} => {
  const trimmedName = name.trim()
  
  if (trimmedName.length < VALIDATION_LIMITS.DISPLAY_NAME_MIN) {
    return {
      isValid: false,
      error: `Display name must be at least ${VALIDATION_LIMITS.DISPLAY_NAME_MIN} characters long`
    }
  }
  
  if (trimmedName.length > VALIDATION_LIMITS.DISPLAY_NAME_MAX) {
    return {
      isValid: false,
      error: `Display name must be no more than ${VALIDATION_LIMITS.DISPLAY_NAME_MAX} characters long`
    }
  }
  
  return { isValid: true }
}

/**
 * Validates required field
 */
export const validateRequired = (value: string, fieldName: string): {
  isValid: boolean
  error?: string
} => {
  if (!value || value.trim().length === 0) {
    return {
      isValid: false,
      error: `${fieldName} is required`
    }
  }
  
  return { isValid: true }
}

/**
 * Validates numeric input within range
 */
export const validateNumericRange = (
  value: number,
  min: number,
  max: number,
  fieldName: string
): {
  isValid: boolean
  error?: string
} => {
  if (isNaN(value)) {
    return {
      isValid: false,
      error: `${fieldName} must be a valid number`
    }
  }
  
  if (value < min || value > max) {
    return {
      isValid: false,
      error: `${fieldName} must be between ${min} and ${max}`
    }
  }
  
  return { isValid: true }
}

/**
 * Validates file size and type
 */
export const validateFile = (
  file: File,
  maxSizeBytes: number,
  allowedTypes: string[]
): {
  isValid: boolean
  error?: string
} => {
  if (file.size > maxSizeBytes) {
    const maxSizeMB = Math.round(maxSizeBytes / (1024 * 1024))
    return {
      isValid: false,
      error: `File size must be less than ${maxSizeMB}MB`
    }
  }
  
  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`
    }
  }
  
  return { isValid: true }
}

/**
 * Combines multiple validation results
 */
export const combineValidationResults = (
  ...results: Array<{ isValid: boolean; error?: string }>
): {
  isValid: boolean
  errors: string[]
} => {
  const errors = results
    .filter(result => !result.isValid && result.error)
    .map(result => result.error!)
  
  return {
    isValid: errors.length === 0,
    errors
  }
}