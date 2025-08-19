import { supabase } from '../lib/supabase'
import { BaseService } from './BaseService'
import { AppError, ErrorType, parseError } from '../utils/errorHandling'
import type {
  MoodEntry,
  CreateMoodEntryData,
  UpdateMoodEntryData,
  MoodEntryStats,
  EmotionType,
  MediaAttachment
} from '../types'

/**
 * Service for managing mood entries with optimized queries and caching
 */
class MoodEntryService extends BaseService {
  private static instance: MoodEntryService

  private constructor() {
    super('MoodEntryService')
  }

  static getInstance(): MoodEntryService {
    if (!MoodEntryService.instance) {
      MoodEntryService.instance = new MoodEntryService()
    }
    return MoodEntryService.instance
  }

  /**
   * Get mood entries for a user with filtering and pagination
   */
  async getMoodEntries(
    userId: string,
    options: {
      limit?: number
      offset?: number
      startDate?: Date
      endDate?: Date
      emotions?: EmotionType[]
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<{ entries: MoodEntry[]; totalCount: number }> {
    this.validateRequired({ userId }, 'getMoodEntries')
    const { limit = 20, offset = 0, cache = true } = options

    const cacheKey = `mood_entries_${userId}_${limit}_${offset}_${options.startDate?.toISOString() || ''}_${options.endDate?.toISOString() || ''}_${options.emotions?.join(',') || ''}`

    return this.executeQuery(
      'getMoodEntries',
      async () => {
        let query = supabase
          .from('mood_entries')
          .select('*, media_attachments(*)', { count: 'exact' })
          .eq('user_id', userId)

        if (options.startDate) {
          query = query.gte('created_at', options.startDate.toISOString())
        }
        if (options.endDate) {
          query = query.lte('created_at', options.endDate.toISOString())
        }
        if (options.emotions && options.emotions.length > 0) {
          query = query.in('emotion', options.emotions)
        }

        const { data: entries, error, count } = await query
          .order('created_at', { ascending: false })
          .range(offset, offset + limit - 1)

        if (error) {
          throw new AppError(
            `Failed to fetch mood entries: ${error.message}`,
            ErrorType.DATABASE_ERROR,
            error.code,
            undefined,
            { originalError: error, userId, options }
          )
        }

        return {
          entries: entries || [],
          totalCount: count || 0
        }
      },
      { 
        useCache: cache, 
        cacheKey,
        retryCount: 2,
        retryDelay: 500
      }
    )
  }

  /**
   * Create a new mood entry
   */
  async createMoodEntry(
    userId: string,
    data: CreateMoodEntryData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<MoodEntry> {
    this.validateRequired({ userId, emotion: data.emotion, intensity: data.intensity }, 'createMoodEntry')

    return this.executeQuery(
      'createMoodEntry',
      async () => {
        const entryData = {
          ...data,
          user_id: userId
        }

        const { data: entry, error } = await supabase
          .from('mood_entries')
          .insert(entryData)
          .select()
          .single()

        if (error) {
          throw new AppError(
            `Failed to create mood entry: ${error.message}`,
            ErrorType.DATABASE_ERROR,
            error.code,
            undefined,
            { originalError: error, data: entryData }
          )
        }

        // Invalidate related cache entries
        this.invalidateCachePattern(`mood_entries_${userId}_`)
        this.invalidateCachePattern(`mood_stats_${userId}_`)

        return entry
      },
      {
        retryCount: 1,
        retryDelay: 300
      }
    )
  }

  /**
   * Update an existing mood entry
   */
  async updateMoodEntry(
    entryId: string,
    data: Omit<UpdateMoodEntryData, 'id'>
  ): Promise<MoodEntry> {
    this.validateRequired({ entryId, data }, 'updateMoodEntry')

    return this.executeQuery(
      'updateMoodEntry',
      async () => {
        const updateData = {
          ...data,
          updated_at: new Date().toISOString()
        }

        const { data: result, error } = await supabase
          .from('mood_entries')
          .update(updateData)
          .eq('id', entryId)
          .select()
          .single()

        if (error) {
          throw parseError(error)
        }

        if (!result) {
          throw new AppError(
            'Mood entry not found or update failed',
            ErrorType.NOT_FOUND,
            'UPDATE_FAILED',
            404
          )
        }

        // Invalidate related cache entries
        this.invalidateCachePattern(`mood_entries_${result.user_id}_`)
        this.invalidateCachePattern(`mood_stats_${result.user_id}_`)
        this.clearCacheEntry(`mood_entry_${entryId}`)

        return result
      },
      {
        retryCount: 1,
        retryDelay: 300
      }
    )
  }

  /**
   * Delete a mood entry
   */
  async deleteMoodEntry(entryId: string): Promise<void> {
    this.validateRequired({ entryId }, 'deleteMoodEntry')

    return this.executeQuery(
      'deleteMoodEntry',
      async () => {
        // First get the entry to know which user's cache to invalidate
        const { data: entry } = await supabase
          .from('mood_entries')
          .select('user_id')
          .eq('id', entryId)
          .single()

        const { error } = await supabase
          .from('mood_entries')
          .delete()
          .eq('id', entryId)

        if (error) {
          throw parseError(error)
        }

        // Invalidate related cache entries
        if (entry?.user_id) {
          this.invalidateCachePattern(`mood_entries_${entry.user_id}_`)
          this.invalidateCachePattern(`mood_stats_${entry.user_id}_`)
        }
        this.clearCacheEntry(`mood_entry_${entryId}`)
      },
      {
        retryCount: 1,
        retryDelay: 300
      }
    )
  }

  /**
   * Get mood entry statistics
   */
  async getMoodStats(
    userId: string,
    dateRange?: { startDate: Date; endDate: Date },
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<MoodEntryStats> {
    this.validateRequired({ userId }, 'getMoodStats')
    const { cache = true } = options

    const cacheKey = `mood_stats_${userId}_${dateRange ? `${dateRange.startDate.toISOString()}_${dateRange.endDate.toISOString()}` : 'all'}`
    
    return this.executeQuery(
      'getMoodStats',
      async () => {
        let query = supabase
          .from('mood_entries')
          .select('emotion, intensity, created_at')
          .eq('user_id', userId)

        if (dateRange) {
          query = query
            .gte('created_at', dateRange.startDate.toISOString())
            .lte('created_at', dateRange.endDate.toISOString())
        }

        const { data: entries, error } = await query.order('created_at', { ascending: false })

        if (error) {
          throw new AppError(
            `Failed to fetch mood statistics: ${error.message}`,
            ErrorType.DATABASE_ERROR,
            error.code,
            undefined,
            { originalError: error, userId, dateRange }
          )
        }

        return this.calculateMoodStats(entries || [])
      },
      { useCache: cache, cacheKey }
    )
  }

  /**
   * Get a single mood entry by ID
   */
  async getMoodEntry(
    entryId: string,
    userId: string,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<MoodEntry | null> {
    this.validateRequired({ entryId, userId }, 'getMoodEntry')
    const { cache = true } = options

    return this.executeQuery(
      'getMoodEntry',
      async () => {
        const { data, error } = await supabase
          .from('mood_entries')
          .select('*, media_attachments(*)')
          .eq('id', entryId)
          .single()

        if (error) {
          if (error.code === 'PGRST116') {
            return null // Entry not found
          }
          throw new AppError(
            `Failed to fetch mood entry: ${error.message}`,
            ErrorType.DATABASE_ERROR,
            error.code,
            undefined,
            { originalError: error, entryId }
          )
        }

        return data
      },
      { useCache: cache, cacheKey: `mood_entry_${entryId}` }
    )
  }

  /**
   * Search mood entries with text query
   */
  async searchMoodEntries(
    userId: string,
    query: string,
    options: {
      limit?: number
      offset?: number
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<{ entries: MoodEntry[]; totalCount: number }> {
    this.validateRequired({ userId, query }, 'searchMoodEntries')
    const { limit = 20, offset = 0, cache = true } = options

    return this.executeQuery(
      'searchMoodEntries',
      async () => {
        const { data: entries, error: entriesError, count } = await supabase
          .from('mood_entries')
          .select('*, media_attachments(*)', { count: 'exact' })
          .eq('user_id', userId)
          .or(`notes.ilike.%${query}%,tags.cs.{"${query}"}`)
          .order('created_at', { ascending: false })
          .range(offset, offset + limit - 1)

        if (entriesError) {
          throw new AppError(
            `Failed to search mood entries: ${entriesError.message}`,
            ErrorType.DATABASE_ERROR,
            entriesError.code,
            undefined,
            { originalError: entriesError, query, userId, limit, offset }
          )
        }

        return {
          entries: entries || [],
          totalCount: count || 0
        }
      },
      { useCache: cache, cacheKey: `search_mood_entries_${userId}_${query}_${limit}_${offset}` }
    )
  }

  /**
   * Get media attachments for a mood entry
   */
  async getMediaAttachments(
    entryId: string,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<MediaAttachment[]> {
    this.validateRequired({ entryId }, 'getMediaAttachments')
    const { cache = true, cacheTTL, signal } = options

    return this.executeQuery(
      'getMediaAttachments',
      async () => {
        const { data, error } = await supabase
          .from('media_attachments')
          .select('*')
          .eq('mood_entry_id', entryId)
          .order('created_at', { ascending: true })

        if (error) {
          throw new AppError(
            `Failed to fetch media attachments: ${error.message}`,
            ErrorType.DATABASE_ERROR,
            error.code,
            undefined,
            { originalError: error, entryId }
          )
        }

        return data || []
      },
      { 
        useCache: cache, 
        cacheKey: `media_attachments_${entryId}`, 
        cacheTTL, 
        signal,
        retryCount: 2,
        retryDelay: 500
      }
    )
  }

  /**
   * Calculate mood statistics from entries
   */
  private calculateMoodStats(entries: Array<{ emotion: EmotionType; intensity: number; created_at: string }>): MoodEntryStats {
    if (entries.length === 0) {
      return {
        totalEntries: 0,
        currentStreak: 0,
        longestStreak: 0,
        averageIntensity: 0,
        mostCommonEmotion: null,
        entriesThisWeek: 0,
        entriesThisMonth: 0
      }
    }

    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const entriesThisWeek = entries.filter(
      entry => new Date(entry.created_at) >= weekAgo
    ).length

    const entriesThisMonth = entries.filter(
      entry => new Date(entry.created_at) >= monthAgo
    ).length

    const averageIntensity = entries.reduce(
      (sum, entry) => sum + entry.intensity, 0
    ) / entries.length

    // Calculate emotion distribution
    const emotionCounts = entries.reduce((acc, entry) => {
      acc[entry.emotion] = (acc[entry.emotion] || 0) + 1
      return acc
    }, {} as Record<EmotionType, number>)

    const mostCommonEmotion = Object.entries(emotionCounts)
      .sort(([, a], [, b]) => b - a)[0]?.[0] as EmotionType || null

    // Calculate streaks (simplified version)
    const sortedEntries = entries.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    
    let currentStreak = 0
    let longestStreak = 0
    let tempStreak = 0
    
    // Simple streak calculation based on consecutive days
    const entryDates = sortedEntries.map(entry => 
      new Date(entry.created_at).toDateString()
    )
    
    const uniqueDates = [...new Set(entryDates)]
    
    for (let i = 0; i < uniqueDates.length; i++) {
      const currentDate = new Date(uniqueDates[i])
      const expectedDate = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      
      if (currentDate.toDateString() === expectedDate.toDateString()) {
        currentStreak++
        tempStreak++
      } else {
        break
      }
    }
    
    longestStreak = Math.max(currentStreak, tempStreak)

    return {
      totalEntries: entries.length,
      currentStreak,
      longestStreak,
      averageIntensity: Math.round(averageIntensity * 10) / 10,
      mostCommonEmotion,
      entriesThisWeek,
      entriesThisMonth
    }
  }
}

export default MoodEntryService