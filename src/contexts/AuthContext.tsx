import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase, withRetry, getConnectionStatus } from '../lib/supabase'

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  signUp: (email: string, password: string) => Promise<{ error: any }>
  signIn: (email: string, password: string) => Promise<{ error: any }>
  signOut: () => Promise<{ error: any }>
  resetPassword: (email: string) => Promise<{ error: any }>
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: React.ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session with retry logic
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await withRetry(
          () => supabase.auth.getSession(),
          2, // Fewer retries for initial load
          500 // Shorter delay
        )
        
        if (error) {
          console.error('Failed to get initial session:', error)
        }
        
        setSession(session)
        setUser(session?.user ?? null)
      } catch (error) {
        console.error('Auth initialization failed:', error)
        // Set to null state if completely failed
        setSession(null)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    initializeAuth()

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event)
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
      
      // Handle network reconnection
      if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed successfully')
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const signUp = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      })
      
      if (error) {
        return { error }
      }
      
      // If user is created but not confirmed, that's expected
      if (data.user && !data.user.email_confirmed_at) {
        return { error: null }
      }
      
      // If user is confirmed, try to create preferences manually as fallback
      if (data.user && data.user.email_confirmed_at) {
        try {
          const { error: prefsError } = await supabase
            .from('user_preferences')
            .insert({
              user_id: data.user.id,
              notification_settings: { daily_reminder: true, reminder_time: '20:00' },
              privacy_settings: { data_sharing: false, analytics: true },
              timezone: 'UTC'
            })
          
          // Don't fail signup if preferences creation fails
          if (prefsError) {
            console.warn('Failed to create user preferences:', prefsError)
          }
        } catch (prefsError) {
          console.warn('Error creating user preferences:', prefsError)
        }
      }
      
      return { error: null }
    } catch (err) {
      return { error: { message: 'Database error saving new user' } }
    }
  }

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await withRetry(
        () => supabase.auth.signInWithPassword({ email, password }),
        3,
        1000
      )
      return { error }
    } catch (error: any) {
      console.error('Sign in failed after retries:', error)
      return { error: error.message?.includes('No internet') 
        ? { message: 'No internet connection. Please check your network and try again.' }
        : error
      }
    }
  }

  const signOut = async () => {
    try {
      const { error } = await withRetry(
        () => supabase.auth.signOut(),
        2, // Fewer retries for sign out
        500
      )
      return { error }
    } catch (error: any) {
      console.error('Sign out failed after retries:', error)
      // Clear local state even if sign out fails
      setSession(null)
      setUser(null)
      return { error }
    }
  }

  const resetPassword = async (email: string) => {
    try {
      const { error } = await withRetry(
        () => supabase.auth.resetPasswordForEmail(email),
        3,
        1000
      )
      return { error }
    } catch (error: any) {
      console.error('Password reset failed after retries:', error)
      return { error: error.message?.includes('No internet') 
        ? { message: 'No internet connection. Please check your network and try again.' }
        : error
      }
    }
  }

  const value: AuthContextType = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    resetPassword,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}