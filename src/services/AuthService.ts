import { supabase } from '../lib/supabase'
import { BaseService } from './BaseService'
import { AppError, ErrorType } from '../utils/errorHandling'
import type { User, Session } from '@supabase/supabase-js'
import type { UserProfile, SignInData, SignUpData, UpdateProfileData } from '../types'

/**
 * Service for managing authentication and user profiles with optimized queries and caching
 */
class AuthService extends BaseService {
  private static instance: AuthService

  private constructor() {
    super('AuthService')
  }

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService()
    }
    return AuthService.instance
  }

  /**
   * Sign in with email and password
   */
  async signIn(
    data: SignInData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<{ user: User | null; session: Session | null }> {
    this.validateRequired({ email: data.email, password: data.password }, 'signIn')

    return this.executeQuery(
      'signIn',
      async () => {
        const { data: authData, error } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password
        })

        if (error) {
          throw new AppError(
            `Sign in failed: ${error.message}`,
            ErrorType.AUTHENTICATION,
            error.code,
            error.status || 500,
            { email: data.email }
          )
        }

        // Clear any cached user data to ensure fresh data after login
        this.invalidateCachePattern('user_profile_')
        this.invalidateCachePattern('current_session')

        return {
          user: authData.user,
          session: authData.session
        }
      },
      {
        retryCount: 1,
        retryDelay: 500
      }
    )
  }

  /**
   * Sign up with email and password
   */
  async signUp(
    data: SignUpData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<{ user: User | null; session: Session | null }> {
    this.validateRequired({ email: data.email, password: data.password }, 'signUp')

    return this.executeQuery(
      'signUp',
      async () => {
        const { data: authData, error } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
          options: {
              data: {
                user_metadata: {
                  display_name: data.displayName
                }
              }
            }
        })

        if (error) {
          throw new AppError(
            `Sign up failed: ${error.message}`,
            ErrorType.AUTHENTICATION,
            error.code,
            error.status || 500,
            { email: data.email }
          )
        }

        return {
          user: authData.user,
          session: authData.session
        }
      },
      {
        retryCount: 1,
        retryDelay: 500
      }
    )
  }

  /**
   * Sign out the current user
   */
  async signOut(
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    return this.executeQuery(
      'signOut',
      async () => {
        const { error } = await supabase.auth.signOut()

        if (error) {
          throw new AppError(
            `Sign out failed: ${error.message}`,
            ErrorType.AUTHENTICATION,
            error.code,
            error.status || 500
          )
        }

        // Clear all cached data on sign out
        this.clearCache()
      },
      {
        retryCount: 1,
        retryDelay: 300
      }
    )
  }

  /**
   * Get current user session
   */
  async getCurrentSession(
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<{ user: User | null; session: Session | null }> {
    return this.executeQuery(
      'getCurrentSession',
      async () => {
        const { data, error } = await supabase.auth.getSession()

        if (error) {
          throw new AppError(
            `Failed to get current session: ${error.message}`,
            ErrorType.AUTHENTICATION,
            error.code,
            error.status || 500
          )
        }

        return {
          user: data.session?.user || null,
          session: data.session
        }
      },
      {
        useCache: true,
        cacheKey: 'current_session',
        cacheTTL: 60 * 1000, // 1 minute
        retryCount: 2,
        retryDelay: 300
      }
    )
  }

  /**
   * Get user profile
   */
  async getUserProfile(
    userId: string,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<UserProfile | null> {
    this.validateRequired({ userId }, 'getUserProfile')
    const { cache = true } = options

    return this.executeQuery(
      'getUserProfile',
      async () => {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single()

        if (error) {
          if (error.code === 'PGRST116') {
            return null // Profile not found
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
      {
        useCache: cache,
        cacheKey: `user_profile_${userId}`,
        cacheTTL: 5 * 60 * 1000, // 5 minutes
        retryCount: 2,
        retryDelay: 500
      }
    )
  }

  /**
   * Create user profile
   */
  async createUserProfile(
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
    this.validateRequired({ userId }, 'createUserProfile')

    return this.executeQuery(
      'createUserProfile',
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
            { originalError: error, userId }
          )
        }

        return data
      }
    )
  }

  /**
   * Update user profile
   */
  async updateUserProfile(
    userId: string,
    updates: UpdateProfileData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<UserProfile> {
    this.validateRequired({ userId }, 'updateUserProfile')

    return this.executeQuery(
      'updateUserProfile',
      async () => {
        const updateData: any = {}
        if (updates.display_name !== undefined) updateData.display_name = updates.display_name
        if (updates.avatar_url !== undefined) updateData.avatar_url = updates.avatar_url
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
      }
    )
  }

  /**
   * Update user password
   */
  async updatePassword(
    newPassword: string,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    this.validateRequired({ newPassword }, 'updatePassword')

    return this.executeQuery(
      'updatePassword',
      async () => {
        const { error } = await supabase.auth.updateUser({
          password: newPassword
        })

        if (error) {
          throw new AppError(
            `Failed to update password: ${error.message}`,
            ErrorType.AUTHENTICATION,
            error.code,
            error.status || 500
          )
        }
      }
    )
  }

  /**
   * Reset password via email
   */
  async resetPassword(
    email: string,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    this.validateRequired({ email }, 'resetPassword')

    return this.executeQuery(
      'resetPassword',
      async () => {
        const { error } = await supabase.auth.resetPasswordForEmail(email)

        if (error) {
          throw new AppError(
            `Failed to send password reset email: ${error.message}`,
            ErrorType.AUTHENTICATION,
            error.code,
            error.status || 500,
            { email }
          )
        }
      }
    )
  }

  /**
   * Delete user account
   */
  async deleteAccount(
    userId: string,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    this.validateRequired({ userId }, 'deleteAccount')

    return this.executeQuery(
      'deleteAccount',
      async () => {
        // First delete the user profile
        const { error: profileError } = await supabase
          .from('profiles')
          .delete()
          .eq('id', userId)

        if (profileError) {
          throw new AppError(
            `Failed to delete user profile: ${profileError.message}`,
            ErrorType.DATABASE_ERROR,
            profileError.code,
            undefined,
            { originalError: profileError, userId }
          )
        }

        // Then delete all mood entries
        const { error: entriesError } = await supabase
          .from('mood_entries')
          .delete()
          .eq('user_id', userId)

        if (entriesError) {
          throw new AppError(
            `Failed to delete user mood entries: ${entriesError.message}`,
            ErrorType.DATABASE_ERROR,
            entriesError.code,
            undefined,
            { originalError: entriesError, userId }
          )
        }
      }
    )
  }

  /**
   * Refresh current session
   */
  async refreshSession(
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<{ user: User | null; session: Session | null }> {
    return this.executeQuery(
      'refreshSession',
      async () => {
        const { data, error } = await supabase.auth.refreshSession()

        if (error) {
          throw new AppError(
            `Failed to refresh session: ${error.message}`,
            ErrorType.AUTHENTICATION,
            error.code,
            error.status || 500
          )
        }

        return {
          user: data.user,
          session: data.session
        }
      }
    )
  }

  /**
   * Check if email is available for registration
   */
  async checkEmailAvailability(
    email: string,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<boolean> {
    this.validateRequired({ email }, 'checkEmailAvailability')

    return this.executeQuery(
      'checkEmailAvailability',
      async () => {
        // This is a simplified check - in a real app you might want to
        // implement a more sophisticated availability check
        const { data, error } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', email)
          .single()

        if (error && error.code === 'PGRST116') {
          return true // Email not found, so it's available
        }

        if (error) {
          throw new AppError(
            `Failed to check email availability: ${error.message}`,
            ErrorType.DATABASE_ERROR,
            error.code,
            undefined,
            { originalError: error, email }
          )
        }

        return false // Email found, so it's not available
      }
    )
  }
}

export default AuthService