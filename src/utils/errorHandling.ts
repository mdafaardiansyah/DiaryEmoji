import { toast } from 'sonner'

/**
 * Enumeration of error types for consistent error categorization
 * across the application.
 */
export enum ErrorType {
  /** Form validation and input validation errors */
  VALIDATION = 'validation',
  /** Form validation and input validation errors (alias) */
  VALIDATION_ERROR = 'validation_error',
  /** Network connectivity and request errors */
  NETWORK = 'network',
  /** Network connectivity and request errors (alias) */
  NETWORK_ERROR = 'network_error',
  /** Database and data persistence errors */
  DATABASE_ERROR = 'database_error',
  /** Authentication and authorization errors */
  AUTHENTICATION = 'authentication',
  /** Authentication errors (alias) */
  AUTH = 'auth',
  /** Permission denied and access control errors */
  AUTHORIZATION = 'authorization',
  /** Permission errors (alias) */
  PERMISSION = 'permission',
  /** Resource not found errors */
  NOT_FOUND = 'not_found',
  /** Rate limiting errors */
  RATE_LIMIT = 'rate_limit',
  /** Server-side errors (5xx status codes) */
  SERVER = 'server',
  /** Client-side errors (4xx status codes) */
  CLIENT = 'client',
  /** API-related errors */
  API = 'api',
  /** Storage-related errors */
  STORAGE_ERROR = 'storage_error',
  /** Unclassified or unexpected errors */
  UNKNOWN = 'unknown'
}

/**
 * Custom error class that provides structured error information
 * with type categorization, status codes, and contextual data.
 * 
 * @example
 * ```typescript
 * throw new AppError(
 *   'User not found',
 *   ErrorType.NOT_FOUND,
 *   404,
 *   { userId: '123' }
 * )
 * ```
 */
export class AppError extends Error {
  /** The categorized type of error */
  public readonly type: ErrorType
  public readonly code?: string
  /** HTTP status code associated with the error */
  public readonly statusCode?: number
  /** Additional context data for debugging */
  public readonly context?: Record<string, any>
  /** Timestamp when the error was created */
  public readonly timestamp: Date

  /**
   * Creates a new AppError instance
   * 
   * @param message - Human-readable error message
   * @param type - Categorized error type for handling
   * @param code - Error code for programmatic handling
   * @param statusCode - HTTP status code if applicable
   * @param context - Additional debugging context
   */
  constructor(
    message: string,
    type: ErrorType = ErrorType.UNKNOWN,
    code?: string,
    statusCode?: number,
    context?: Record<string, any>
  ) {
    super(message)
    this.name = 'AppError'
    this.type = type
    this.code = code
    this.statusCode = statusCode
    this.context = context
    this.timestamp = new Date()

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError)
    }
  }

  /**
   * Convert error to a plain object for logging
   */
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      type: this.type,
      code: this.code,
      statusCode: this.statusCode,
      context: this.context,
      timestamp: this.timestamp.toISOString(),
      stack: this.stack
    }
  }
}

/**
 * Error handler configuration
 */
export interface ErrorHandlerConfig {
  customMessage?: string;
  showToast?: boolean;
  logError?: boolean;
  retryCount?: number;
  retryDelay?: number;
  context?: Record<string, any>;
  [key: string]: any;
}

/**
 * Default error messages for different error types
 */
const DEFAULT_ERROR_MESSAGES: Record<ErrorType, string> = {
  [ErrorType.VALIDATION]: 'Please check your input and try again.',
  [ErrorType.VALIDATION_ERROR]: 'Validation failed. Please check your input.',
  [ErrorType.NETWORK]: 'Network error occurred. Please check your connection.',
  [ErrorType.NETWORK_ERROR]: 'Network error occurred. Please check your connection.',
  [ErrorType.DATABASE_ERROR]: 'A database error occurred. Please try again.',
  [ErrorType.AUTHENTICATION]: 'Please log in to continue.',
  [ErrorType.AUTH]: 'Authentication failed. Please log in again.',
  [ErrorType.AUTHORIZATION]: 'You do not have permission to perform this action.',
  [ErrorType.PERMISSION]: 'Permission denied. You do not have access to this resource.',
  [ErrorType.NOT_FOUND]: 'The requested resource was not found.',
  [ErrorType.RATE_LIMIT]: 'Too many requests. Please try again later.',
  [ErrorType.SERVER]: 'A server error occurred. Please try again.',
  [ErrorType.CLIENT]: 'A client error occurred. Please check your request.',
  [ErrorType.API]: 'An API error occurred. Please try again.',
  [ErrorType.STORAGE_ERROR]: 'A storage error occurred. Please try again.',
  [ErrorType.UNKNOWN]: 'An unexpected error occurred. Please try again.'
}

/**
 * Parses any error type into a structured AppError instance.
 * Handles Supabase errors, network errors, and generic JavaScript errors.
 * 
 * @param error - The error to parse (can be any type)
 * @returns A structured AppError instance with appropriate categorization
 * 
 * @example
 * ```typescript
 * try {
 *   await supabase.from('users').select('*')
 * } catch (error) {
 *   const appError = parseError(error)
 *   console.log(appError.type) // ErrorType.PERMISSION, etc.
 * }
 * ```
 */
export function parseError(error: unknown): AppError {
  // Already an AppError
  if (error instanceof AppError) {
    return error
  }

  // Standard Error
  if (error instanceof Error) {
    // Handle Supabase errors
    if ('code' in error && 'details' in error) {
      const supabaseError = error as any
      let type = ErrorType.UNKNOWN
      let statusCode: number | undefined

      // Map Supabase error codes to our error types
      switch (supabaseError.code) {
        case 'PGRST116':
        case '42501':
          type = ErrorType.PERMISSION
          statusCode = 403
          break
        case 'PGRST106':
          type = ErrorType.NOT_FOUND
          statusCode = 404
          break
        case '23505':
          type = ErrorType.VALIDATION
          statusCode = 409
          break
        case 'invalid_grant':
        case 'invalid_credentials':
          type = ErrorType.AUTH
          statusCode = 401
          break
        default:
          type = ErrorType.SERVER
          statusCode = 500
      }

      return new AppError(
        supabaseError.message || 'Database operation failed',
        type,
        supabaseError.code,
        statusCode,
        {
          details: supabaseError.details,
          hint: supabaseError.hint
        }
      )
    }

    // Network errors
    if (error.message.includes('fetch') || error.message.includes('network')) {
      return new AppError(
        'Network connection failed. Please check your internet connection.',
        ErrorType.NETWORK,
        undefined,
        0,
        { originalMessage: error.message }
      )
    }

    // Validation errors
    if (error.message.includes('validation') || error.message.includes('invalid')) {
      return new AppError(error.message, ErrorType.VALIDATION)
    }

    return new AppError(
      error.message,
      ErrorType.UNKNOWN,
      undefined,
      undefined,
      { originalError: error.name }
    )
  }

  // Supabase errors
  if (typeof error === 'object' && error !== null) {
    const supabaseError = error as any
    
    if (supabaseError.code) {
      const statusCode = supabaseError.status || supabaseError.statusCode
      
      // Authentication errors
      if (supabaseError.code === 'invalid_credentials' || statusCode === 401) {
        return new AppError(
          supabaseError.message || 'Invalid credentials',
          ErrorType.AUTH,
          supabaseError.code,
          statusCode
        )
      }

      // Authorization errors
      if (statusCode === 403) {
        return new AppError(
          supabaseError.message || 'Access denied',
          ErrorType.PERMISSION,
          supabaseError.code,
          statusCode
        )
      }

      // Not found errors
      if (statusCode === 404) {
        return new AppError(
          supabaseError.message || 'Resource not found',
          ErrorType.NOT_FOUND,
          supabaseError.code,
          statusCode
        )
      }

      // Server errors
      if (statusCode >= 500) {
        return new AppError(
          supabaseError.message || 'Server error',
          ErrorType.SERVER,
          supabaseError.code,
          statusCode
        )
      }

      // Client errors
      if (statusCode >= 400) {
        return new AppError(
          supabaseError.message || 'Client error',
          ErrorType.CLIENT,
          supabaseError.code,
          statusCode
        )
      }

      return new AppError(
        supabaseError.message || 'Unknown error',
        ErrorType.UNKNOWN,
        supabaseError.code,
        statusCode
      )
    }
  }

  // String errors
  if (typeof error === 'string') {
    return new AppError(error, ErrorType.UNKNOWN)
  }

  // Unknown error type
  return new AppError(
    'An unexpected error occurred',
    ErrorType.UNKNOWN,
    undefined,
    undefined,
    { originalError: error }
  )
}

/**
 * Extracts a user-friendly error message from any error type.
 * 
 * @param error - The error to extract message from
 * @param fallback - Optional fallback message to use instead
 * @returns A human-readable error message
 * 
 * @example
 * ```typescript
 * try {
 *   await riskyOperation()
 * } catch (error) {
 *   const message = getErrorMessage(error)
 *   toast.error(message)
 * }
 * ```
 */
export function getErrorMessage(error: unknown, fallback?: string): string {
  const appError = parseError(error)
  
  // Use custom message if provided
  if (fallback) {
    return fallback
  }

  // Use error message if it's user-friendly
  if (appError.message && !appError.message.includes('Error:') && appError.message.length < 100) {
    return appError.message
  }

  // Use default message for error type
  return DEFAULT_ERROR_MESSAGES[appError.type]
}

/**
 * Centralized error handling function that provides consistent error processing,
 * logging, and user feedback across the application.
 * 
 * @param error - The error to handle (can be any type)
 * @param config - Configuration options for error handling
 * @param config.customMessage - Override the error message shown to users
 * @param config.showToast - Whether to show a toast notification (default: true)
 * @param config.logError - Whether to log the error to console (default: true)
 * @param config.throwError - Whether to re-throw the error after handling (default: false)
 * @returns A structured AppError instance
 * 
 * @example
 * ```typescript
 * try {
 *   await saveUserData(data)
 * } catch (error) {
 *   handleError(error, {
 *     customMessage: 'Failed to save user data',
 *     showToast: true,
 *     logError: true
 *   })
 * }
 * ```
 */
export function handleError(
  error: unknown,
  config: ErrorHandlerConfig = {}
): AppError {
  const {
    showToast = true,
    logError = true,
    throwError = false,
    customMessage
  } = config

  const appError = parseError(error)
  const userMessage = getErrorMessage(error, customMessage)

  // Log error for debugging
  if (logError) {
    console.error('Application Error:', appError.toJSON())
  }

  // Show user-friendly toast notification
  if (showToast) {
    toast.error(userMessage)
  }

  // Re-throw if requested
  if (throwError) {
    throw appError
  }

  return appError
}

/**
 * Check if error is a network-related error
 */
export function isNetworkError(error: unknown): boolean {
  const appError = parseError(error)
  return appError.type === ErrorType.NETWORK
}

/**
 * Check if error is an authentication-related error
 */
export function isAuthError(error: unknown): boolean {
  const appError = parseError(error)
  return appError.type === ErrorType.AUTH
}

/**
 * Get user-friendly error message (alias for getErrorMessage)
 */
export function getUserFriendlyErrorMessage(error: unknown, fallback?: string): string {
  return getErrorMessage(error, fallback)
}

/**
 * Handles asynchronous operations with built-in error handling and retry logic.
 * Automatically catches errors and applies consistent error handling patterns.
 * 
 * @param promise - The promise to handle
 * @param config - Configuration options for error handling
 * @returns A tuple containing [result, error] where one will be null
 * 
 * @example
 * ```typescript
 * const [result, error] = await handleAsyncError(
 *   fetchUserData(userId),
 *   {
 *     customMessage: 'Failed to load user data'
 *   }
 * )
 * 
 * if (error) {
 *   // Handle error case
 *   return
 * }
 * 
 * // Use result
 * console.log(result)
 * ```
 */
export async function handleAsyncError<T>(
  promise: Promise<T>,
  config?: ErrorHandlerConfig
): Promise<[T | null, AppError | null]> {
  try {
    const result = await promise
    return [result, null]
  } catch (error) {
    const appError = handleError(error, { ...config, throwError: false })
    return [null, appError]
  }
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      if (attempt === maxRetries) {
        throw lastError
      }

      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }

  throw lastError!
}

/**
 * Validation error helpers
 */
export class ValidationError extends AppError {
  public readonly field?: string
  public readonly fields?: Record<string, string>

  constructor(message: string, field?: string, fields?: Record<string, string>) {
    super(message, ErrorType.VALIDATION)
    this.field = field
    this.fields = fields
  }
}

/**
 * Create validation error for a specific field
 */
export function createFieldError(field: string, message: string): ValidationError {
  return new ValidationError(message, field)
}

/**
 * Create validation error for multiple fields
 */
export function createFieldsError(fields: Record<string, string>): ValidationError {
  const message = Object.values(fields).join(', ')
  return new ValidationError(message, undefined, fields)
}

/**
 * Create API error from error details
 */
export function createApiError(message: string, code?: string, originalError?: any): AppError {
  return new AppError(
    message,
    ErrorType.API,
    code,
    undefined,
    { originalError }
  )
}

/**
 * Error boundary error handler
 */
export function handleBoundaryError(error: Error, errorInfo: React.ErrorInfo) {
  const appError = new AppError(
    error.message,
    ErrorType.CLIENT,
    'REACT_ERROR',
    undefined,
    {
      componentStack: errorInfo.componentStack,
      errorBoundary: true
    }
  )

  console.error('React Error Boundary:', appError.toJSON())

  // In production, send to error reporting service
  if (process.env.NODE_ENV === 'production') {
    // Example: sendErrorToService(appError)
  }

  return appError
}