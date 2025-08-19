import { useState, useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { MoodEntry, MoodStats, MoodTrends, ChartData, MoodFilters } from '../types/mood'
import MoodEntryService from '../services/MoodEntryService'
import {
  calculateMoodStats,
  calculateMoodTrends,
  generateChartData,
  filterEntriesByDateRange,
  searchEntries,
  extractUniqueTags,
  exportMoodData
} from '../utils/moodDataUtils'
import { handleError } from '../utils/errorHandler'
import { INTENSITY_RANGE } from '../constants/validationConstants'

/**
 * Optimized mood data hook with extracted utility functions
 */
export const useMoodDataOptimized = () => {
  // State management
  const [entries, setEntries] = useState<MoodEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [filters, setFilters] = useState<MoodFilters>({
    startDate: undefined,
    endDate: undefined,
    emotions: [],
    minIntensity: INTENSITY_RANGE.min,
    maxIntensity: INTENSITY_RANGE.max,
    tags: []
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const pageSize = 20

  // Filtered entries based on current filters
  const filteredEntries = useMemo(() => {
    let filtered = [...entries]

    // Apply date range filter
    if (filters.startDate && filters.endDate) {
      filtered = filterEntriesByDateRange(
        filtered,
        new Date(filters.startDate),
        new Date(filters.endDate)
      )
    }

    // Apply emotion filter
    if (filters.emotions && filters.emotions.length > 0) {
      filtered = filtered.filter(entry => 
        filters.emotions!.includes(entry.emotion)
      )
    }

    // Apply intensity range filter
    if (filters.minIntensity !== undefined && filters.maxIntensity !== undefined) {
      filtered = filtered.filter(entry => 
        entry.intensity >= filters.minIntensity! &&
        entry.intensity <= filters.maxIntensity!
      )
    }

    // Apply tags filter
    if (filters.tags && filters.tags.length > 0) {
      filtered = filtered.filter(entry =>
        entry.tags?.some(tag => filters.tags!.includes(tag))
      )
    }

    return filtered
  }, [entries, filters])

  // Memoized calculations using utility functions
  const moodStats = useMemo(() => 
    calculateMoodStats(filteredEntries), 
    [filteredEntries]
  )

  const moodTrends = useMemo(() => 
    calculateMoodTrends(filteredEntries), 
    [filteredEntries]
  )

  const chartData = useMemo(() => ({
    pie: generateChartData.pie(filteredEntries),
    bar: generateChartData.bar(filteredEntries),
    heatmap: generateChartData.heatmap(filteredEntries)
  }), [filteredEntries])

  const uniqueTags = useMemo(() => 
    extractUniqueTags(entries), 
    [entries]
  )

  // Load mood entries with pagination
  const loadEntries = useCallback(async (userId: string, page = 1, append = false) => {
    try {
      setLoading(true)
      const moodService = MoodEntryService.getInstance()
        const result = await moodService.getMoodEntries(userId, {
          limit: pageSize,
          offset: (page - 1) * pageSize
        })

      setEntries(prev => append ? [...prev, ...result.entries] : result.entries)
      setHasMore(result.entries.length === pageSize)
      setCurrentPage(page)
    } catch (error) {
      const errorInfo = handleError(error)
      toast.error(errorInfo.message)
    } finally {
      setLoading(false)
    }
  }, [pageSize])

  // Create new mood entry with optimistic updates
  const createEntry = useCallback(async (userId: string, entryData: Omit<MoodEntry, 'id' | 'created_at' | 'updated_at' | 'user_id'>) => {
    try {
      setCreating(true)
      
      // Optimistic update
      const optimisticEntry: MoodEntry = {
        ...entryData,
        id: `temp-${Date.now()}`,
        user_id: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
      setEntries(prev => [optimisticEntry, ...prev])

      const moodService = MoodEntryService.getInstance()
      const result = await moodService.createMoodEntry(userId, entryData)
      
      // Replace optimistic entry with real entry
      setEntries(prev => 
        prev.map(entry => 
          entry.id === optimisticEntry.id ? result : entry
        )
      )
      return result
    } catch (error) {
      // Revert optimistic update on failure
      setEntries(prev => prev.filter(entry => entry.id.startsWith('temp-')))
      const errorInfo = handleError(error)
      toast.error(errorInfo.message)
      throw error
    } finally {
      setCreating(false)
    }
  }, [])

  // Update existing mood entry with optimistic updates
  const updateEntry = useCallback(async (id: string, updates: Partial<MoodEntry>) => {
    try {
      setUpdating(true)
      
      // Store original entry for rollback
      const originalEntry = entries.find(entry => entry.id === id)
      if (!originalEntry) throw new Error('Entry not found')

      // Optimistic update
      const updatedEntry = { ...originalEntry, ...updates, updated_at: new Date().toISOString() }
      setEntries(prev => 
        prev.map(entry => entry.id === id ? updatedEntry : entry)
      )

      const moodService = MoodEntryService.getInstance()
      const result = await moodService.updateMoodEntry(id, updates)
      
      // Update with server response
      setEntries(prev => 
        prev.map(entry => entry.id === id ? result : entry)
      )
      return result
    } catch (error) {
      // Revert optimistic update on failure
      const originalEntry = entries.find(entry => entry.id === id)
      if (originalEntry) {
        setEntries(prev => 
          prev.map(entry => entry.id === id ? originalEntry : entry)
        )
      }
      const errorInfo = handleError(error)
      toast.error(errorInfo.message)
      throw error
    } finally {
      setUpdating(false)
    }
  }, [entries])

  // Delete mood entry with optimistic updates
  const deleteEntry = useCallback(async (id: string) => {
    try {
      setDeleting(true)
      
      // Store original entry for rollback
      const originalEntry = entries.find(entry => entry.id === id)
      if (!originalEntry) throw new Error('Entry not found')

      // Optimistic update - remove entry
      setEntries(prev => prev.filter(entry => entry.id !== id))

      const moodService = MoodEntryService.getInstance()
      await moodService.deleteMoodEntry(id)
      
      // Entry already removed optimistically
      return true
    } catch (error) {
      // Revert optimistic update on failure
      const originalEntry = entries.find(entry => entry.id === id)
      if (originalEntry) {
        setEntries(prev => [...prev, originalEntry].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ))
      }
      const errorInfo = handleError(error)
      toast.error(errorInfo.message)
      throw error
    } finally {
      setDeleting(false)
    }
  }, [entries])

  // Get entry by ID
  const getEntryById = useCallback((id: string) => {
    return entries.find(entry => entry.id === id) || null
  }, [entries])

  // Get entries for specific date
  const getEntriesForDate = useCallback((date: string) => {
    return entries.filter(entry => entry.date === date)
  }, [entries])

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<MoodFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
  }, [])

  // Clear all filters
  const clearFilters = useCallback(() => {
    setFilters({
      startDate: undefined,
      endDate: undefined,
      emotions: [],
      minIntensity: INTENSITY_RANGE.min,
      maxIntensity: INTENSITY_RANGE.max,
      tags: []
    })
  }, [])

  // Export data functions
  const exportToJSON = useCallback(() => {
    return exportMoodData.toJSON(filteredEntries)
  }, [filteredEntries])

  const exportToCSV = useCallback(() => {
    return exportMoodData.toCSV(filteredEntries)
  }, [filteredEntries])

  // Load more entries for pagination
  const loadMore = useCallback((userId: string) => {
    if (!loading && hasMore) {
      loadEntries(userId, currentPage + 1, true)
    }
  }, [loading, hasMore, currentPage, loadEntries])

  return {
    // Data
    entries: filteredEntries,
    allEntries: entries,
    moodStats,
    moodTrends,
    chartData,
    uniqueTags,
    
    // State
    loading,
    creating,
    updating,
    deleting,
    filters,
    currentPage,
    hasMore,
    
    // Actions
    loadEntries,
    createEntry,
    updateEntry,
    deleteEntry,
    getEntryById,
    getEntriesForDate,
    updateFilters,
    clearFilters,
    exportToJSON,
    exportToCSV,
    loadMore
  }
}