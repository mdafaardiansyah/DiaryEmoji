import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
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

      const { data, error } = await query

      if (error) throw error
      setEntries(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch entries')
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
      const { data, error } = await supabase
        .from('mood_entries')
        .insert({
          user_id: user.id,
          ...entryData,
        })
        .select()
        .single()

      if (error) throw error
      
      // Refresh entries
      await fetchEntries()
      return data
    } catch (err) {
      throw err instanceof Error ? err : new Error('Failed to create entry')
    }
  }

  const updateEntry = async (id: string, updates: Partial<MoodEntry>) => {
    if (!user || !session || authLoading) throw new Error('User not authenticated')

    try {
      const { data, error } = await supabase
        .from('mood_entries')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single()

      if (error) throw error
      
      // Refresh entries
      await fetchEntries()
      return data
    } catch (err) {
      throw err instanceof Error ? err : new Error('Failed to update entry')
    }
  }

  const deleteEntry = async (id: string) => {
    if (!user || !session || authLoading) throw new Error('User not authenticated')

    try {
      const { error } = await supabase
        .from('mood_entries')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)

      if (error) throw error
      
      // Refresh entries
      await fetchEntries()
    } catch (err) {
      throw err instanceof Error ? err : new Error('Failed to delete entry')
    }
  }

  const getMoodStreak = async (): Promise<MoodStreak> => {
    if (!user || !session || authLoading) {
      return { current_streak: 0, longest_streak: 0, last_entry_date: '' }
    }

    try {
      // Get all entries ordered by date
      const { data, error } = await supabase
        .from('mood_entries')
        .select('created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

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

  const getRecentEntries = async (limit: number = 5) => {
    await fetchEntries(limit)
    return entries.slice(0, limit)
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