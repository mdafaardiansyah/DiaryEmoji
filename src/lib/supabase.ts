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

// Enhanced error handling wrapper
export const withRetry = async <T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> => {
  let lastError: Error
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error: any) {
      lastError = error
      
      // Don't retry on authentication errors
      if (error?.code === 'PGRST301' || error?.message?.includes('JWT')) {
        throw error
      }
      
      // Don't retry if offline
      if (!isOnline) {
        throw new Error('No internet connection')
      }
      
      // Don't retry on final attempt
      if (attempt === maxRetries) {
        break
      }
      
      // Exponential backoff
      const waitTime = delay * Math.pow(2, attempt - 1)
      console.log(`Retry attempt ${attempt}/${maxRetries} in ${waitTime}ms`)
      await new Promise(resolve => setTimeout(resolve, waitTime))
    }
  }
  
  throw lastError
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