/**
 * Service layer for authentication operations
 * Handles user authentication, profile management, and session handling
 */

import { supabase, executeOptimizedQuery } from '../lib/supabase'
import { AppError, ErrorType } from '../utils/errorHandling'
import { handleAsyncError } from '../lib/utils'
import { User, Session, AuthError } from '@supabase/supabase-js'
import { UserProfile } from '../types'

export interface SignUpData {
  email: string
  password: string
  firstName?: string
  lastName?: string
}

export interface SignInData {
  email: string
  password: string
}

export interface UpdateProfileData {
  firstName?: string
  lastName?: string
  avatar?: string
  bio?: string
}

export interface UpdatePasswordData {
  currentPassword: string
  newPassword: string
}

export interface AuthState {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
}

/**
 * Service class for authentication operations
 * Encapsulates all business logic related to user authentication and profile management
 */
export class AuthService {
  /**
   * Sign up a new user
   */
  static async signUp(
    data: SignUpData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<{ user: User | null; session: Session | null }> {
    const { signal } = options

    try {
      return await executeOptimizedQuery(
        `signup_${data.email}_${Date.now()}`,
        async () => {
          const { data: authData, error } = await supabase.auth.signUp({
            email: data.email,
            password: data.password,
            options: {
              data: {
                first_name: data.firstName,
                last_name: data.lastName
              }
            }
          })

          if (error) {
            throw new AppError(
              `Sign up failed: ${error.message}`,
              ErrorType.AUTHENTICATION,
              error.name,
              undefined,
              { originalError: error, email: data.email }
            )
          }

          // Create user profile if user was created
          if (authData.user && !error) {
            try {
              await this.createUserProfile(authData.user.id, {
                firstName: data.firstName,
                lastName: data.lastName
              })
            } catch (profileError) {
              console.warn('Failed to create user profile:', profileError)
              // Don't throw here as the user was successfully created
            }
          }

          return {
            user: authData.user,
            session: authData.session
          }
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to sign up user')
    }
  }

  /**
   * Sign in an existing user
   */
  static async signIn(
    data: SignInData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<{ user: User | null; session: Session | null }> {
    const { signal } = options

    try {
      return await executeOptimizedQuery(
        `signin_${data.email}_${Date.now()}`,
        async () => {
          const { data: authData, error } = await supabase.auth.signInWithPassword({
            email: data.email,
            password: data.password
          })

          if (error) {
            throw new AppError(
              `Sign in failed: ${error.message}`,
              ErrorType.AUTHENTICATION,
              error.name,
              undefined,
              { originalError: error, email: data.email }
            )
          }

          return {
            user: authData.user,
            session: authData.session
          }
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to sign in user')
    }
  }

  /**
   * Sign out the current user
   */
  static async signOut(
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    const { signal } = options

    try {
      await executeOptimizedQuery(
        `signout_${Date.now()}`,
        async () => {
          const { error } = await supabase.auth.signOut()

          if (error) {
            throw new AppError(
              `Sign out failed: ${error.message}`,
              ErrorType.AUTHENTICATION,
              error.name,
              undefined,
              { originalError: error }
            )
          }

          return true
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to sign out user')
    }
  }

  /**
   * Get current user session
   */
  static async getCurrentSession(
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<{ user: User | null; session: Session | null }> {
    const { cache = true, cacheTTL = 60000, signal } = options // 1 min cache

    try {
      const cacheKey = `current_session_${Date.now()}`
      
      return await executeOptimizedQuery(
        cacheKey,
        async () => {
          const { data, error } = await supabase.auth.getSession()

          if (error) {
            throw new AppError(
              `Failed to get current session: ${error.message}`,
              ErrorType.AUTHENTICATION,
              error.name,
              undefined,
              { originalError: error }
            )
          }

          return {
            user: data.session?.user || null,
            session: data.session
          }
        },
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to get current session')
    }
  }

  /**
   * Get user profile
   */
  static async getUserProfile(
    userId: string,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<UserProfile | null> {
    const { cache = true, cacheTTL = 300000, signal } = options // 5 min cache

    try {
      const cacheKey = `user_profile_${userId}`
      
      return await executeOptimizedQuery(
        cacheKey,
        async () => {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single()

          if (error) {
            if (error.code === 'PGRST116') {
              // Profile not found, return null
              return null
            }
            throw new AppError(
              `Failed to fetch user profile: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, userId }
            )
          }

          return data
        },
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to get user profile')
    }
  }

  /**
   * Create user profile
   */
  static async createUserProfile(
    userId: string,
    profileData: {
      firstName?: string
      lastName?: string
      avatar?: string
      bio?: string
    },
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<UserProfile> {
    const { signal } = options

    try {
      return await executeOptimizedQuery(
        `create_profile_${userId}`,
        async () => {
          const { data, error } = await supabase
            .from('profiles')
            .insert({
              id: userId,
              first_name: profileData.firstName,
              last_name: profileData.lastName,
              avatar_url: profileData.avatar,
              bio: profileData.bio
            })
            .select()
            .single()

          if (error) {
            throw new AppError(
              `Failed to create user profile: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, userId, profileData }
            )
          }

          return data
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to create user profile')
    }
  }

  /**
   * Update user profile
   */
  static async updateUserProfile(
    userId: string,
    updates: UpdateProfileData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<UserProfile> {
    const { signal } = options

    try {
      return await executeOptimizedQuery(
        `update_profile_${userId}`,
        async () => {
          const updateData: any = {}
          if (updates.firstName !== undefined) updateData.first_name = updates.firstName
          if (updates.lastName !== undefined) updateData.last_name = updates.lastName
          if (updates.avatar !== undefined) updateData.avatar_url = updates.avatar
          if (updates.bio !== undefined) updateData.bio = updates.bio

          const { data, error } = await supabase
            .from('profiles')
            .update(updateData)
            .eq('id', userId)
            .select()
            .single()

          if (error) {
            throw new AppError(
              `Failed to update user profile: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, userId, updates }
            )
          }

          return data
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to update user profile')
    }
  }

  /**
   * Update user password
   */
  static async updatePassword(
    data: UpdatePasswordData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    const { signal } = options

    try {
      await executeOptimizedQuery(
        `update_password_${Date.now()}`,
        async () => {
          // Verify current password by attempting to sign in
          const { data: session } = await supabase.auth.getSession()
          if (!session.session?.user?.email) {
            throw new AppError(
              'No active session found',
              ErrorType.AUTHENTICATION,
              undefined,
              401,
              {}
            )
          }

          // Verify current password
          const { error: verifyError } = await supabase.auth.signInWithPassword({
            email: session.session.user.email,
            password: data.currentPassword
          })

          if (verifyError) {
            throw new AppError(
              'Current password is incorrect',
              ErrorType.AUTHENTICATION,
              verifyError.name,
              401,
              { originalError: verifyError }
            )
          }

          // Update password
          const { error } = await supabase.auth.updateUser({
            password: data.newPassword
          })

          if (error) {
            throw new AppError(
              `Failed to update password: ${error.message}`,
              ErrorType.AUTHENTICATION,
              error.name,
              undefined,
              { originalError: error }
            )
          }

          return true
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to update password')
    }
  }

  /**
   * Send password reset email
   */
  static async resetPassword(
    email: string,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    const { signal } = options

    try {
      await executeOptimizedQuery(
        `reset_password_${email}_${Date.now()}`,
        async () => {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`
          })

          if (error) {
            throw new AppError(
              `Failed to send reset email: ${error.message}`,
              ErrorType.AUTHENTICATION,
              error.name,
              undefined,
              { originalError: error, email }
            )
          }

          return true
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to send password reset email')
    }
  }

  /**
   * Delete user account
   */
  static async deleteAccount(
    userId: string,
    password: string,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    const { signal } = options

    try {
      await executeOptimizedQuery(
        `delete_account_${userId}`,
        async () => {
          // Verify password before deletion
          const { data: session } = await supabase.auth.getSession()
          if (!session.session?.user?.email) {
            throw new AppError(
              'No active session found',
              ErrorType.AUTHENTICATION,
              undefined,
              401,
              {}
            )
          }

          const { error: verifyError } = await supabase.auth.signInWithPassword({
            email: session.session.user.email,
            password
          })

          if (verifyError) {
            throw new AppError(
              'Password verification failed',
              ErrorType.AUTHENTICATION,
              verifyError.name,
              401,
              { originalError: verifyError }
            )
          }

          // Delete user data (this should trigger cascading deletes)
          const { error: profileError } = await supabase
            .from('profiles')
            .delete()
            .eq('id', userId)

          if (profileError) {
            console.warn('Failed to delete user profile:', profileError)
          }

          // Delete auth user (this requires admin privileges in production)
          // In a real app, this would typically be handled by a server-side function
          const { error: authError } = await supabase.auth.admin.deleteUser(userId)

          if (authError) {
            throw new AppError(
              `Failed to delete user account: ${authError.message}`,
              ErrorType.AUTHENTICATION,
              authError.name,
              undefined,
              { originalError: authError, userId }
            )
          }

          return true
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to delete user account')
    }
  }

  /**
   * Refresh the current session
   */
  static async refreshSession(
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<{ user: User | null; session: Session | null }> {
    const { signal } = options

    try {
      return await executeOptimizedQuery(
        `refresh_session_${Date.now()}`,
        async () => {
          const { data, error } = await supabase.auth.refreshSession()

          if (error) {
            throw new AppError(
              `Failed to refresh session: ${error.message}`,
              ErrorType.AUTHENTICATION,
              error.name,
              undefined,
              { originalError: error }
            )
          }

          return {
            user: data.user,
            session: data.session
          }
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to refresh session')
    }
  }

  /**
   * Check if email is available for registration
   */
  static async checkEmailAvailability(
    email: string,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<boolean> {
    const { cache = true, cacheTTL = 60000, signal } = options // 1 min cache

    try {
      const cacheKey = `email_availability_${email}`
      
      return await executeOptimizedQuery(
        cacheKey,
        async () => {
          // This is a simplified check - in production you'd want a proper endpoint
          const { data, error } = await supabase
            .from('profiles')
            .select('id')
            .eq('email', email)
            .limit(1)

          if (error && error.code !== 'PGRST116') {
            throw new AppError(
              `Failed to check email availability: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, email }
            )
          }

          return !data || data.length === 0
        },
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to check email availability')
    }
  }
}

export default AuthService