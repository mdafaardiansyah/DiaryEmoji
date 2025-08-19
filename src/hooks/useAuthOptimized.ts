import { useState, useCallback, useEffect } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { 
  UserProfile, 
  AuthState, 
  SignUpData, 
  SignInData, 
  UpdateProfileData, 
  PasswordChangeData,
  TwoFactorSetup,
  ActiveSession,
  LoginHistoryEntry
} from '../types/auth'
import { supabase } from '../lib/supabase'
import {
  loadUserProfile,
  signUpUser,
  signInUser,
  updateUserProfile,
  changeUserPassword,
  generateMockActiveSessions,
  generateMockLoginHistory
} from '../utils/authUtils'
import { handleError } from '../utils/errorHandler'

/**
 * Optimized authentication hook with extracted utility functions
 */
export const useAuthOptimized = () => {
  // Auth state
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    session: null,
    profile: null,
    isAuthenticated: false,
    isInitialized: false
  })

  // Loading states
  const [signingIn, setSigningIn] = useState(false)
  const [signingUp, setSigningUp] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [updatingProfile, setUpdatingProfile] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [loadingProfile, setLoadingProfile] = useState(false)
  const [settingUp2FA, setSettingUp2FA] = useState(false)
  const [loadingSessions, setLoadingSessions] = useState(false)

  // Load user profile with loading state
  const loadProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    try {
      setLoadingProfile(true)
      return await loadUserProfile(userId)
    } catch (error) {
      const errorInfo = handleError(error)
      return null
    } finally {
      setLoadingProfile(false)
    }
  }, [])

  // Sign up with validation and state management
  const signUp = useCallback(async (data: SignUpData): Promise<{ success: boolean; error?: string }> => {
    try {
      setSigningUp(true)
      return await signUpUser(data)
    } finally {
      setSigningUp(false)
    }
  }, [])

  // Sign in with validation and state management
  const signIn = useCallback(async (data: SignInData): Promise<{ success: boolean; error?: string }> => {
    try {
      setSigningIn(true)
      
      const result = await signInUser(data)
      
      if (result.success && result.user && result.session) {
        const profile = await loadProfile(result.user.id)
        
        setAuthState({
          user: result.user,
          session: result.session,
          profile,
          isAuthenticated: true,
          isInitialized: true
        })
      }
      
      return { success: result.success, error: result.error }
    } finally {
      setSigningIn(false)
    }
  }, [loadProfile])

  // Sign out with state cleanup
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
      const errorInfo = handleError(error)
      // Use the original errorMessage for consistency
      return { success: false, error: errorMessage }
    } finally {
      setSigningOut(false)
    }
  }, [])

  // Update profile with validation and state management
  const updateProfile = useCallback(async (updates: UpdateProfileData): Promise<{ success: boolean; error?: string }> => {
    if (!authState.user) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      setUpdatingProfile(true)
      
      const result = await updateUserProfile(authState.user.id, updates)
      
      if (result.success && result.profile) {
        setAuthState(prev => ({
          ...prev,
          profile: result.profile!
        }))
      }
      
      return { success: result.success, error: result.error }
    } finally {
      setUpdatingProfile(false)
    }
  }, [authState.user])

  // Change password with validation
  const changePassword = useCallback(async (data: PasswordChangeData): Promise<{ success: boolean; error?: string }> => {
    if (!authState.user) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      setChangingPassword(true)
      return await changeUserPassword(data)
    } finally {
      setChangingPassword(false)
    }
  }, [authState.user])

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
      const errorInfo = handleError(error)
      // Use the original errorMessage for consistency
      return { success: false, error: errorMessage }
    }
  }, [authState.user])

  // Setup 2FA (mock implementation)
  const setup2FA = useCallback(async (): Promise<{ success: boolean; data?: TwoFactorSetup; error?: string }> => {
    if (!authState.user) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      setSettingUp2FA(true)
      
      // Mock 2FA setup - replace with real implementation
      const mockSetup: TwoFactorSetup = {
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
      const errorInfo = handleError(error)
      return { success: false, error: errorMessage }
    } finally {
      setSettingUp2FA(false)
    }
  }, [authState.user, updateProfile])

  // Get active sessions (mock implementation)
  const getActiveSessions = useCallback(async (): Promise<ActiveSession[]> => {
    if (!authState.session) return []

    try {
      setLoadingSessions(true)
      
      // Use utility function for mock sessions
      return generateMockActiveSessions(authState.session)
    } catch (error) {
      const errorInfo = handleError(error)
      return []
    } finally {
      setLoadingSessions(false)
    }
  }, [authState.session])

  // Get login history (mock implementation)
  const getLoginHistory = useCallback(async (): Promise<LoginHistoryEntry[]> => {
    if (!authState.user) return []

    try {
      // Use utility function for mock history
      return generateMockLoginHistory()
    } catch (error) {
      const errorInfo = handleError(error)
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

      // Mock terminating other session - replace with real implementation
      return { success: true }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to terminate session'
      const errorInfo = handleError(error)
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
      const errorInfo = handleError(error)
      return { success: false, error: errorMessage }
    }
  }, [])

  // Initialize auth state on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) throw error

        if (session?.user) {
          const profile = await loadProfile(session.user.id)
          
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
        const errorInfo = handleError(error)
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
          const profile = await loadProfile(session.user.id)
          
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
  }, [loadProfile])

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
    loadUserProfile: loadProfile
  }
}