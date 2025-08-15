import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { MoodEntry, MoodStreak } from '../types'
import { withRetry, getConnectionStatus } from '../lib/supabase'
import { AppError, ErrorType, parseError } from '../utils/errorHandling'
import { format, subDays, differenceInDays, startOfDay, endOfDay } from 'date-fns'

// Type definitions for CRUD operations
interface CreateMoodEntryData {
  emotion_type: string
  emotion_intensity: number
  notes?: string
  media_attachments?: {
    file_name: string
    file_type: string
    file_size: number
    storage_path: string
  }[]
}

interface UpdateMoodEntryData {
  emotion_type?: string
  emotion_intensity?: number
  notes?: string
}

export function useMoodEntries() {
  const [entries, setEntries] = useState<MoodEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const abortControllerRef = useRef<AbortController | null>(null)

  const fetchEntries = useCallback(async () => {
    if (!user) {
      setEntries([])
      return
    }

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller for this request
    abortControllerRef.current = new AbortController()
    const signal = abortControllerRef.current.signal

    setLoading(true)
    setError(null)

    try {
      const result = await withRetry(
        async () => {
          // Check if request was aborted
          if (signal.aborted) {
            throw new AppError('Request cancelled', ErrorType.CLIENT, 'ABORTED')
          }

          const { data, error } = await supabase
            .from('mood_entries')
            .select(`
              *,
              media_attachments (
                id,
                file_name,
                file_type,
                file_size,
                storage_path
              )
            `)
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            // Note: abortSignal is not supported in this version of Supabase client

          if (error) throw error
          return data || []
        },
        3, // maxRetries
        1000, // delay
        signal // pass signal to withRetry
      )

      // Only update state if request wasn't aborted
      if (!signal.aborted) {
        setEntries(result)
      }
    } catch (err: any) {
      // Don't show error if request was intentionally aborted
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || signal.aborted) {
        return
      }

      const connectionStatus = getConnectionStatus()
      if (!connectionStatus.isOnline) {
        setError('No internet connection. Please check your network and try again.')
      } else if (err?.message?.includes('net::ERR_ABORTED')) {
        setError('Request was cancelled. Please try again.')
      } else {
        console.error('Error fetching mood entries:', err)
        const appError = parseError(err)
        setError(appError.type === ErrorType.NETWORK 
          ? 'Network error. Please check your connection and try again.'
          : 'Failed to load mood entries. Please try again.'
        )
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false)
      }
    }
  }, [user])

  const createEntry = useCallback(async (entryData: CreateMoodEntryData) => {
    if (!user) return null

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller for this request
    abortControllerRef.current = new AbortController()
    const signal = abortControllerRef.current.signal

    setLoading(true)
    setError(null)

    try {
      const connectionStatus = getConnectionStatus()
      if (!connectionStatus.isOnline) {
        throw new AppError('No internet connection', ErrorType.NETWORK)
      }

      const newEntry = {
        user_id: user.id,
        emotion_type: entryData.emotion_type,
        emotion_intensity: entryData.emotion_intensity,
        notes: entryData.notes || '',
        created_at: new Date().toISOString(),
      }

      const { data, error } = await withRetry(
        async () => {
          if (signal.aborted) {
            throw new AppError('Request cancelled', ErrorType.CLIENT, 'ABORTED')
          }
          return await supabase
            .from('mood_entries')
            .insert([newEntry])
            .select()
            .single()
            // Note: abortSignal is not supported in this version of Supabase client
        },
        3,
        1000,
        signal
      )

      if (error) throw error

      // If there are media attachments, create them
      if (entryData.media_attachments?.length && data) {
        const mediaAttachments = entryData.media_attachments.map(attachment => ({
          ...attachment,
          entry_id: data.id,
          user_id: user.id,
        }))

        const { error: mediaError } = await withRetry(
          async () => {
            if (signal.aborted) {
              throw new AppError('Request cancelled', ErrorType.CLIENT, 'ABORTED')
            }
            return await supabase
              .from('media_attachments')
              .insert(mediaAttachments)
              // Note: abortSignal is not supported in this version of Supabase client
          },
          3,
          1000,
          signal
        )

        if (mediaError) throw mediaError
      }

      // Only refresh entries if request wasn't aborted
      if (!signal.aborted) {
        // Refresh entries after creating a new one
        fetchEntries()
      }

      return data
    } catch (err: any) {
      // Don't show error if request was intentionally aborted
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || signal.aborted) {
        return null
      }

      const appError = parseError(err)
      console.error('Error creating mood entry:', appError.toJSON ? appError.toJSON() : err)
      
      if (appError.type === ErrorType.NETWORK) {
        setError('No internet connection. Please check your network and try again.')
      } else if (err?.message?.includes('net::ERR_ABORTED')) {
        setError('Request was cancelled. Please try again.')
      } else {
        setError('Failed to create entry. Please try again.')
      }
      
      return null
    } finally {
      if (!signal.aborted) {
        setLoading(false)
      }
    }
  }, [user, fetchEntries])

  const updateEntry = useCallback(async (id: string, updates: UpdateMoodEntryData) => {
    if (!user) return null

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller for this request
    abortControllerRef.current = new AbortController()
    const signal = abortControllerRef.current.signal

    setLoading(true)
    setError(null)

    try {
      const connectionStatus = getConnectionStatus()
      if (!connectionStatus.isOnline) {
        throw new AppError('No internet connection', ErrorType.NETWORK)
      }

      const { data, error } = await withRetry(
        async () => {
          if (signal.aborted) {
            throw new AppError('Request cancelled', ErrorType.CLIENT, 'ABORTED')
          }
          return await supabase
            .from('mood_entries')
            .update(updates)
            .eq('id', id)
            .eq('user_id', user.id)
            .select()
            .single()
            // .abortSignal(signal) // Method not supported in current Supabase client version
        },
        3,
        1000,
        signal
      )

      if (error) throw error

      // Only refresh entries if request wasn't aborted
      if (!signal.aborted) {
        // Refresh entries after update
        fetchEntries()
      }

      return data
    } catch (err: any) {
      // Don't show error if request was intentionally aborted
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || signal.aborted) {
        return null
      }

      const appError = parseError(err)
      console.error('Error updating mood entry:', appError.toJSON ? appError.toJSON() : err)
      
      if (appError.type === ErrorType.NETWORK) {
        setError('No internet connection. Please check your network and try again.')
      } else if (err?.message?.includes('net::ERR_ABORTED')) {
        setError('Request was cancelled. Please try again.')
      } else {
        setError('Failed to update entry. Please try again.')
      }
      
      return null
    } finally {
      if (!signal.aborted) {
        setLoading(false)
      }
    }
  }, [user, fetchEntries])

  const deleteEntry = useCallback(async (id: string) => {
    if (!user) return false

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller for this request
    abortControllerRef.current = new AbortController()
    const signal = abortControllerRef.current.signal

    setLoading(true)
    setError(null)

    try {
      const connectionStatus = getConnectionStatus()
      if (!connectionStatus.isOnline) {
        throw new AppError('No internet connection', ErrorType.NETWORK)
      }

      // First delete any associated media attachments
      const { error: mediaError } = await withRetry(
        async () => {
          if (signal.aborted) {
            throw new AppError('Request cancelled', ErrorType.CLIENT, 'ABORTED')
          }
          return await supabase
            .from('media_attachments')
            .delete()
            .eq('entry_id', id)
            .eq('user_id', user.id)
            .abortSignal(signal)
        },
        3,
        1000,
        signal
      )

      if (mediaError) throw mediaError

      // Then delete the entry itself
      const { error } = await withRetry(
        async () => {
          if (signal.aborted) {
            throw new AppError('Request cancelled', ErrorType.CLIENT, 'ABORTED')
          }
          return await supabase
            .from('mood_entries')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id)
            .abortSignal(signal)
        },
        3,
        1000,
        signal
      )

      if (error) throw error

      // Only refresh entries if request wasn't aborted
      if (!signal.aborted) {
        // Refresh entries after deletion
        fetchEntries()
      }

      return true
    } catch (err: any) {
      // Don't show error if request was intentionally aborted
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || signal.aborted) {
        return false
      }

      const appError = parseError(err)
      console.error('Error deleting mood entry:', appError.toJSON ? appError.toJSON() : err)
      
      if (appError.type === ErrorType.NETWORK) {
        setError('No internet connection. Please check your network and try again.')
      } else if (err?.message?.includes('net::ERR_ABORTED')) {
        setError('Request was cancelled. Please try again.')
      } else {
        setError('Failed to delete entry. Please try again.')
      }
      
      return false
    } finally {
      if (!signal.aborted) {
        setLoading(false)
      }
    }
  }, [user, fetchEntries])

  const getMoodStreak = useCallback(async (): Promise<MoodStreak> => {
    if (!user) {
      return { current_streak: 0, longest_streak: 0, last_entry_date: '' }
    }

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller for this request
    abortControllerRef.current = new AbortController()
    const signal = abortControllerRef.current.signal

    setLoading(true)
    setError(null)

    try {
      const connectionStatus = getConnectionStatus()
      if (!connectionStatus.isOnline) {
        throw new AppError('No internet connection', ErrorType.NETWORK)
      }

      // Get all entries ordered by date with retry logic
      const { data, error } = await withRetry(
        async () => {
          if (signal.aborted) {
            throw new AppError('Request cancelled', ErrorType.CLIENT, 'ABORTED')
          }
          return await supabase
            .from('mood_entries')
            .select('created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .abortSignal(signal)
        },
        2,
        500,
        signal
      )

      if (error) throw error

      if (!data || data.length === 0) {
        return { current_streak: 0, longest_streak: 0, last_entry_date: '' }
      }

      // Calculate streaks
      const dates = data.map(entry => format(new Date(entry.created_at), 'yyyy-MM-dd'))
      const uniqueDates = [...new Set(dates)].sort((a, b) => b.localeCompare(a))

      let currentStreak = 0
      let longestStreak = 0
      let tempStreak = 0
      const today = format(new Date(), 'yyyy-MM-dd')
      const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd')

      // Check if there's an entry today or yesterday to start counting
      if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
        let checkDate = new Date()
        if (uniqueDates[0] === yesterday) {
          checkDate = subDays(new Date(), 1)
        }

        // Count consecutive days
        for (let i = 0; i < uniqueDates.length; i++) {
          const expectedDate = format(subDays(checkDate, i), 'yyyy-MM-dd')
          if (uniqueDates[i] === expectedDate) {
            currentStreak++
            tempStreak++
          } else {
            break
          }
        }
      }

      // Calculate longest streak
      tempStreak = 1
      for (let i = 1; i < uniqueDates.length; i++) {
        const prevDate = new Date(uniqueDates[i - 1])
        const currDate = new Date(uniqueDates[i])
        const dayDiff = Math.abs((prevDate.getTime() - currDate.getTime()) / (1000 * 60 * 60 * 24))

        if (dayDiff === 1) {
          tempStreak++
        } else {
          longestStreak = Math.max(longestStreak, tempStreak)
          tempStreak = 1
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak, currentStreak)

      return {
        current_streak: currentStreak,
        longest_streak: longestStreak,
        last_entry_date: data[0].created_at,
      }
    } catch (err: any) {
      // Don't show error if request was intentionally aborted
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || signal.aborted) {
        return { current_streak: 0, longest_streak: 0, last_entry_date: '' }
      }

      const appError = parseError(err)
      console.error('Error calculating mood streak:', appError.toJSON ? appError.toJSON() : err)
      
      if (appError.type === ErrorType.NETWORK) {
        setError('No internet connection. Please check your network and try again.')
      } else if (err?.message?.includes('net::ERR_ABORTED')) {
        setError('Request was cancelled. Please try again.')
      } else {
        setError('Failed to calculate mood streak. Please try again.')
      }
      
      return { current_streak: 0, longest_streak: 0, last_entry_date: '' }
    } finally {
      if (!signal.aborted) {
        setLoading(false)
      }
    }
  }, [user])

  const getRecentEntries = useCallback(async (days: number = 7): Promise<MoodEntry[]> => {
    if (!user) return []

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller for this request
    abortControllerRef.current = new AbortController()
    const signal = abortControllerRef.current.signal

    setLoading(true)
    setError(null)

    try {
      const connectionStatus = getConnectionStatus()
      if (!connectionStatus.isOnline) {
        throw new AppError('No internet connection', ErrorType.NETWORK)
      }

      const startDate = startOfDay(subDays(new Date(), days))
      const endDate = endOfDay(new Date())

      const { data, error } = await withRetry(
        async () => {
          if (signal.aborted) {
            throw new AppError('Request cancelled', ErrorType.CLIENT, 'ABORTED')
          }
          return await supabase
            .from('mood_entries')
            .select(`
              *,
              media_attachments (*)
            `)
            .eq('user_id', user.id)
            .gte('created_at', startDate.toISOString())
            .lte('created_at', endDate.toISOString())
            .order('created_at', { ascending: false })
            .abortSignal(signal)
        },
        2,
        500,
        signal
      )

      if (error) throw error
      return data || []
    } catch (err: any) {
      // Don't show error if request was intentionally aborted
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || signal.aborted) {
        return []
      }

      const appError = parseError(err)
      console.error('Error fetching recent entries:', appError.toJSON ? appError.toJSON() : err)
      
      if (appError.type === ErrorType.NETWORK) {
        setError('No internet connection. Please check your network and try again.')
      } else if (err?.message?.includes('net::ERR_ABORTED')) {
        setError('Request was cancelled. Please try again.')
      } else {
        setError('Failed to fetch recent entries. Please try again.')
      }
      
      return []
    } finally {
      if (!signal.aborted) {
        setLoading(false)
      }
    }
  }, [user])

  useEffect(() => {
    if (user) {
      fetchEntries()
    } else {
      setEntries([])
      setLoading(false)
      setError(null)
    }
    
    // Cleanup function to abort any pending requests when component unmounts
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [user, fetchEntries])

  return {
    entries,
    loading,
    error,
    fetchEntries,
    createEntry,
    updateEntry,
    deleteEntry,
    getMoodStreak,
    getRecentEntries,
  }
}