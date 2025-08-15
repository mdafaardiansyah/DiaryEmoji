/**
 * Supabase operation utilities for consistent database interactions
 */

import { supabase, executeOptimizedQuery, executeBatchQueries, queryCache } from '../lib/supabase'
import { handleError, createApiError, AppError, ErrorType } from './errorHandling'
import type { MoodEntry, UserProfile, MediaAttachment } from '../types'

/**
 * Enhanced Supabase query builder with caching and optimization
 */
export class SupabaseQueryBuilder<T> {
  constructor(private tableName: string) {}

  /**
   * Generate cache key for queries
   */
  private generateCacheKey(operation: string, params: any): string {
    return `${this.tableName}:${operation}:${JSON.stringify(params)}`
  }

  /**
   * Invalidate cache for this table
   */
  invalidateCache(pattern?: string): void {
    const cachePattern = pattern ? `${this.tableName}:${pattern}` : `${this.tableName}:`
    queryCache.invalidate(cachePattern)
  }

  /**
   * Select records with optional filtering and caching
   */
  async select(
    columns: string = '*',
    filters?: Record<string, any>,
    orderBy?: { column: string; ascending?: boolean },
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<T[]> {
    const { cache = true, cacheTTL, signal } = options
    const cacheKey = this.generateCacheKey('select', { columns, filters, orderBy })

    try {
      return await executeOptimizedQuery(
        cacheKey,
        async () => {
          let query = supabase.from(this.tableName).select(columns)

          // Apply filters
          if (filters) {
            Object.entries(filters).forEach(([key, value]) => {
              if (value !== undefined && value !== null) {
                query = query.eq(key, value)
              }
            })
          }

          // Apply ordering
          if (orderBy) {
            query = query.order(orderBy.column, { ascending: orderBy.ascending ?? true })
          }

          const { data, error } = await query

          if (error) {
            throw createApiError(error.message, error.code, error)
          }

          return (data as T[]) || []
        },
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      handleError(error, {
        customMessage: `${this.tableName} select operation failed`,
        showToast: true,
        logError: true
      })
      throw error
    }
  }

  /**
   * Insert a new record with cache invalidation
   */
  async insert(data: Partial<T>, signal?: AbortSignal): Promise<T> {
    try {
      const result = await executeOptimizedQuery(
        `${this.tableName}:insert:${Date.now()}`,
        async () => {
          const { data: result, error } = await supabase
            .from(this.tableName)
            .insert(data)
            .select()
            .single()

          if (error) {
            throw createApiError(error.message, error.code, error)
          }

          return result
        },
        { cache: false, signal }
      )

      // Invalidate related cache entries
      this.invalidateCache()
      
      return result
    } catch (error) {
      handleError(error, {
        customMessage: `${this.tableName} insert operation failed`,
        showToast: true,
        logError: true
      })
      throw error
    }
  }

  /**
   * Batch insert multiple records
   */
  async insertBatch(
    dataArray: Partial<T>[],
    options: {
      batchSize?: number
      signal?: AbortSignal
    } = {}
  ): Promise<T[]> {
    const { batchSize = 100, signal } = options
    
    try {
      const results: T[] = []
      
      for (let i = 0; i < dataArray.length; i += batchSize) {
        if (signal?.aborted) throw new Error('Operation aborted')
        
        const batch = dataArray.slice(i, i + batchSize)
        const { data, error } = await supabase
          .from(this.tableName)
          .insert(batch)
          .select()
        
        if (error) {
          throw createApiError(error.message, error.code, error)
        }
        
        results.push(...(data || []))
      }
      
      // Invalidate cache after batch insert
      this.invalidateCache()
      
      return results
    } catch (error) {
      handleError(error, {
        customMessage: `${this.tableName} batch insert operation failed`,
        showToast: true,
        logError: true
      })
      throw error
    }
  }

  /**
   * Update records with filtering and cache invalidation
   */
  async update(
    data: Partial<T>,
    filters: Record<string, any>,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<T[]> {
    const { signal } = options
    const cacheKey = this.generateCacheKey('update', { data, filters })

    try {
      const result = await executeOptimizedQuery(
        cacheKey,
        async () => {
          let query = supabase.from(this.tableName).update(data)

          // Apply filters
          Object.entries(filters).forEach(([key, value]) => {
            query = query.eq(key, value)
          })

          const { data: result, error } = await query.select()

          if (error) {
            throw createApiError(error.message, error.code, error)
          }

          return result || []
        },
        { cache: false, signal }
      )

      // Invalidate related cache entries
      this.invalidateCache()

      return result
    } catch (error) {
      handleError(error, {
        customMessage: `${this.tableName} update operation failed`,
        showToast: true,
        logError: true
      })
      throw error
    }
  }

  /**
   * Update multiple records in batch
   */
  async updateBatch(
    updates: Array<{ data: Partial<T>; filters: Record<string, any> }>,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<T[]> {
    const { signal } = options

    try {
      const queries = updates.map((update, index) => ({
        key: this.generateCacheKey('batchUpdate', { index, ...update }),
        fn: async () => {
          let query = supabase.from(this.tableName).update(update.data)

          // Apply filters
          Object.entries(update.filters).forEach(([key, value]) => {
            query = query.eq(key, value)
          })

          const { data, error } = await query.select()

          if (error) {
            throw createApiError(error.message, error.code, error)
          }

          return data || []
        },
        options: { cache: false }
      }))

      const results = await executeBatchQueries<T[]>(queries, {
        signal,
        concurrency: 5
      })

      // Invalidate related cache entries
      this.invalidateCache()

      // Flatten results array
      return results.flat()
    } catch (error) {
      handleError(error, {
        customMessage: `${this.tableName} batch update operation failed`,
        showToast: true,
        logError: true
      })
      throw error
    }
  }

  /**
   * Delete records with filtering and cache invalidation
   */
  async delete(
    filters: Record<string, any>,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    const { signal } = options
    const cacheKey = this.generateCacheKey('delete', { filters })

    try {
      await executeOptimizedQuery(
        cacheKey,
        async () => {
          let query = supabase.from(this.tableName).delete()

          // Apply filters
          Object.entries(filters).forEach(([key, value]) => {
            query = query.eq(key, value)
          })

          const { error } = await query

          if (error) {
            throw createApiError(error.message, error.code, error)
          }
          
          return true
        },
        { cache: false, signal }
      )

      // Invalidate related cache entries
      this.invalidateCache()
    } catch (error) {
      handleError(error, {
        customMessage: `${this.tableName} delete operation failed`,
        showToast: true,
        logError: true
      })
      throw error
    }
  }

  /**
   * Delete multiple records in batch
   */
  async deleteBatch(
    filtersList: Record<string, any>[],
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    const { signal } = options

    try {
      const queries = filtersList.map((filters, index) => ({
        key: this.generateCacheKey('batchDelete', { index, filters }),
        fn: async () => {
          let query = supabase.from(this.tableName).delete()

          // Apply filters
          Object.entries(filters).forEach(([key, value]) => {
            query = query.eq(key, value)
          })

          const { error } = await query

          if (error) {
            throw createApiError(error.message, error.code, error)
          }
          
          return true
        },
        options: { cache: false }
      }))

      await executeBatchQueries(queries, {
        signal,
        concurrency: 5
      })

      // Invalidate related cache entries
      this.invalidateCache()
    } catch (error) {
      handleError(error, {
        customMessage: `${this.tableName} batch delete operation failed`,
        showToast: true,
        logError: true
      })
      throw error
    }
  }

  /**
   * Count records with optional filtering and caching
   */
  async count(
    filters?: Record<string, any>,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<number> {
    const { cache = true, cacheTTL, signal } = options
    const cacheKey = this.generateCacheKey('count', { filters })

    try {
      return await executeOptimizedQuery(
        cacheKey,
        async () => {
          let query = supabase.from(this.tableName).select('*', { count: 'exact', head: true })

          // Apply filters
          if (filters) {
            Object.entries(filters).forEach(([key, value]) => {
              if (value !== undefined && value !== null) {
                query = query.eq(key, value)
              }
            })
          }

          const { count, error } = await query

          if (error) {
            throw createApiError(error.message, error.code, error)
          }

          return count || 0
        },
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      handleError(error, {
        customMessage: `${this.tableName} count operation failed`,
        showToast: true,
        logError: true
      })
      throw error
    }
  }
}

/**
 * Pre-configured query builders for common tables
 */
export const moodEntriesQuery = new SupabaseQueryBuilder<MoodEntry>('mood_entries')
export const profilesQuery = new SupabaseQueryBuilder<UserProfile>('profiles')
export const mediaQuery = new SupabaseQueryBuilder<MediaAttachment>('media_attachments')

/**
 * File upload utilities
 */

/**
 * Uploads a file to Supabase storage with automatic path generation and error handling.
 * 
 * @param file - The file to upload
 * @param bucket - The storage bucket name (e.g., 'photos', 'voice-notes', 'avatars')
 * @param path - Optional custom path, defaults to auto-generated UUID-based path
 * @returns Object with success status, public URL, and error message if any
 * 
 * @example
 * ```typescript
 * const result = await uploadFile(imageFile, 'photos')
 * if (result.success) {
 *   console.log('File uploaded to:', result.url)
 * }
 * ```
 */
export const uploadFile = async (
  file: File,
  bucket: string,
  path?: string,
  options?: {
    cacheControl?: string
    contentType?: string
    upsert?: boolean
  }
): Promise<{ success: boolean; url?: string; error?: string }> => {
  try {
    const filePath = path || `${Date.now()}-${file.name}`
    
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: options?.cacheControl || '3600',
        contentType: options?.contentType || file.type,
        upsert: options?.upsert || false
      })

    if (error) {
      throw createApiError(error.message, error.name, error)
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path)

    return {
      success: true,
      url: urlData.publicUrl
    }
  } catch (error) {
    const appError = handleError(error, {
      customMessage: `Failed to upload file to ${bucket}/${path}`,
      showToast: true,
      logError: true
    })
    return {
      success: false,
      error: appError.message
    }
  }
}

/**
 * Deletes a file from Supabase storage.
 * 
 * @param bucket - The storage bucket name
 * @param path - The file path within the bucket
 * @returns Object with success status and error message if any
 * 
 * @example
 * ```typescript
 * const result = await deleteFile('photos', 'user123/image.jpg')
 * if (result.success) {
 *   console.log('File deleted successfully')
 * }
 * ```
 */
export const deleteFile = async (
  bucket: string,
  path: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const { error } = await supabase.storage
      .from(bucket)
      .remove([path])

    if (error) {
      throw createApiError(error.message, error.name, error)
    }

    return {
      success: true
    }
  } catch (error) {
    const appError = handleError(error, {
      customMessage: `Failed to delete file from ${bucket}/${path}`,
      showToast: true,
      logError: true
    })
    return {
      success: false,
      error: appError.message
    }
  }
}

/**
 * Gets the public URL for a file in Supabase storage.
 * 
 * @param bucket - The storage bucket name
 * @param path - The file path within the bucket
 * @returns Object with success status, public URL, and error message if any
 * 
 * @example
 * ```typescript
 * const result = getPublicUrl('photos', 'user123/image.jpg')
 * if (result.success) {
 *   console.log('Public URL:', result.url)
 * }
 * ```
 */
export const getPublicUrl = (
  bucket: string,
  path: string
): { success: boolean; url?: string; error?: string } => {
  try {
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(path)

    return {
      success: true,
      url: data.publicUrl
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

/**
 * Get signed URL for private files
 */
export const getSignedUrl = async (
  bucket: string,
  path: string,
  expiresIn: number = 3600
): Promise<string> => {
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn)

    if (error) {
      throw createApiError(error.message, error.name, error)
    }

    return data.signedUrl
  } catch (error) {
    const appError = handleError(error, {
      customMessage: `Failed to get public URL for ${bucket}/${path}`,
      showToast: false,
      logError: true
    })
    throw appError
  }
}

/**
 * Authentication utilities
 */
export const authHelpers = {
  /**
   * Get current user with error handling
   */
  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error) {
        throw createApiError(error.message, error.name, error)
      }
      
      return user
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to get current user',
        showToast: true,
        logError: true
      })
      throw error
    }
  },

  /**
   * Sign out with error handling
   */
  async signOut() {
    try {
      const { error } = await supabase.auth.signOut()
      
      if (error) {
        throw createApiError(error.message, error.name, error)
      }
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to sign out',
        showToast: true,
        logError: true
      })
      throw error
    }
  },

  /**
   * Update user password
   */
  async updatePassword(newPassword: string) {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      })
      
      if (error) {
        throw createApiError(error.message, error.name, error)
      }
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to update password',
        showToast: true,
        logError: true
      })
      throw error
    }
  },

  /**
   * Update user email
   */
  async updateEmail(newEmail: string) {
    try {
      const { error } = await supabase.auth.updateUser({
        email: newEmail
      })
      
      if (error) {
        throw createApiError(error.message, error.name, error)
      }
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to update email',
        showToast: true,
        logError: true
      })
      throw error
    }
  }
}

/**
 * Real-time subscription utilities
 */
export const createRealtimeSubscription = (
  table: string,
  callback: (payload: any) => void,
  filters?: Record<string, any>
) => {
  let channel = supabase
    .channel(`${table}_changes`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table,
        ...(filters && { filter: Object.entries(filters).map(([key, value]) => `${key}=eq.${value}`).join(',') })
      },
      callback
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

/**
 * Batch operations utility
 */
export const batchOperations = {
  /**
   * Insert multiple records in batches
   */
  async batchInsert<T>(
    tableName: string,
    records: Partial<T>[],
    batchSize: number = 100
  ): Promise<T[]> {
    const results: T[] = []
    
    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize)
      
      try {
        const { data, error } = await supabase
          .from(tableName)
          .insert(batch)
          .select()
        
        if (error) {
          throw createApiError(error.message, error.code, error)
        }
        
        results.push(...(data || []))
      } catch (error) {
        handleError(error, {
          customMessage: `Failed to batch insert to ${tableName} (batch ${Math.floor(i / batchSize) + 1})`,
          showToast: true,
          logError: true
        })
        throw error
      }
    }
    
    return results
  },

  /**
   * Delete multiple records by IDs
   */
  async batchDelete(
    tableName: string,
    ids: string[],
    idColumn: string = 'id'
  ): Promise<void> {
    try {
      const { error } = await supabase
        .from(tableName)
        .delete()
        .in(idColumn, ids)
      
      if (error) {
        throw createApiError(error.message, error.code, error)
      }
    } catch (error) {
      handleError(error, {
        customMessage: `Failed to batch delete from ${tableName}`,
        showToast: true,
        logError: true
      })
      throw error
    }
  }
}