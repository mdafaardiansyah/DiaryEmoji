/**
 * Service layer for mood entry operations
 * Provides centralized business logic and data access for mood entries
 */

import { supabase, executeOptimizedQuery, executeBatchQueries } from '../lib/supabase'
import { AppError, ErrorType } from '../utils/errorHandling'
import { handleAsyncError } from '../lib/utils'
import { MoodEntry, EmotionType, MoodIntensity, MediaAttachment } from '../types'


export interface CreateMoodEntryData {
  emotion: EmotionType
  intensity: MoodIntensity
  notes?: string
  tags?: string[]
  user_id: string
}

export interface UpdateMoodEntryData extends Partial<CreateMoodEntryData> {
  id: string
}

export interface MoodEntryFilters {
  startDate?: Date
  endDate?: Date
  emotions?: EmotionType[]
  intensityRange?: [number, number]
  tags?: string[]
  hasNotes?: boolean
  hasMedia?: boolean
  searchText?: string
}

export interface PaginationOptions {
  page?: number
  limit?: number
  orderBy?: string
  orderDirection?: 'asc' | 'desc'
}

export interface MoodEntryStats {
  totalEntries: number
  currentStreak: number
  longestStreak: number
  averageIntensity: number
  mostCommonEmotion: EmotionType | null
  entriesThisWeek: number
  entriesThisMonth: number
}

/**
 * Service class for mood entry operations
 * Encapsulates all business logic related to mood entries
 */
export class MoodEntryService {
  /**
   * Fetch mood entries with optional filtering and pagination
   */
  static async getMoodEntries(
    userId: string,
    filters: MoodEntryFilters = {},
    pagination: PaginationOptions = {},
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<{ entries: MoodEntry[]; totalCount: number }> {
    const { cache = true, cacheTTL = 300000, signal } = options // 5 min cache
    const { page = 1, limit = 50, orderBy = 'created_at', orderDirection = 'desc' } = pagination

    try {
      const cacheKey = `mood_entries_${userId}_${JSON.stringify({ filters, pagination })}`
      
      return await executeOptimizedQuery(
        cacheKey,
        async () => {
          let query = supabase
            .from('mood_entries')
            .select('*, media_attachments(*)', { count: 'exact' })
            .eq('user_id', userId)

          // Apply filters
          if (filters.startDate) {
            query = query.gte('created_at', filters.startDate.toISOString())
          }
          if (filters.endDate) {
            query = query.lte('created_at', filters.endDate.toISOString())
          }
          if (filters.emotions && filters.emotions.length > 0) {
            query = query.in('emotion', filters.emotions)
          }
          if (filters.intensityRange) {
            const [min, max] = filters.intensityRange
            query = query.gte('intensity', min).lte('intensity', max)
          }
          if (filters.hasNotes !== undefined) {
            if (filters.hasNotes) {
              query = query.not('notes', 'is', null).neq('notes', '')
            } else {
              query = query.or('notes.is.null,notes.eq.')
            }
          }
          if (filters.searchText) {
            query = query.or(`notes.ilike.%${filters.searchText}%,tags.cs.{"${filters.searchText}"}`)
          }

          // Apply pagination and ordering
          const offset = (page - 1) * limit
          query = query
            .order(orderBy, { ascending: orderDirection === 'asc' })
            .range(offset, offset + limit - 1)

          const { data, error, count } = await query

          if (error) {
            throw new AppError(
              `Failed to fetch mood entries: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, userId, filters }
            )
          }

          return {
            entries: data || [],
            totalCount: count || 0
          }
        },
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to fetch mood entries')
    }
  }

  /**
   * Create a new mood entry
   */
  static async createMoodEntry(
    data: CreateMoodEntryData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<MoodEntry> {
    const { signal } = options

    try {
      return await executeOptimizedQuery(
        `create_mood_entry_${data.user_id}_${Date.now()}`,
        async () => {
          const { data: entry, error } = await supabase
            .from('mood_entries')
            .insert({
              user_id: data.user_id,
              emotion: data.emotion,
              intensity: data.intensity,
              notes: data.notes || null,
              tags: data.tags || null
            })
            .select()
            .single()

          if (error) {
            throw new AppError(
              `Failed to create mood entry: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, data }
            )
          }

          return entry
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to create mood entry')
    }
  }

  /**
   * Update an existing mood entry
   */
  static async updateMoodEntry(
    data: UpdateMoodEntryData,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<MoodEntry> {
    const { signal } = options
    const { id, ...updateData } = data

    try {
      return await executeOptimizedQuery(
        `update_mood_entry_${id}`,
        async () => {
          const { data: entry, error } = await supabase
            .from('mood_entries')
            .update(updateData)
            .eq('id', id)
            .select()
            .single()

          if (error) {
            throw new AppError(
              `Failed to update mood entry: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, id, updateData }
            )
          }

          return entry
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to update mood entry')
    }
  }

  /**
   * Delete a mood entry
   */
  static async deleteMoodEntry(
    entryId: string,
    userId: string,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    const { signal } = options

    try {
      await executeOptimizedQuery(
        `delete_mood_entry_${entryId}`,
        async () => {
          const { error } = await supabase
            .from('mood_entries')
            .delete()
            .eq('id', entryId)
            .eq('user_id', userId)

          if (error) {
            throw new AppError(
              `Failed to delete mood entry: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, entryId, userId }
            )
          }

          return true
        },
        { cache: false, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to delete mood entry')
    }
  }

  /**
   * Get mood entry statistics
   */
  static async getMoodStats(
    userId: string,
    dateRange?: { startDate: Date; endDate: Date },
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<MoodEntryStats> {
    const { cache = true, cacheTTL = 600000, signal } = options // 10 min cache

    try {
      const cacheKey = `mood_stats_${userId}_${dateRange ? `${dateRange.startDate.toISOString()}_${dateRange.endDate.toISOString()}` : 'all'}`
      
      return await executeOptimizedQuery(
        cacheKey,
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
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to fetch mood statistics')
    }
  }

  /**
   * Get a single mood entry by ID
   */
  static async getMoodEntryById(
    entryId: string,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<MoodEntry | null> {
    const { cache = true, cacheTTL = 300000, signal } = options // 5 min cache

    try {
      const cacheKey = `mood_entry_${entryId}`
      
      return await executeOptimizedQuery(
        cacheKey,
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
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to fetch mood entry')
    }
  }

  /**
   * Search mood entries by text content
   */
  static async searchMoodEntries(
    query: string,
    options: {
      limit?: number
      orderBy?: Array<{ column: string; ascending: boolean }>
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<MoodEntry[]> {
    const { limit = 50, orderBy = [{ column: 'created_at', ascending: false }], cache = true, cacheTTL = 300000, signal } = options

    try {
      const cacheKey = `search_mood_entries_${query}_${JSON.stringify({ limit, orderBy })}`
      
      return await executeOptimizedQuery(
        cacheKey,
        async () => {
          let supabaseQuery = supabase
            .from('mood_entries')
            .select('*, media_attachments(*)')
            .or(`notes.ilike.%${query}%,tags.cs.{"${query}"}`)

          // Apply ordering
          orderBy.forEach(order => {
            supabaseQuery = supabaseQuery.order(order.column, { ascending: order.ascending })
          })

          // Apply limit
          supabaseQuery = supabaseQuery.limit(limit)

          const { data, error } = await supabaseQuery

          if (error) {
            throw new AppError(
              `Failed to search mood entries: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, query, options }
            )
          }

          return data || []
        },
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to search mood entries')
    }
  }

  /**
   * Get media attachments for a mood entry
   */
  static async getMediaAttachments(
    entryId: string,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<MediaAttachment[]> {
    const { cache = true, cacheTTL = 300000, signal } = options // 5 min cache

    try {
      const cacheKey = `media_attachments_${entryId}`
      
      return await executeOptimizedQuery(
        cacheKey,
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
        { cache, cacheTTL, signal }
      )
    } catch (error) {
      throw handleAsyncError(error, 'Failed to fetch media attachments')
    }
  }

  /**
   * Calculate mood statistics from entries
   */
  private static calculateMoodStats(entries: Array<{ emotion: EmotionType; intensity: number; created_at: string }>): MoodEntryStats {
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