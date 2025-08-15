/**
 * Loading state management utilities for consistent loading UX across the application
 */

import { useState, useCallback } from 'react'

/**
 * Custom hook for managing loading states with automatic error handling
 * @param initialState - Initial loading state
 */
export const useLoadingState = (initialState: boolean = false) => {
  const [isLoading, setIsLoading] = useState(initialState)
  const [error, setError] = useState<string | null>(null)

  const withLoading = useCallback(async <T>(
    operation: () => Promise<T>,
    errorContext?: string
  ): Promise<T | null> => {
    setIsLoading(true)
    setError(null)
    
    try {
      const result = await operation()
      return result
    } catch (err: any) {
      const errorMessage = err?.message || 'An unexpected error occurred'
      setError(errorMessage)
      
      if (errorContext) {
        console.error(`Error in ${errorContext}:`, err)
      }
      
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  const reset = useCallback(() => {
    setIsLoading(false)
    setError(null)
  }, [])

  return {
    isLoading,
    error,
    withLoading,
    reset,
    setIsLoading,
    setError
  }
}

/**
 * Multiple loading states manager for components with multiple async operations
 */
export class LoadingStateManager {
  private states: Map<string, boolean> = new Map()
  private listeners: Set<() => void> = new Set()

  /**
   * Set loading state for a specific operation
   * @param key - Unique key for the operation
   * @param loading - Loading state
   */
  setLoading(key: string, loading: boolean): void {
    this.states.set(key, loading)
    this.notifyListeners()
  }

  /**
   * Get loading state for a specific operation
   * @param key - Unique key for the operation
   */
  isLoading(key: string): boolean {
    return this.states.get(key) || false
  }

  /**
   * Check if any operation is loading
   */
  isAnyLoading(): boolean {
    return Array.from(this.states.values()).some(loading => loading)
  }

  /**
   * Get all loading states
   */
  getAllStates(): Record<string, boolean> {
    return Object.fromEntries(this.states)
  }

  /**
   * Clear all loading states
   */
  clearAll(): void {
    this.states.clear()
    this.notifyListeners()
  }

  /**
   * Execute operation with automatic loading state management
   * @param key - Unique key for the operation
   * @param operation - Async operation to execute
   */
  async withLoading<T>(key: string, operation: () => Promise<T>): Promise<T> {
    this.setLoading(key, true)
    try {
      return await operation()
    } finally {
      this.setLoading(key, false)
    }
  }

  /**
   * Subscribe to loading state changes
   * @param listener - Callback function
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener())
  }
}

/**
 * React hook for using LoadingStateManager
 */
export const useLoadingStateManager = () => {
  const [manager] = useState(() => new LoadingStateManager())
  const [, forceUpdate] = useState({})

  // Subscribe to manager changes
  useState(() => {
    const unsubscribe = manager.subscribe(() => {
      forceUpdate({})
    })
    return unsubscribe
  })

  return manager
}

/**
 * Common loading state keys for consistency across the app
 */
export const LOADING_KEYS = {
  // Authentication
  SIGN_IN: 'signIn',
  SIGN_UP: 'signUp',
  SIGN_OUT: 'signOut',
  PASSWORD_RESET: 'passwordReset',
  PASSWORD_CHANGE: 'passwordChange',
  
  // Profile
  PROFILE_LOAD: 'profileLoad',
  PROFILE_SAVE: 'profileSave',
  AVATAR_UPLOAD: 'avatarUpload',
  
  // Mood Entries
  ENTRIES_LOAD: 'entriesLoad',
  ENTRY_CREATE: 'entryCreate',
  ENTRY_UPDATE: 'entryUpdate',
  ENTRY_DELETE: 'entryDelete',
  MEDIA_UPLOAD: 'mediaUpload',
  MEDIA_LOAD: 'mediaLoad',
  
  // Settings
  SETTINGS_LOAD: 'settingsLoad',
  SETTINGS_SAVE: 'settingsSave',
  PREFERENCES_LOAD: 'preferencesLoad',
  PREFERENCES_SAVE: 'preferencesSave',
  
  // Security
  TWO_FA_SETUP: 'twoFASetup',
  SESSIONS_LOAD: 'sessionsLoad',
  SESSION_TERMINATE: 'sessionTerminate',
  LOGIN_HISTORY: 'loginHistory',
  
  // Data Management
  DATA_EXPORT: 'dataExport',
  DATA_IMPORT: 'dataImport',
  DATA_DELETE: 'dataDelete',
  SELECTIVE_DELETE: 'selectiveDelete',
  
  // Support
  SUPPORT_SUBMIT: 'supportSubmit',
  FEEDBACK_SUBMIT: 'feedbackSubmit',
  
  // Notifications
  NOTIFICATIONS_LOAD: 'notificationsLoad',
  NOTIFICATION_READ: 'notificationRead',
  NOTIFICATION_DELETE: 'notificationDelete'
} as const

/**
 * Type for loading state keys
 */
export type LoadingKey = typeof LOADING_KEYS[keyof typeof LOADING_KEYS]