/**
 * Form validation utilities for consistent validation across the application
 */

/**
 * Validation result interface
 */
export interface ValidationResult {
  isValid: boolean
  errors: Record<string, string>
}

/**
 * Validation rule interface
 */
export interface ValidationRule {
  required?: boolean
  minLength?: number
  maxLength?: number
  pattern?: RegExp
  custom?: (value: any, data?: Record<string, any>) => string | null
  email?: boolean
  url?: boolean
  numeric?: boolean
  min?: number
  max?: number
}

/**
 * Validation schema interface
 */
export type ValidationSchema = Record<string, ValidationRule>

/**
 * Core validation functions
 */
export const validators = {
  /**
   * Check if value is required and not empty
   */
  required: (value: any): string | null => {
    if (value === null || value === undefined || value === '') {
      return 'This field is required'
    }
    return null
  },

  /**
   * Check minimum length
   */
  minLength: (value: string, min: number): string | null => {
    if (value && value.length < min) {
      return `Must be at least ${min} characters long`
    }
    return null
  },

  /**
   * Check maximum length
   */
  maxLength: (value: string, max: number): string | null => {
    if (value && value.length > max) {
      return `Must be no more than ${max} characters long`
    }
    return null
  },

  /**
   * Check pattern match
   */
  pattern: (value: string, pattern: RegExp): string | null => {
    if (value && !pattern.test(value)) {
      return 'Invalid format'
    }
    return null
  },

  /**
   * Validate email format
   */
  email: (value: string): string | null => {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (value && !emailPattern.test(value)) {
      return 'Please enter a valid email address'
    }
    return null
  },

  /**
   * Validate URL format
   */
  url: (value: string): string | null => {
    try {
      if (value) {
        new URL(value)
      }
      return null
    } catch {
      return 'Please enter a valid URL'
    }
  },

  /**
   * Validate numeric value
   */
  numeric: (value: any): string | null => {
    if (value !== '' && value !== null && value !== undefined && isNaN(Number(value))) {
      return 'Must be a valid number'
    }
    return null
  },

  /**
   * Check minimum numeric value
   */
  min: (value: number, min: number): string | null => {
    if (value !== null && value !== undefined && value < min) {
      return `Must be at least ${min}`
    }
    return null
  },

  /**
   * Check maximum numeric value
   */
  max: (value: number, max: number): string | null => {
    if (value !== null && value !== undefined && value > max) {
      return `Must be no more than ${max}`
    }
    return null
  }
}

/**
 * Validate a single field against a rule
 */
export const validateField = (value: any, rule: ValidationRule): string | null => {
  // Required validation
  if (rule.required) {
    const error = validators.required(value)
    if (error) return error
  }

  // Skip other validations if value is empty and not required
  if (!rule.required && (value === '' || value === null || value === undefined)) {
    return null
  }

  // String validations
  if (typeof value === 'string') {
    if (rule.minLength) {
      const error = validators.minLength(value, rule.minLength)
      if (error) return error
    }

    if (rule.maxLength) {
      const error = validators.maxLength(value, rule.maxLength)
      if (error) return error
    }

    if (rule.pattern) {
      const error = validators.pattern(value, rule.pattern)
      if (error) return error
    }

    if (rule.email) {
      const error = validators.email(value)
      if (error) return error
    }

    if (rule.url) {
      const error = validators.url(value)
      if (error) return error
    }
  }

  // Numeric validations
  if (rule.numeric) {
    const error = validators.numeric(value)
    if (error) return error
  }

  const numValue = Number(value)
  if (!isNaN(numValue)) {
    if (rule.min !== undefined) {
      const error = validators.min(numValue, rule.min)
      if (error) return error
    }

    if (rule.max !== undefined) {
      const error = validators.max(numValue, rule.max)
      if (error) return error
    }
  }

  // Custom validation
  if (rule.custom) {
    const error = rule.custom(value)
    if (error) return error
  }

  return null
}

/**
 * Validate an object against a schema
 */
export const validateSchema = (data: Record<string, any>, schema: ValidationSchema): ValidationResult => {
  const errors: Record<string, string> = {}

  Object.entries(schema).forEach(([field, rule]) => {
    const error = validateField(data[field], rule)
    if (error) {
      errors[field] = error
    }
  })

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  }
}

/**
 * Common validation schemas
 */
export const commonSchemas = {
  /**
   * User profile validation schema
   */
  userProfile: {
    displayName: {
      required: true,
      minLength: 2,
      maxLength: 50,
      pattern: /^[a-zA-Z0-9\s._-]+$/
    },
    email: {
      required: true,
      email: true,
      maxLength: 255
    },
    bio: {
      maxLength: 500
    }
  } as ValidationSchema,

  /**
   * Password validation schema
   */
  password: {
    currentPassword: {
      required: true,
      minLength: 1
    },
    newPassword: {
      required: true,
      minLength: 8,
      pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      custom: (value: string) => {
        if (!value) return null
        if (!/(?=.*[a-z])/.test(value)) return 'Must contain at least one lowercase letter'
        if (!/(?=.*[A-Z])/.test(value)) return 'Must contain at least one uppercase letter'
        if (!/(?=.*\d)/.test(value)) return 'Must contain at least one number'
        if (!/(?=.*[@$!%*?&])/.test(value)) return 'Must contain at least one special character'
        return null
      }
    },
    confirmPassword: {
      required: true,
      custom: (value: string, data?: Record<string, any>) => {
        if (data && value !== data.newPassword) {
          return 'Passwords do not match'
        }
        return null
      }
    }
  } as ValidationSchema,

  /**
   * Mood entry validation schema
   */
  moodEntry: {
    emotion: {
      required: true
    },
    intensity: {
      required: true,
      numeric: true,
      min: 1,
      max: 5
    },
    notes: {
      maxLength: 1000
    },
    tags: {
      custom: (value: string[]) => {
        if (value && value.length > 10) {
          return 'Maximum 10 tags allowed'
        }
        return null
      }
    }
  } as ValidationSchema,

  /**
   * Support ticket validation schema
   */
  supportTicket: {
    subject: {
      required: true,
      minLength: 5,
      maxLength: 100
    },
    message: {
      required: true,
      minLength: 20,
      maxLength: 2000
    },
    category: {
      required: true
    },
    priority: {
      required: true
    }
  } as ValidationSchema
}

/**
 * React hook for form validation
 */
import { useState, useCallback } from 'react'

export const useFormValidation = (schema: ValidationSchema, initialData: Record<string, any> = {}) => {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const validateFieldByRule = useCallback((field: string, value: any): string | null => {
    const rule = schema[field]
    if (!rule) return null

    return validateField(value, rule)
  }, [schema])

  const validateForm = useCallback((data: Record<string, any>): ValidationResult => {
    const result = validateSchema(data, schema)
    setErrors(result.errors)
    return result
  }, [schema])

  const validateSingleField = useCallback((field: string, value: any, data?: Record<string, any>) => {
    const rule = schema[field]
    if (!rule) return

    let error: string | null = null
    
    // Handle custom validation that needs access to other form data
    if (rule.custom) {
      error = rule.custom(value, data)
    } else {
      error = validateFieldByRule(field, value)
    }

    setErrors(prev => ({
      ...prev,
      [field]: error || ''
    }))

    return error
  }, [schema, validateFieldByRule])

  const markFieldTouched = useCallback((field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }))
  }, [])

  const clearErrors = useCallback(() => {
    setErrors({})
    setTouched({})
  }, [])

  const getFieldError = useCallback((field: string): string | undefined => {
    return touched[field] ? errors[field] : undefined
  }, [errors, touched])

  return {
    errors,
    touched,
    validateForm,
    validateSingleField,
    markFieldTouched,
    clearErrors,
    getFieldError,
    hasErrors: Object.keys(errors).some(key => errors[key])
  }
}

/**
 * File validation utilities
 */
export const fileValidators = {
  /**
   * Validate file size
   */
  maxSize: (file: File, maxSizeInMB: number): string | null => {
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024
    if (file.size > maxSizeInBytes) {
      return `File size must be less than ${maxSizeInMB}MB`
    }
    return null
  },

  /**
   * Validate file type
   */
  allowedTypes: (file: File, allowedTypes: string[]): string | null => {
    if (!allowedTypes.includes(file.type)) {
      return `File type must be one of: ${allowedTypes.join(', ')}`
    }
    return null
  },

  /**
   * Validate image dimensions
   */
  imageDimensions: (file: File, maxWidth: number, maxHeight: number): Promise<string | null> => {
    return new Promise((resolve) => {
      if (!file.type.startsWith('image/')) {
        resolve(null)
        return
      }

      const img = new Image()
      img.onload = () => {
        if (img.width > maxWidth || img.height > maxHeight) {
          resolve(`Image dimensions must be no larger than ${maxWidth}x${maxHeight}px`)
        } else {
          resolve(null)
        }
      }
      img.onerror = () => resolve('Invalid image file')
      img.src = URL.createObjectURL(file)
    })
  }
}