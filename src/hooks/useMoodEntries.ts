import { useState, useEffect } from 'react'
import { supabase, withRetry, getConnectionStatus } from '../lib/supabase'
import { MoodEntry, MoodStreak, EmotionType } from '../types'
import { useAuth } from '../contexts/AuthContext'
import { format, subDays, startOfDay, endOfDay } from 'date-fns'

export const useMoodEntries = () => {
  const { user, session, loading: authLoading } = useAuth()
  const [entries, setEntries] = useState<MoodEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEntries = async (limit?: number) => {
    if (!user || !session || authLoading) return

    try {
      setLoading(true)
      setError(null)
      
      const { isOnline } = getConnectionStatus()
      if (!isOnline) {
        throw new Error('No internet connection')
      }

      const { data, error } = await withRetry(async () => {
        let query = supabase
          .from('mood_entries')
          .select(`
            *,
            media_attachments (*)
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (limit) {
          query = query.limit(limit)
        }

        return await query
      }, 3, 1000)

      if (error) throw error
      setEntries(data || [])
    } catch (err: any) {
      console.error('Error fetching mood entries:', err)
      const errorMessage = err.message?.includes('No internet') 
        ? 'No internet connection. Please check your network.'
        : 'Failed to fetch entries. Please try again.'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const createEntry = async (entryData: {
    emotion: EmotionType
    text_content?: string
    mood_intensity: number
  }) => {
    if (!user || !session || authLoading) throw new Error('User not authenticated')

    try {
      const { data, error } = await withRetry(async () => {
        return await supabase
          .from('mood_entries')
          .insert({
            user_id: user.id,
            ...entryData,
          })
          .select()
          .single()
      }, 3, 1000)

      if (error) throw error
      
      // Refresh entries
      await fetchEntries()
      return data
    } catch (err: any) {
      console.error('Error creating mood entry:', err)
      const errorMessage = err.message?.includes('No internet') 
        ? 'No internet connection. Entry not saved.'
        : 'Failed to create entry'
      throw new Error(errorMessage)
    }
  }

  const updateEntry = async (id: string, updates: Partial<MoodEntry>) => {
    if (!user || !session || authLoading) throw new Error('User not authenticated')

    try {
      const { data, error } = await withRetry(async () => {
        return await supabase
          .from('mood_entries')
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id)
          .eq('user_id', user.id)
          .select()
          .single()
      }, 3, 1000)

      if (error) throw error
      
      // Refresh entries
      await fetchEntries()
      return data
    } catch (err: any) {
      console.error('Error updating mood entry:', err)
      const errorMessage = err.message?.includes('No internet') 
        ? 'No internet connection. Changes not saved.'
        : 'Failed to update entry'
      throw new Error(errorMessage)
    }
  }

  const deleteEntry = async (id: string) => {
    if (!user || !session || authLoading) throw new Error('User not authenticated')

    try {
      const { error } = await withRetry(async () => {
        return await supabase
          .from('mood_entries')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id)
      }, 3, 1000)

      if (error) throw error
      
      // Refresh entries
      await fetchEntries()
    } catch (err: any) {
      console.error('Error deleting mood entry:', err)
      const errorMessage = err.message?.includes('No internet') 
        ? 'No internet connection. Entry not deleted.'
        : 'Failed to delete entry'
      throw new Error(errorMessage)
    }
  }

  const getMoodStreak = async (): Promise<MoodStreak> => {
    if (!user || !session || authLoading) {
      return { current_streak: 0, longest_streak: 0, last_entry_date: '' }
    }

    try {
      // Get all entries ordered by date with retry logic
      const { data, error } = await withRetry(async () => {
        return await supabase
          .from('mood_entries')
          .select('created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
      }, 2, 500)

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
    } catch (err) {
      console.error('Error calculating mood streak:', err)
      return { current_streak: 0, longest_streak: 0, last_entry_date: '' }
    }
  }

  const getRecentEntries = async (days: number = 7): Promise<MoodEntry[]> => {
    if (!user || !session || authLoading) return []

    try {
      const startDate = startOfDay(subDays(new Date(), days))
      const endDate = endOfDay(new Date())

      const { data, error } = await withRetry(async () => {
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
      }, 2, 500)

      if (error) throw error
      return data || []
    } catch (err: any) {
      console.error('Error fetching recent entries:', err)
      return []
    }
  }

  useEffect(() => {
    if (user && session && !authLoading) {
      fetchEntries()
    } else if (!authLoading && !user) {
      setEntries([])
      setLoading(false)
    }
  }, [user, session, authLoading])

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