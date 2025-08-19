import { User, Session } from '@supabase/supabase-js'
import { UserProfile, SignUpData, SignInData, UpdateProfileData, PasswordChangeData, ActiveSession, LoginHistoryEntry } from '../types/auth'
import { supabase } from '../lib/supabase'
import { handleError } from './errorHandling'

/**
 * Utility functions for authentication operations
 */

/**
 * Validate password strength
 */
export const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = []
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long')
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter')
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter')
  }
  
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number')
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Validate email format
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Load user profile from database
 */
export const loadUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // Profile doesn't exist, create default profile
        return await createDefaultProfile(userId)
      }
      throw error
    }

    return data
  } catch (error) {
    handleError(error, { customMessage: 'Failed to load user profile' })
    return null
  }
}

/**
 * Create default user profile
 */
export const createDefaultProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const { data: userData } = await supabase.auth.getUser()
    const user = userData.user

    if (!user) throw new Error('User not found')

    const defaultProfile: Partial<UserProfile> = {
      id: userId,
      email: user.email || '',
      display_name: user.user_metadata?.full_name || '',
      avatar_url: user.user_metadata?.avatar_url || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    const { data, error } = await supabase
      .from('profiles')
      .insert(defaultProfile)
      .select()
      .single()

    if (error) throw error

    return data
  } catch (error) {
    handleError(error, { customMessage: 'Failed to create user profile' })
    return null
  }
}

/**
 * Sign up user with validation
 */
export const signUpUser = async (data: SignUpData): Promise<{ success: boolean; error?: string }> => {
  try {
    // Validate email
    if (!validateEmail(data.email)) {
      return { success: false, error: 'Please enter a valid email address' }
    }

    // Validate password
    const passwordValidation = validatePassword(data.password)
    if (!passwordValidation.isValid) {
      return { success: false, error: passwordValidation.errors[0] }
    }

    // Confirm password match
    if (data.password !== data.confirmPassword) {
      return { success: false, error: 'Passwords do not match' }
    }

    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          full_name: data.fullName || ''
        }
      }
    })

    if (error) throw error

    return { success: true }
  } catch (error) {
    const appError = handleError(error, {
      customMessage: 'Failed to create account',
      showToast: true,
      logError: true
    })
    return { success: false, error: appError.message }
  }
}

/**
 * Sign in user with validation
 */
export const signInUser = async (data: SignInData): Promise<{ success: boolean; user?: User; session?: Session; error?: string }> => {
  try {
    // Validate email
    if (!validateEmail(data.email)) {
      return { success: false, error: 'Please enter a valid email address' }
    }

    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password
    })

    if (error) throw error

    if (authData.user && authData.session) {
      return { 
        success: true, 
        user: authData.user, 
        session: authData.session 
      }
    }

    return { success: false, error: 'Failed to sign in' }
  } catch (error) {
    const appError = handleError(error, {
      customMessage: 'Failed to sign in',
      showToast: true,
      logError: true
    })
    return { success: false, error: appError.message }
  }
}

/**
 * Update user profile with validation
 */
export const updateUserProfile = async (
  userId: string, 
  updates: UpdateProfileData
): Promise<{ success: boolean; profile?: UserProfile; error?: string }> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single()

    if (error) throw error

    return { success: true, profile: data }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to update profile'
    handleError(error, { customMessage: errorMessage })
    return { success: false, error: errorMessage }
  }
}

/**
 * Change user password with validation
 */
export const changeUserPassword = async (data: PasswordChangeData): Promise<{ success: boolean; error?: string }> => {
  try {
    if (data.newPassword !== data.confirmPassword) {
      return { success: false, error: 'New passwords do not match' }
    }

    const passwordValidation = validatePassword(data.newPassword)
    if (!passwordValidation.isValid) {
      return { success: false, error: passwordValidation.errors[0] }
    }

    const { error } = await supabase.auth.updateUser({
      password: data.newPassword
    })

    if (error) throw error

    return { success: true }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to change password'
    handleError(error, { customMessage: errorMessage })
    return { success: false, error: errorMessage }
  }
}

/**
 * Generate mock active sessions (replace with real implementation)
 */
export const generateMockActiveSessions = (currentSession: Session): ActiveSession[] => {
  return [
    {
      id: currentSession.access_token.slice(0, 8),
      device: 'MacBook Pro',
      browser: 'Chrome 120.0',
      location: 'San Francisco, CA',
      lastActive: new Date().toISOString(),
      current: true
    },
    {
      id: 'mock_session_2',
      device: 'iPhone 15',
      browser: 'Safari Mobile',
      location: 'San Francisco, CA',
      lastActive: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      current: false
    }
  ]
}

/**
 * Generate mock login history (replace with real implementation)
 */
export const generateMockLoginHistory = (): LoginHistoryEntry[] => {
  return [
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
}