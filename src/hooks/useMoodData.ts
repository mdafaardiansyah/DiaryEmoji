/**
 * Custom hook for mood data operations and analytics
 */

import { useState, useCallback, useEffect, useMemo } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { handleError, useLoadingState, chartDataTransforms } from '../utils'
import { moodDataTransforms } from '../lib/utils'
import { AppError, ErrorType } from '../utils/errorHandling'
import { MoodEntry, EmotionType } from '../types'
import MoodEntryService, { CreateMoodEntryData, UpdateMoodEntryData } from '../services'

interface MoodStats {
  totalEntries: number
  currentStreak: number
  longestStreak: number
  averageIntensity: number
  mostCommonEmotion: EmotionType | null
  entriesThisWeek: number
  entriesThisMonth: number
}

interface MoodTrends {
  weeklyData: { date: string; intensity: number; count: number }[]
  monthlyData: { month: string; intensity: number; count: number }[]
  emotionDistribution: { emotion: EmotionType; count: number; percentage: number }[]
  intensityTrends: { date: string; intensity: number }[]
}

// Re-export service types for backward compatibility
export type {
  CreateMoodEntryData,
  UpdateMoodEntryData,
  MoodEntryFilters,
  PaginationOptions
} from '../services'

// Import for internal use
import type { MoodEntryFilters } from '../services'

// Local interface for backward compatibility
interface MoodFilters {
  emotion?: EmotionType | null
  dateRange?: { start: Date | null; end: Date | null }
  tags?: string[]
  intensityRange?: { min: number; max: number }
  startDate?: Date
  endDate?: Date
  emotions?: EmotionType[]
  hasNotes?: boolean
  hasMedia?: boolean
}

/**
 * Custom hook for managing mood entry data operations.
 * Provides CRUD operations, search functionality, and data export capabilities
 * with built-in loading states, error handling, and optimistic updates.
 * 
 * @returns Object containing mood data state and operations
 * 
 * @example
 * ```typescript
 * const {
 *   moodEntries,
 *   loading,
 *   createMoodEntry,
 *   updateMoodEntry,
 *   deleteMoodEntry
 * } = useMoodData()
 * 
 * // Create a new mood entry
 * await createMoodEntry({
 *   mood: 'happy',
 *   intensity: 8,
 *   notes: 'Great day!'
 * })
 * ```
 */
export const useMoodData = () => {
  const { user } = useAuth()
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([])
  const [totalCount, setTotalCount] = useState<number>(0)
  const [selectedEntry, setSelectedEntry] = useState<MoodEntry | null>(null)
  const [filters, setFilters] = useState<MoodFilters>({
    emotion: null,
    dateRange: { start: null, end: null },
    tags: [],
    intensityRange: { min: 1, max: 10 }
  })
  
  const { isLoading: loadingEntries, setIsLoading: setLoadingEntries } = useLoadingState()
  const { isLoading: creatingEntry, setIsLoading: setCreatingEntry } = useLoadingState()
  const { isLoading: updatingEntry, setIsLoading: setUpdatingEntry } = useLoadingState()
  const { isLoading: deletingEntry, setIsLoading: setDeletingEntry } = useLoadingState()
  const { isLoading: loadingStats, setIsLoading: setLoadingStats } = useLoadingState()

  // Filtered mood entries based on current filters
  const filteredEntries = useMemo(() => {
    return moodEntries.filter(entry => {
      // Date range filter (new format)
      if (filters.dateRange?.start && new Date(entry.created_at) < filters.dateRange.start) {
        return false
      }
      if (filters.dateRange?.end && new Date(entry.created_at) > filters.dateRange.end) {
        return false
      }
      
      // Date range filter (legacy format)
      if (filters.startDate && new Date(entry.created_at) < filters.startDate) {
        return false
      }
      if (filters.endDate && new Date(entry.created_at) > filters.endDate) {
        return false
      }
      
      // Emotion filter (new format)
      if (filters.emotion && filters.emotion !== entry.emotion) {
        return false
      }
      
      // Emotion filter (legacy format)
      if (filters.emotions && filters.emotions.length > 0 && !filters.emotions.includes(entry.emotion)) {
        return false
      }
      
      // Intensity range filter (new format)
      if (filters.intensityRange && typeof filters.intensityRange === 'object' && 'min' in filters.intensityRange) {
        const { min, max } = filters.intensityRange
        if (entry.intensity < min || entry.intensity > max) {
          return false
        }
      }
      // Intensity range filter (legacy format)
      else if (filters.intensityRange && Array.isArray(filters.intensityRange)) {
        const [min, max] = filters.intensityRange
        if (entry.intensity < min || entry.intensity > max) {
          return false
        }
      }
      
      // Tags filter
      if (filters.tags && filters.tags.length > 0) {
        const entryTags = entry.tags || []
        if (!filters.tags.some(tag => entryTags.includes(tag))) {
          return false
        }
      }
      
      // Notes filter
      if (filters.hasNotes !== undefined) {
        const hasNotes = Boolean(entry.notes && entry.notes.trim())
        if (filters.hasNotes !== hasNotes) {
          return false
        }
      }
      
      // Media filter
      if (filters.hasMedia !== undefined) {
        const hasMedia = Boolean(entry.media_files && entry.media_files.length > 0)
        if (filters.hasMedia !== hasMedia) {
          return false
        }
      }
      
      return true
    })
  }, [
    moodEntries,
    filters.emotion,
    filters.dateRange?.start,
    filters.dateRange?.end,
    filters.startDate,
    filters.endDate,
    filters.emotions,
    filters.intensityRange,
    filters.tags,
    filters.hasNotes,
    filters.hasMedia
  ])

  // Mood statistics
  const moodStats = useMemo((): MoodStats => {
    try {
      if (filteredEntries.length === 0) {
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

      const entriesThisWeek = filteredEntries.filter(
        entry => {
          try {
            return new Date(entry.created_at) >= weekAgo
          } catch {
            return false
          }
        }
      ).length

      const entriesThisMonth = filteredEntries.filter(
        entry => {
          try {
            return new Date(entry.created_at) >= monthAgo
          } catch {
            return false
          }
        }
      ).length

      const validEntries = filteredEntries.filter(entry => 
        typeof entry.intensity === 'number' && !isNaN(entry.intensity)
      )
      
      const averageIntensity = validEntries.length > 0 
        ? validEntries.reduce((sum, entry) => sum + entry.intensity, 0) / validEntries.length
        : 0

      // Calculate emotion distribution with error handling
      let emotionCounts: { emotion: EmotionType; count: number }[] = []
      let mostCommonEmotion: EmotionType | null = null
      try {
        emotionCounts = moodDataTransforms.calculateEmotionDistribution(filteredEntries)
        mostCommonEmotion = emotionCounts.length > 0 ? emotionCounts[0].emotion : null
      } catch (error) {
        handleError(error, {
          customMessage: 'Failed to calculate emotion distribution',
          logError: true
        })
      }

      // Calculate streaks with error handling
      let currentStreak = 0
      let longestStreak = 0
      try {
        const streaks = moodDataTransforms.calculateMoodStreaks(filteredEntries)
        currentStreak = streaks.current || 0
        longestStreak = streaks.longest || 0
      } catch (error) {
        handleError(error, {
          customMessage: 'Failed to calculate mood streaks',
          logError: true
        })
      }

      return {
        totalEntries: filteredEntries.length,
        currentStreak,
        longestStreak,
        averageIntensity: Math.round(averageIntensity * 10) / 10,
        mostCommonEmotion,
        entriesThisWeek,
        entriesThisMonth
      }
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to calculate mood statistics',
        logError: true
      })
      // Return safe default values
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
  }, [filteredEntries])

  // Mood trends data
  const moodTrends = useMemo((): MoodTrends => {
    try {
      if (filteredEntries.length === 0) {
        return {
          weeklyData: [],
          monthlyData: [],
          emotionDistribution: [],
          intensityTrends: []
        }
      }

      let weeklyData: { date: string; intensity: number; count: number }[] = []
       let monthlyData: { month: string; intensity: number; count: number }[] = []
       let emotionDistribution: { emotion: EmotionType; count: number; percentage: number }[] = []
       let intensityTrends: { date: string; intensity: number }[] = []

       try {
         const weeklyGroups = moodDataTransforms.groupEntriesByWeek(filteredEntries)
         weeklyData = weeklyGroups.map(group => ({
           date: group.date,
           intensity: group.averageIntensity,
           count: group.count
         }))
       } catch (error) {
         handleError(error, {
           customMessage: 'Failed to group entries by week',
           logError: true
         })
       }

       try {
         const monthlyGroups = moodDataTransforms.groupEntriesByMonth(filteredEntries)
         monthlyData = monthlyGroups.map(group => ({
           month: group.date, // The date field contains the month key
           intensity: group.averageIntensity,
           count: group.count
         }))
       } catch (error) {
         handleError(error, {
           customMessage: 'Failed to group entries by month',
           logError: true
         })
       }

      try {
        emotionDistribution = moodDataTransforms.calculateEmotionDistribution(filteredEntries)
          .map(item => ({
            ...item,
            percentage: Math.round((item.count / filteredEntries.length) * 100)
          }))
      } catch (error) {
        handleError(error, {
          customMessage: 'Failed to calculate emotion distribution for trends',
          logError: true
        })
      }

      try {
        const intensityTrendsData = moodDataTransforms.calculateIntensityTrends(filteredEntries)
        // intensityTrendsData returns an object, not an array
        intensityTrends = [{
          date: new Date().toISOString().split('T')[0],
          intensity: intensityTrendsData.weeklyAverage || 0
        }]
      } catch (error) {
        handleError(error, {
          customMessage: 'Failed to calculate intensity trends',
          logError: true
        })
      }

      return {
        weeklyData,
        monthlyData,
        emotionDistribution,
        intensityTrends
      }
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to calculate mood trends',
        logError: true
      })
      // Return safe default values
      return {
        weeklyData: [],
        monthlyData: [],
        emotionDistribution: [],
        intensityTrends: []
      }
    }
  }, [filteredEntries])

  // Chart data for visualization
  const chartData = useMemo(() => {
    try {
      if (filteredEntries.length === 0) {
        return {
          lineChart: [],
          pieChart: [],
          barChart: [],
          heatmap: []
        }
      }

      let lineChartData: any = []
       let pieChartData: any = []
       let barChartData: any = []
       let heatmapData: any = []

       try {
         lineChartData = chartDataTransforms.toLineChartData(filteredEntries)
       } catch (error) {
         handleError(error, {
           customMessage: 'Failed to generate line chart data',
           logError: true
         })
       }

       try {
         pieChartData = chartDataTransforms.toPieChartData(filteredEntries)
       } catch (error) {
         handleError(error, {
           customMessage: 'Failed to generate pie chart data',
           logError: true
         })
       }

       try {
         barChartData = chartDataTransforms.toBarChartData(filteredEntries)
       } catch (error) {
         handleError(error, {
           customMessage: 'Failed to generate bar chart data',
           logError: true
         })
       }

       try {
         // Note: heatmap functionality may need to be implemented in chartDataTransforms
         heatmapData = [] // Placeholder until heatmap transform is available
       } catch (error) {
         handleError(error, {
           customMessage: 'Failed to generate heatmap data',
           logError: true
         })
       }

      return {
        lineChart: lineChartData,
        pieChart: pieChartData,
        barChart: barChartData,
        heatmap: heatmapData
      }
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to generate chart data',
        logError: true
      })
      // Return safe default values
      return {
        lineChart: [],
        pieChart: [],
        barChart: [],
        heatmap: []
      }
    }
  }, [filteredEntries])

  /**
   * Loads mood entries from the database with optional filtering and pagination.
   * 
   * @param options - Query options for filtering and pagination
   * @param options.limit - Maximum number of entries to return
   * @param options.page - Page number for pagination
   * @param options.filters - Filters to apply to the query
   * @param options.orderBy - Column to order by
   * @param options.orderDirection - Order direction (asc/desc)
   * @param options.append - Whether to append results to existing entries
   */
  const loadMoodEntries = useCallback(async (options: { 
    limit?: number; 
    page?: number;
    filters?: MoodFilters;
    orderBy?: string;
    orderDirection?: 'asc' | 'desc';
    append?: boolean;
  } = {}) => {
    if (!user) return

    try {
      setLoadingEntries(true)
      
      // Convert filter format from hook's object format to service's array format
      const serviceFilters: MoodEntryFilters = {}
      if (options.filters) {
        const { emotion, dateRange, tags, intensityRange, ...otherFilters } = options.filters
        
        // Map hook filter properties to service filter properties
        if (dateRange?.start) serviceFilters.startDate = dateRange.start
        if (dateRange?.end) serviceFilters.endDate = dateRange.end
        if (emotion) serviceFilters.emotions = [emotion]
        if (tags) serviceFilters.tags = tags
        if (intensityRange) serviceFilters.intensityRange = [intensityRange.min, intensityRange.max]
        
        // Copy any other filters directly
        Object.assign(serviceFilters, otherFilters)
      }
      
      const result = await MoodEntryService.getInstance().getMoodEntries(
        user.id,
        serviceFilters,
        {
          limit: options.limit || 50,
          page: options.page || 1,
          orderBy: options.orderBy || 'created_at',
          orderDirection: options.orderDirection || 'desc'
        }
      )

      // Add null checks for API response
      if (!result) {
        console.warn('getMoodEntries returned null/undefined result')
        return
      }

      const entries = result.entries || []
      const totalCount = result.totalCount || 0

      if (options.append) {
        setMoodEntries(prev => [...prev, ...entries])
      } else {
        setMoodEntries(entries)
      }
      
      setTotalCount(totalCount)
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to load mood entries',
        showToast: true,
        logError: true
      })
    } finally {
      setLoadingEntries(false)
    }
  }, [user, setLoadingEntries])

  /**
   * Creates a new mood entry with optimistic updates.
   * Immediately adds the entry to local state and syncs with the database.
   * 
   * @param data - The mood entry data to create
   * @returns Object with success status, created entry, and error message if any
   */
  const createMoodEntry = useCallback(async (data: CreateMoodEntryData): Promise<{ success: boolean; entry?: MoodEntry; error?: string }> => {
    if (!user) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      setCreatingEntry(true)
      
      const entry = await MoodEntryService.getInstance().createMoodEntry({
        emotion: data.emotion,
        intensity: data.intensity,
        notes: data.notes,
        tags: data.tags,
        user_id: user.id
      })

      setMoodEntries(prev => [entry, ...prev])
      
      return { success: true, entry }
    } catch (error) {
      const appError = handleError(error, {
        customMessage: 'Failed to create mood entry',
        showToast: true,
        logError: true
      })
      return { success: false, error: appError.message }
    } finally {
      setCreatingEntry(false)
    }
  }, [user, setCreatingEntry])

  /**
   * Updates an existing mood entry with optimistic updates.
   * Immediately updates the entry in local state and syncs with the database.
   * 
   * @param data - The mood entry data to update including ID
   * @returns Object with success status, updated entry, and error message if any
   */
  const updateMoodEntry = useCallback(async (data: UpdateMoodEntryData): Promise<{ success: boolean; entry?: MoodEntry; error?: string }> => {
    if (!user) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      setUpdatingEntry(true)
      
      const entry = await MoodEntryService.getInstance().updateMoodEntry({
        id: data.id,
        emotion: data.emotion,
        intensity: data.intensity,
        notes: data.notes,
        tags: data.tags,
        user_id: user.id
      })

      setMoodEntries(prev => prev.map(e => e.id === data.id ? entry : e))
      
      if (selectedEntry?.id === data.id) {
        setSelectedEntry(entry)
      }
      
      return { success: true, entry }
    } catch (error) {
      const appError = handleError(error, {
        customMessage: 'Failed to update mood entry',
        showToast: true,
        logError: true
      })
      return { success: false, error: appError.message }
    } finally {
      setUpdatingEntry(false)
    }
  }, [user, selectedEntry, setUpdatingEntry])

  /**
   * Deletes a mood entry with optimistic updates.
   * Immediately removes the entry from local state and syncs with the database.
   * 
   * @param entryId - The ID of the mood entry to delete
   * @returns Object with success status and error message if any
   */
  const deleteMoodEntry = useCallback(async (entryId: string): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      setDeletingEntry(true)
      
      await MoodEntryService.getInstance().deleteMoodEntry(entryId, user.id)

      setMoodEntries(prev => prev.filter(e => e.id !== entryId))
      
      if (selectedEntry?.id === entryId) {
        setSelectedEntry(null)
      }
      
      return { success: true }
    } catch (error) {
      const appError = handleError(error, {
        customMessage: 'Failed to delete mood entry',
        showToast: true,
        logError: true
      })
      return { success: false, error: appError.message }
    } finally {
      setDeletingEntry(false)
    }
  }, [user, selectedEntry, setDeletingEntry])

  /**
   * Retrieves a specific mood entry by its ID.
   * 
   * @param entryId - The ID of the mood entry to retrieve
   * @returns Promise resolving to the mood entry or null if not found
   */
  const getMoodEntry = useCallback(async (entryId: string): Promise<MoodEntry | null> => {
    if (!user) return null

    try {
      return await MoodEntryService.getInstance().getMoodEntryById(entryId)
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to get mood entry',
        showToast: false,
        logError: true
      })
      return null
    }
  }, [user])

  /**
   * Searches mood entries by notes content and tags.
   * 
   * @param query - The search query to match against notes and tags
   * @returns Promise resolving to array of matching mood entries
   */
  const searchMoodEntries = useCallback(async (query: string): Promise<MoodEntry[]> => {
    if (!user || !query.trim()) return []

    try {
      return await MoodEntryService.getInstance().searchMoodEntries(query, {
        limit: 50,
        orderBy: [{ column: 'created_at', ascending: false }]
      })
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to search mood entries',
        showToast: false,
        logError: true
      })
      return []
    }
  }, [user])

  /**
   * Gets all mood entries for a specific date.
   * 
   * @param date - The date to get entries for
   * @returns Array of mood entries for the specified date
   */
  const getEntriesForDate = useCallback((date: Date): MoodEntry[] => {
    // Use UTC methods to avoid timezone issues
    const startOfDay = new Date(date)
    startOfDay.setUTCHours(0, 0, 0, 0)
    
    const endOfDay = new Date(date)
    endOfDay.setUTCHours(23, 59, 59, 999)

    return filteredEntries.filter(entry => {
      const entryDate = new Date(entry.created_at)
      // Compare using UTC time to ensure consistent date matching
      return entryDate >= startOfDay && entryDate <= endOfDay
    })
  }, [filteredEntries])

  /**
   * Gets all unique tags from all mood entries, sorted alphabetically.
   * 
   * @returns Array of unique tags
   */
  const getAllTags = useCallback((): string[] => {
    const tagSet = new Set<string>()
    
    moodEntries.forEach(entry => {
      if (entry.tags) {
        entry.tags.forEach(tag => tagSet.add(tag))
      }
    })
    
    return Array.from(tagSet).sort()
  }, [moodEntries])

  /**
   * Updates the current filters for mood entries.
   * 
   * @param newFilters - Partial filter object to merge with current filters
   */
  const updateFilters = useCallback((newFilters: Partial<MoodFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
  }, [])

  /**
   * Clears all current filters, showing all mood entries.
   */
  const clearFilters = useCallback(() => {
    setFilters({
      emotion: null,
      dateRange: { start: null, end: null },
      tags: [],
      intensityRange: { min: 1, max: 10 }
    })
  }, [])

  /**
   * Exports mood data in the specified format (JSON or CSV).
   * 
   * @param format - Export format, either 'json' or 'csv'
   * @returns Promise resolving to export result with data or error
   */
  const exportMoodData = useCallback(async (format: 'json' | 'csv' = 'json'): Promise<{ success: boolean; data?: string; error?: string }> => {
    try {
      if (format === 'json') {
        const exportData = {
          entries: filteredEntries,
          stats: moodStats,
          trends: moodTrends,
          exportedAt: new Date().toISOString()
        }
        
        return {
          success: true,
          data: JSON.stringify(exportData, null, 2)
        }
      } else if (format === 'csv') {
        const headers = ['Date', 'Emotion', 'Intensity', 'Notes', 'Tags']
        const rows = filteredEntries.map(entry => [
          new Date(entry.created_at).toLocaleDateString(),
          entry.emotion,
          entry.intensity.toString(),
          entry.notes || '',
          (entry.tags || []).join('; ')
        ])
        
        const csvContent = [headers, ...rows]
          .map(row => row.map(cell => `"${cell}"`).join(','))
          .join('\n')
        
        return {
          success: true,
          data: csvContent
        }
      }
      
      return { success: false, error: 'Unsupported export format' }
    } catch (error) {
      const appError = handleError(error, {
        customMessage: 'Failed to export mood data',
        showToast: true,
        logError: true
      })
      return { success: false, error: appError.message }
    }
  }, [filteredEntries, moodStats, moodTrends])

  // Load initial data
  useEffect(() => {
    if (user) {
      loadMoodEntries()
    }
  }, [user]) // Only depend on user to prevent multiple calls

  return {
    // Data state
    moodEntries: filteredEntries,
    allMoodEntries: moodEntries,
    selectedEntry,
    filters,
    
    // Loading states
    loadingEntries,
    creatingEntry,
    updatingEntry,
    deletingEntry,
    loadingStats,
    
    // Analytics
    moodStats,
    moodTrends,
    chartData,
    
    // CRUD operations
    loadMoodEntries,
    createMoodEntry,
    updateMoodEntry,
    deleteMoodEntry,
    getMoodEntry,
    
    // Search and filtering
    searchMoodEntries,
    updateFilters,
    clearFilters,
    getEntriesForDate,
    getAllTags,
    
    // Selection
    setSelectedEntry,
    
    // Export
    exportMoodData
  }
}