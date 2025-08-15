/**
 * Custom hook for authentication operations and user management
 */

import { useState, useCallback, useEffect } from 'react'
import { User, Session, AuthError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { handleError, useLoadingState } from '../lib/utils'
import { handleAsyncError, AppError, ErrorType } from '../utils/errorHandling'

interface UserProfile {
  id: string
  display_name: string | null
  email: string
  bio: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

interface AuthState {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  isAuthenticated: boolean
  isInitialized: boolean
}

interface SignUpData {
  email: string
  password: string
  displayName?: string
}

interface SignInData {
  email: string
  password: string
}

interface UpdateProfileData {
  display_name?: string
  bio?: string
  avatar_url?: string
}

interface PasswordChangeData {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

interface TwoFactorSetup {
  qrCode: string
  backupCodes: string[]
  secret: string
}

interface ActiveSession {
  id: string
  device: string
  browser: string
  location: string
  lastActive: string
  isCurrent: boolean
}

interface LoginHistoryEntry {
  id: string
  device: string
  browser: string
  location: string
  timestamp: string
  success: boolean
}

/**
 * Custom hook for managing authentication state and operations.
 * Provides user authentication, session management, and profile operations
 * with built-in loading states and error handling.
 * 
 * @returns Object containing authentication state and operations
 * 
 * @example
 * ```typescript
 * const {
 *   user,
 *   loading,
 *   signIn,
 *   signUp,
 *   signOut,
 *   updateProfile
 * } = useAuth()
 * 
 * // Sign in a user
 * const result = await signIn('user@example.com', 'password')
 * if (result.success) {
 *   // Handle successful sign in
 * }
 * ```
 */
export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    session: null,
    profile: null,
    isAuthenticated: false,
    isInitialized: false
  })

  const { loading: signingIn, setLoading: setSigningIn } = useLoadingState()
  const { loading: signingUp, setLoading: setSigningUp } = useLoadingState()
  const { loading: signingOut, setLoading: setSigningOut } = useLoadingState()
  const { loading: updatingProfile, setLoading: setUpdatingProfile } = useLoadingState()
  const { loading: changingPassword, setLoading: setChangingPassword } = useLoadingState()
  const { loading: loadingProfile, setLoading: setLoadingProfile } = useLoadingState()
  const { loading: settingUp2FA, setLoading: setSettingUp2FA } = useLoadingState()
  const { loading: loadingSessions, setLoading: setLoadingSessions } = useLoadingState()

  // Load user profile
  const loadUserProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    try {
      setLoadingProfile(true)
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // Profile doesn't exist, create one
          const { data: user } = await supabase.auth.getUser()
          if (user.user) {
            const newProfile = {
              id: userId,
              display_name: user.user.user_metadata?.display_name || null,
              email: user.user.email || '',
              bio: null,
              avatar_url: null
            }

            const { data: createdProfile, error: createError } = await supabase
              .from('profiles')
              .insert(newProfile)
              .select()
              .single()

            if (createError) throw createError
            return createdProfile
          }
        }
        throw error
      }

      return data
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to load user profile',
        showToast: true,
        logError: true
      })
      return null
    } finally {
      setLoadingProfile(false)
    }
  }, [setLoadingProfile])

  // Sign up
  /**
   * Creates a new user account with email and password.
   * Optionally creates a user profile with additional data.
   * 
   * @param data - Sign up data including email, password, and optional display name
   * @returns Object with success status and error message if any
   */
  const signUp = useCallback(async (data: SignUpData): Promise<{ success: boolean; error?: string }> => {
    try {
      setSigningUp(true)
      
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            display_name: data.displayName || null
          }
        }
      })

      if (error) throw error

      if (authData.user) {
        // Profile will be created automatically via database trigger or in loadUserProfile
        return { success: true }
      }

      return { success: false, error: 'Failed to create user account' }
    } catch (error) {
      const appError = handleError(error, {
        customMessage: 'Failed to create account',
        showToast: true,
        logError: true
      })
      return { success: false, error: appError.message }
    } finally {
      setSigningUp(false)
    }
  }, [setSigningUp])

  // Sign in
  /**
   * Signs in a user with email and password.
   * Updates the authentication state and loads user profile.
   * 
   * @param data - Sign in data including email and password
   * @returns Object with success status and error message if any
   */
  const signIn = useCallback(async (data: SignInData): Promise<{ success: boolean; error?: string }> => {
    try {
      setSigningIn(true)
      
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password
      })

      if (error) throw error

      if (authData.user && authData.session) {
        const profile = await loadUserProfile(authData.user.id)
        
        setAuthState({
          user: authData.user,
          session: authData.session,
          profile,
          isAuthenticated: true,
          isInitialized: true
        })

        return { success: true }
      }

      return { success: false, error: 'Failed to sign in' }
    } catch (error) {
      const appError = handleError(error, {
        customMessage: 'Failed to sign in',
        showToast: true,
        logError: true
      })
      return { success: false, error: appError.message }
    } finally {
      setSigningIn(false)
    }
  }, [setSigningIn, loadUserProfile])

  // Sign out
  /**
   * Signs out the current user and clears authentication state.
   * Redirects to the home page after successful sign out.
   * 
   * @returns Object with success status and error message if any
   */
  const signOut = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    try {
      setSigningOut(true)
      
      const { error } = await supabase.auth.signOut()
      if (error) throw error

      setAuthState({
        user: null,
        session: null,
        profile: null,
        isAuthenticated: false,
        isInitialized: true
      })

      return { success: true }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to sign out'
      handleError(error, { customMessage: errorMessage })
       return { success: false, error: errorMessage }
    } finally {
      setSigningOut(false)
    }
  }, [setSigningOut])

  // Update profile
  /**
   * Updates the current user's profile information.
   * Merges the updates with existing profile data.
   * 
   * @param updates - Partial profile data to update
   * @returns Object with success status and error message if any
   */
  const updateProfile = useCallback(async (updates: UpdateProfileData): Promise<{ success: boolean; error?: string }> => {
    if (!authState.user) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      setUpdatingProfile(true)
      
      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', authState.user.id)
        .select()
        .single()

      if (error) throw error

      setAuthState(prev => ({
        ...prev,
        profile: data
      }))

      return { success: true }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update profile'
      handleError(error, { customMessage: errorMessage })
      return { success: false, error: errorMessage }
    } finally {
      setUpdatingProfile(false)
    }
  }, [authState.user, setUpdatingProfile])

  // Change password
  const changePassword = useCallback(async (data: PasswordChangeData): Promise<{ success: boolean; error?: string }> => {
    if (!authState.user) {
      return { success: false, error: 'User not authenticated' }
    }

    if (data.newPassword !== data.confirmPassword) {
      return { success: false, error: 'New passwords do not match' }
    }

    if (data.newPassword.length < 8) {
      return { success: false, error: 'Password must be at least 8 characters long' }
    }

    try {
      setChangingPassword(true)
      
      const { error } = await supabase.auth.updateUser({
        password: data.newPassword
      })

      if (error) throw error

      return { success: true }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to change password'
      handleError(error, { customMessage: errorMessage })
      return { success: false, error: errorMessage }
    } finally {
      setChangingPassword(false)
    }
  }, [authState.user, setChangingPassword])

  // Update email
  const updateEmail = useCallback(async (newEmail: string): Promise<{ success: boolean; error?: string }> => {
    if (!authState.user) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      const { error } = await supabase.auth.updateUser({
        email: newEmail
      })

      if (error) throw error

      return { success: true }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update email'
      handleError(error, { customMessage: errorMessage })
        return { success: false, error: errorMessage }
    }
  }, [authState.user])

  // Setup 2FA (mock implementation)
  const setup2FA = useCallback(async (): Promise<{ success: boolean; data?: any; error?: string }> => {
    if (!authState.user) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      setSettingUp2FA(true)
      
      // Mock 2FA setup - in real implementation, this would generate TOTP secret
      const mockSetup = {
        qrCode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
        backupCodes: [
          'BACKUP-CODE-1',
          'BACKUP-CODE-2',
          'BACKUP-CODE-3',
          'BACKUP-CODE-4',
          'BACKUP-CODE-5'
        ],
        secret: 'MOCK_SECRET_KEY_123456'
      }

      // In real implementation, save 2FA settings to user profile
      await updateProfile({ /* 2FA enabled flag */ })

      return { success: true, data: mockSetup }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to setup 2FA'
      handleError(error, { customMessage: errorMessage })
        return { success: false, error: errorMessage }
    } finally {
      setSettingUp2FA(false)
    }
  }, [authState.user, setSettingUp2FA, updateProfile])

  // Get active sessions (mock implementation)
  const getActiveSessions = useCallback(async (): Promise<ActiveSession[]> => {
    if (!authState.session) return []

    try {
      setLoadingSessions(true)
      
      // Mock active sessions - in real implementation, this would fetch from Supabase
      const mockSessions: ActiveSession[] = [
        {
          id: authState.session.access_token.slice(0, 8),
          device: 'MacBook Pro',
          browser: 'Chrome 120.0',
          location: 'San Francisco, CA',
          lastActive: new Date().toISOString(),
          isCurrent: true
        },
        {
          id: 'mock_session_2',
          device: 'iPhone 15',
          browser: 'Safari Mobile',
          location: 'San Francisco, CA',
          lastActive: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          isCurrent: false
        }
      ]

      return mockSessions
    } catch (error) {
      handleError(error, { customMessage: 'Failed to load active sessions' })
      return []
    } finally {
      setLoadingSessions(false)
    }
  }, [authState.session, setLoadingSessions])

  // Get login history (mock implementation)
  const getLoginHistory = useCallback(async (): Promise<LoginHistoryEntry[]> => {
    if (!authState.user) return []

    try {
      // Mock login history - in real implementation, this would fetch from database
      const mockHistory: LoginHistoryEntry[] = [
        {
          id: '1',
          device: 'MacBook Pro',
          browser: 'Chrome 120.0',
          location: 'San Francisco, CA',
          timestamp: new Date().toISOString(),
          success: true
        },
        {
          id: '2',
          device: 'iPhone 15',
          browser: 'Safari Mobile',
          location: 'San Francisco, CA',
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          success: true
        },
        {
          id: '3',
          device: 'Unknown Device',
          browser: 'Chrome 119.0',
          location: 'New York, NY',
          timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          success: false
        }
      ]

      return mockHistory
    } catch (error) {
      handleError(error, { customMessage: 'Failed to load login history' })
      return []
    }
  }, [authState.user])

  // Terminate session
  const terminateSession = useCallback(async (sessionId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      if (sessionId === authState.session?.access_token.slice(0, 8)) {
        // Terminating current session - sign out
        return await signOut()
      }

      // Mock terminating other session - in real implementation, this would revoke the session
      return { success: true }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to terminate session'
      handleError(error, { customMessage: errorMessage })
        return { success: false, error: errorMessage }
    }
  }, [authState.session, signOut])

  // Reset password
  const resetPassword = useCallback(async (email: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      })

      if (error) throw error

      return { success: true }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to send reset email'
      handleError(error, { customMessage: errorMessage })
        return { success: false, error: errorMessage }
    }
  }, [])

  // Initialize auth state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) throw error

        if (session?.user) {
          const profile = await loadUserProfile(session.user.id)
          
          setAuthState({
            user: session.user,
            session,
            profile,
            isAuthenticated: true,
            isInitialized: true
          })
        } else {
          setAuthState(prev => ({
            ...prev,
            isInitialized: true
          }))
        }
      } catch (error) {
        handleError(error, { customMessage: 'Failed to initialize authentication' })
        setAuthState(prev => ({
          ...prev,
          isInitialized: true
        }))
      }
    }

    initializeAuth()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          const profile = await loadUserProfile(session.user.id)
          
          setAuthState({
            user: session.user,
            session,
            profile,
            isAuthenticated: true,
            isInitialized: true
          })
        } else if (event === 'SIGNED_OUT') {
          setAuthState({
            user: null,
            session: null,
            profile: null,
            isAuthenticated: false,
            isInitialized: true
          })
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [loadUserProfile])

  return {
    // Auth state
    ...authState,
    
    // Loading states
    signingIn,
    signingUp,
    signingOut,
    updatingProfile,
    changingPassword,
    loadingProfile,
    settingUp2FA,
    loadingSessions,
    
    // Auth operations
    signUp,
    signIn,
    signOut,
    updateProfile,
    changePassword,
    updateEmail,
    resetPassword,
    
    // 2FA operations
    setup2FA,
    
    // Session management
    getActiveSessions,
    getLoginHistory,
    terminateSession,
    
    // Profile operations
    loadUserProfile
  }
}