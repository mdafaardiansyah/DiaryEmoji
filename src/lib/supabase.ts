import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Enhanced Supabase client with network resilience
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Auto refresh tokens
    autoRefreshToken: true,
    // Persist session in localStorage
    persistSession: true,
    // Detect session in URL
    detectSessionInUrl: true,
  },
  global: {
    headers: {
      'x-client-info': 'mood-journal-app',
    },
  },
  db: {
    schema: 'public',
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
})

// Network status tracking
let isOnline = navigator.onLine
let reconnectAttempts = 0
const maxReconnectAttempts = 5

// Listen for network changes
window.addEventListener('online', () => {
  isOnline = true
  reconnectAttempts = 0
  console.log('Network connection restored')
})

window.addEventListener('offline', () => {
  isOnline = false
  console.log('Network connection lost')
})

// Enhanced error handling wrapper with AbortSignal support
export const withRetry = async <T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000,
  signal?: AbortSignal
): Promise<T> => {
  let lastError: Error

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (signal?.aborted) {
      throw new Error('Operation aborted')
    }

    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      
      // Don't retry on certain errors
      if (error instanceof Error) {
        const message = error.message.toLowerCase()
        if (message.includes('unauthorized') || 
            message.includes('forbidden') ||
            message.includes('not found') ||
            message.includes('invalid') ||
            message.includes('duplicate') ||
            message.includes('bad request') ||
            message.includes('conflict')) {
          throw error
        }
      }

      // Enhanced network error detection
      const isNetworkError = error instanceof Error && (
        error.message.includes('network') ||
        error.message.includes('timeout') ||
        error.message.includes('connection') ||
        error.message.includes('ECONNRESET') ||
        error.message.includes('ENOTFOUND') ||
        error.message.includes('ETIMEDOUT') ||
        error.message.includes('fetch') ||
        error.name === 'NetworkError' ||
        error.name === 'TimeoutError'
      )

      // Log retry attempts for debugging
      if (attempt < maxRetries) {
        console.warn(`Retry attempt ${attempt + 1}/${maxRetries} for operation:`, {
          error: error.message,
          isNetworkError,
          attempt: attempt + 1
        })
      }

      if (attempt === maxRetries) break

      // Enhanced exponential backoff with jitter and network-specific delays
      const baseDelay = isNetworkError ? delay * 2 : delay
      const backoffDelay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000
      
      // Cap maximum delay at 30 seconds
      const cappedDelay = Math.min(backoffDelay, 30000)
      
      await new Promise(resolve => setTimeout(resolve, cappedDelay))
    }
  }

  throw lastError!
}

// Connection status helper
export const getConnectionStatus = () => ({
  isOnline,
  reconnectAttempts,
  maxReconnectAttempts,
})

// Test connection helper
export const testConnection = async (): Promise<boolean> => {
  try {
    const { error } = await supabase.from('mood_entries').select('id').limit(1)
    return !error
  } catch {
    return false
  }
}

/**
 * Query cache for optimizing repeated database queries
 */
class QueryCache {
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>()
  private readonly defaultTTL = 5 * 60 * 1000 // 5 minutes
  private readonly maxCacheSize = 100

  set(key: string, data: any, ttl: number = this.defaultTTL): void {
    // Implement LRU eviction if cache is full
    if (this.cache.size >= this.maxCacheSize && !this.cache.has(key)) {
      const firstKey = this.cache.keys().next().value
      this.cache.delete(firstKey)
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    })
  }

  get(key: string): any | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    const isExpired = Date.now() - entry.timestamp > entry.ttl
    if (isExpired) {
      this.cache.delete(key)
      return null
    }

    // Move to end for LRU
    this.cache.delete(key)
    this.cache.set(key, entry)

    return entry.data
  }

  invalidate(pattern?: string): void {
    if (!pattern) {
      this.cache.clear()
      return
    }

    const regex = new RegExp(pattern)
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key)
      }
    }
  }

  size(): number {
    return this.cache.size
  }

  // Clean expired entries
  cleanup(): void {
    const now = Date.now()
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key)
      }
    }
  }
}

export const queryCache = new QueryCache()

// Cleanup cache every 10 minutes
setInterval(() => queryCache.cleanup(), 10 * 60 * 1000)

/**
 * Optimized query executor with caching and enhanced retry
 */
export const executeOptimizedQuery = async <T>(
  queryKey: string,
  queryFn: () => Promise<T>,
  options: {
    cache?: boolean
    cacheTTL?: number
    maxRetries?: number
    retryDelay?: number
    signal?: AbortSignal
  } = {}
): Promise<T> => {
  const { 
    cache = true, 
    cacheTTL, 
    maxRetries = 3, 
    retryDelay = 1000,
    signal 
  } = options

  // Check cache first
  if (cache) {
    const cachedResult = queryCache.get(queryKey)
    if (cachedResult !== null) {
      return cachedResult
    }
  }

  // Execute query with retry mechanism
  const result = await withRetry(queryFn, maxRetries, retryDelay, signal)

  // Cache the result
  if (cache && result) {
    queryCache.set(queryKey, result, cacheTTL)
  }

  return result
}

/**
 * Batch query executor for multiple operations
 */
export const executeBatchQueries = async <T>(
  queries: Array<{
    key: string
    fn: () => Promise<T>
    options?: { cache?: boolean; cacheTTL?: number }
  }>,
  batchOptions: {
    maxRetries?: number
    retryDelay?: number
    signal?: AbortSignal
    concurrency?: number
  } = {}
): Promise<T[]> => {
  const { maxRetries, retryDelay, signal, concurrency = 5 } = batchOptions

  // Process queries in batches to avoid overwhelming the server
  const results: T[] = []
  
  for (let i = 0; i < queries.length; i += concurrency) {
    const batch = queries.slice(i, i + concurrency)
    
    const batchPromises = batch.map(({ key, fn, options = {} }) =>
      executeOptimizedQuery(key, fn, { 
        ...options, 
        maxRetries, 
        retryDelay, 
        signal 
      })
    )

    const batchResults = await Promise.all(batchPromises)
    results.push(...batchResults)
  }

  return results
}

/**
 * Optimized query builder with automatic caching
 */
export const createOptimizedQuery = <T>(
  tableName: string,
  baseQuery?: any
) => {
  const query = baseQuery || supabase.from(tableName)
  
  return {
    ...query,
    
    // Enhanced select with caching
    selectCached: function(columns: string = '*', options: {
      cache?: boolean
      cacheTTL?: number
      cacheKey?: string
    } = {}) {
      const { cache = true, cacheTTL, cacheKey } = options
      const originalSelect = this.select(columns)
      
      // Override the query execution
      const originalThen = originalSelect.then
      originalSelect.then = function(onFulfilled?: any, onRejected?: any) {
        const queryKey = cacheKey || `${tableName}:${JSON.stringify(this)}`
        
        return executeOptimizedQuery(
          queryKey,
          () => originalThen.call(this),
          { cache, cacheTTL }
        ).then(onFulfilled, onRejected)
      }
      
      return originalSelect
    },
    
    // Batch insert with optimization
    insertBatch: async function(data: any[], options: {
      batchSize?: number
      signal?: AbortSignal
    } = {}) {
      const { batchSize = 100, signal } = options
      const results = []
      
      for (let i = 0; i < data.length; i += batchSize) {
        if (signal?.aborted) throw new Error('Operation aborted')
        
        const batch = data.slice(i, i + batchSize)
        const result = await this.insert(batch)
        results.push(result)
      }
      
      return results
    }
  }
}