import { supabase } from '../lib/supabase'
import { AppError, ErrorType } from '../utils/errorHandling'
import type { User } from '@supabase/supabase-js'

/**
 * Base service class providing common functionality for all services
 * Includes query optimization, caching, error handling, and user management
 */
export abstract class BaseService {
  protected cache = new Map<string, { data: any; timestamp: number; ttl: number }>()
  protected readonly defaultCacheTTL = 5 * 60 * 1000 // 5 minutes
  protected readonly serviceName: string

  constructor(serviceName?: string) {
    this.serviceName = serviceName || this.constructor.name
  }

  /**
   * Abstract method to get singleton instance - must be implemented by child classes
   */
  static getInstance(): BaseService {
    throw new Error('getInstance() must be implemented by child classes')
  }

  /**
   * Execute a query with optimization, caching, error handling, and retry logic
   * @param queryKey - Unique identifier for the query
   * @param queryFn - Function that executes the actual query
   * @param options - Configuration options for caching and optimization
   */
  protected async executeQuery<T>(
    queryKey: string,
    queryFn: () => Promise<T>,
    options: {
      useCache?: boolean
      cacheKey?: string
      cacheTTL?: number
      signal?: AbortSignal
      cache?: boolean // Alias for useCache for backward compatibility
      retryCount?: number
      retryDelay?: number
      retryCondition?: (error: Error) => boolean
    } = {}
  ): Promise<T> {
    const {
      useCache = options.cache || false,
      cacheKey = queryKey,
      cacheTTL = this.defaultCacheTTL,
      signal,
      retryCount = 0,
      retryDelay = 1000,
      retryCondition = (error) => this.isRetryableError(error)
    } = options

    // Check cache first if enabled
    if (useCache) {
      const cached = this.getCacheEntry(cacheKey)
      if (cached) {
        return cached as T
      }
    }

    let lastError: Error
    const maxAttempts = retryCount + 1

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        // Check if request was aborted
        if (signal?.aborted) {
          throw new AppError(
            'Request was aborted',
            ErrorType.NETWORK_ERROR,
            'AbortError',
            408
          )
        }

        const result = await queryFn()

        // Cache the result if caching is enabled
        if (useCache && result !== null && result !== undefined) {
          this.setCacheEntry(cacheKey, result, cacheTTL)
        }

        return result
      } catch (error) {
        lastError = error as Error

        // Handle abort errors immediately
        if (signal?.aborted || lastError.name === 'AbortError') {
          throw new AppError(
            'Request was aborted',
            ErrorType.NETWORK_ERROR,
            'AbortError',
            408
          )
        }

        // Don't retry on the last attempt or if error is not retryable
        if (attempt === maxAttempts || !retryCondition(lastError)) {
          break
        }

        // Wait before retrying with exponential backoff
        await this.delay(retryDelay * Math.pow(2, attempt - 1))
      }
    }

    // Re-throw AppError instances
    if (lastError instanceof AppError) {
      throw lastError
    }

    // Wrap other errors with service context
    throw new AppError(
      `${this.serviceName} query failed after ${maxAttempts} attempts: ${lastError.message}`,
      ErrorType.UNKNOWN,
      lastError.name,
      500,
      { originalError: lastError, queryKey, service: this.serviceName, attempts: maxAttempts }
    )
  }

  /**
   * Get current user with error handling
   */
  protected async getCurrentUser(): Promise<User | null> {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error) {
      throw new AppError(
        `Failed to get current user: ${error.message}`,
        ErrorType.AUTHENTICATION,
        error.name,
        401,
        { originalError: error, service: this.serviceName }
      )
    }
    return user
  }

  /**
   * Validate required parameters
   */
  protected validateRequired(params: Record<string, any>, operation: string): void {
    const missing = Object.entries(params)
      .filter(([_, value]) => value === undefined || value === null || value === '')
      .map(([key]) => key)

    if (missing.length > 0) {
      throw new AppError(
        `Missing required parameters for ${operation}: ${missing.join(', ')}`,
        ErrorType.VALIDATION_ERROR,
        'MISSING_PARAMETERS',
        400,
        { missing, operation, service: this.serviceName }
      )
    }
  }

  /**
   * Cache management methods
   */
  private getCacheEntry(key: string): any | null {
    const cached = this.cache.get(key)
    if (!cached) return null

    const isExpired = Date.now() - cached.timestamp > cached.ttl
    if (isExpired) {
      this.cache.delete(key)
      return null
    }

    return cached.data
  }

  private setCacheEntry(key: string, data: any, ttl: number = this.defaultCacheTTL): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    })
  }

  /**
   * Clear all cache entries for this service
   */
  protected clearCache(): void {
    this.cache.clear()
  }

  /**
   * Clear specific cache entry
   */
  protected clearCacheEntry(key: string): void {
    this.cache.delete(key)
  }

  /**
   * Get cache statistics
   */
  protected getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    }
  }

  /**
   * Execute Supabase query with standardized error handling
   */
  protected async executeSupabaseQuery<T>(
    queryKey: string,
    queryFn: () => Promise<{ data: T | null; error: any }>,
    options: {
      useCache?: boolean
      cacheKey?: string
      cacheTTL?: number
      signal?: AbortSignal
      allowNull?: boolean
    } = {}
  ): Promise<T | null> {
    const { allowNull = false } = options

    return this.executeQuery(
      queryKey,
      async () => {
        const { data, error } = await queryFn()

        if (error) {
          throw new AppError(
            `Database operation failed: ${error.message}`,
            ErrorType.DATABASE_ERROR,
            error.code,
            undefined,
            { originalError: error, service: this.serviceName }
          )
        }

        if (!allowNull && (data === null || data === undefined)) {
          throw new AppError(
            'No data returned from database',
            ErrorType.NOT_FOUND,
            'NO_DATA',
            404,
            { service: this.serviceName }
          )
        }

        return data
      },
      options
    )
  }

  /**
   * Validate file for upload operations
   */
  protected validateFile(
    file: File,
    options: {
      maxSizeBytes?: number
      allowedTypes?: string[]
      maxDurationSeconds?: number
    } = {}
  ): { isValid: boolean; error?: string } {
    const {
      maxSizeBytes = 10 * 1024 * 1024, // 10MB default
      allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/mp3', 'audio/wav'],
      maxDurationSeconds = 300 // 5 minutes default
    } = options

    // Check file size
    if (file.size > maxSizeBytes) {
      return {
        isValid: false,
        error: `File size exceeds ${Math.round(maxSizeBytes / (1024 * 1024))}MB limit`
      }
    }

    // Check file type
    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `File type ${file.type} is not supported`
      }
    }

    return { isValid: true }
  }

  /**
   * Generate unique file path for uploads
   */
  protected generateFilePath(
    userId: string,
    category: string,
    fileName: string
  ): string {
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    const fileExtension = fileName.split('.').pop() || ''
    const uniqueFileName = `${timestamp}_${randomString}.${fileExtension}`
    return `${userId}/${category}/${uniqueFileName}`
  }

  /**
   * Validate authentication state
   */
  protected async validateAuthentication(): Promise<{ userId: string; user: any }> {
    const user = await this.getCurrentUser()
    if (!user) {
      throw new AppError(
        'Authentication required',
        ErrorType.AUTHENTICATION,
        'UNAUTHENTICATED',
        401,
        { service: this.serviceName }
      )
    }
    return { userId: user.id, user }
  }

  /**
   * Determine if an error is retryable
   */
  private isRetryableError(error: Error): boolean {
    if (error instanceof AppError) {
      // Don't retry validation, authentication, or permission errors
      const nonRetryableTypes = [
        ErrorType.VALIDATION,
        ErrorType.VALIDATION_ERROR,
        ErrorType.AUTHENTICATION,
        ErrorType.AUTH,
        ErrorType.AUTHORIZATION,
        ErrorType.PERMISSION,
        ErrorType.NOT_FOUND
      ]
      return !nonRetryableTypes.includes(error.type)
    }

    // Retry network errors, timeouts, and temporary server errors
    const retryablePatterns = [
      /network/i,
      /timeout/i,
      /connection/i,
      /temporary/i,
      /rate.?limit/i
    ]

    return retryablePatterns.some(pattern => pattern.test(error.message))
  }

  /**
   * Delay execution for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Enhanced cache invalidation with pattern matching
   */
  protected invalidateCachePattern(pattern: string | RegExp): void {
    const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern
    const keysToDelete = Array.from(this.cache.keys()).filter(key => regex.test(key))
    keysToDelete.forEach(key => this.cache.delete(key))
  }

  /**
   * Batch cache operations for better performance
   */
  protected batchCacheSet(entries: Array<{ key: string; data: any; ttl?: number }>): void {
    entries.forEach(({ key, data, ttl = this.defaultCacheTTL }) => {
      this.setCacheEntry(key, data, ttl)
    })
  }
}