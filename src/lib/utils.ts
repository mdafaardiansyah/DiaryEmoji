import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { useState, useCallback } from 'react'
import { toast } from 'sonner'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

import { ErrorType, AppError } from '../utils/errorHandling'

// Re-export for backward compatibility
export { ErrorType, AppError }

/**
 * Error handling options
 */
export interface ErrorHandlingOptions {
  customMessage?: string
  showToast?: boolean
  logError?: boolean
  context?: Record<string, any>
}

/**
 * Centralized error handler
 */
export function handleError(
  error: unknown,
  options: ErrorHandlingOptions = {}
): AppError {
  const {
    customMessage,
    showToast = true,
    logError = true,
    context
  } = options

  let appError: AppError

  if (error instanceof AppError) {
    appError = error
  } else if (error instanceof Error) {
    const errorType = getErrorType(error)
    appError = new AppError(
      customMessage || error.message,
      errorType,
      undefined,
      undefined,
      { ...context, originalError: error }
    )
  } else {
    appError = new AppError(
      customMessage || 'An unknown error occurred',
      ErrorType.UNKNOWN,
      undefined,
      undefined,
      { ...context, originalError: error }
    )
  }

  if (logError) {
    console.error('Application Error:', {
      message: appError.message,
      type: appError.type,
      context: appError.context,
      timestamp: appError.timestamp,
      stack: appError.stack
    })
  }

  if (showToast) {
    toast.error(appError.message)
  }

  return appError
}

/**
 * Determines error type based on error characteristics
 */
function getErrorType(error: Error): ErrorType {
  const message = error.message.toLowerCase()
  
  if (message.includes('network') || message.includes('fetch') || message.includes('connection')) {
    return ErrorType.NETWORK
  }
  
  if (message.includes('database') || message.includes('sql') || message.includes('constraint')) {
    return ErrorType.DATABASE_ERROR
  }
  
  if (message.includes('validation') || message.includes('invalid') || message.includes('required')) {
    return ErrorType.VALIDATION
  }
  
  if (message.includes('auth') || message.includes('unauthorized') || message.includes('forbidden')) {
    return ErrorType.AUTHENTICATION
  }
  
  if (message.includes('permission') || message.includes('access denied')) {
    return ErrorType.PERMISSION
  }
  
  return ErrorType.UNKNOWN
}

/**
 * Async error handler for promises
 */
export function handleAsyncError(
  error: unknown,
  customMessage?: string
): AppError {
  return handleError(error, {
    customMessage,
    showToast: true,
    logError: true
  })
}

/**
 * Error handler configuration interface
 */
export interface ErrorHandlerConfig {
  customMessage?: string;
  showToast?: boolean;
  logError?: boolean;
  context?: Record<string, any>;
}

/**
 * Loading state hook with error handling
 */
export function useLoadingState(initialState = false) {
  const [loading, setLoading] = useState(initialState)
  const [error, setError] = useState<AppError | null>(null)

  const setLoadingWithError = useCallback((isLoading: boolean, errorState?: AppError | null) => {
    setLoading(isLoading)
    if (errorState !== undefined) {
      setError(errorState)
    }
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    loading,
    error,
    setLoading: setLoadingWithError,
    clearError
  }
}

/**
 * Mood data transformation utilities
 */
export const moodDataTransforms = {
  /**
   * Transforms raw mood entries for chart display
   */
  transformForChart: (entries: any[]) => {
    return entries.map(entry => ({
      ...entry,
      date: new Date(entry.created_at).toLocaleDateString(),
      intensity: entry.intensity || 5
    }))
  },

  /**
   * Groups entries by emotion type
   */
  groupByEmotion: (entries: any[]) => {
    return entries.reduce((acc, entry) => {
      const emotion = entry.emotion
      if (!acc[emotion]) {
        acc[emotion] = []
      }
      acc[emotion].push(entry)
      return acc
    }, {})
  },

  /**
   * Calculates emotion distribution with counts and percentages
   */
  calculateEmotionDistribution: (entries: any[]) => {
     const grouped = moodDataTransforms.groupByEmotion(entries)
     const total = entries.length
     
     return Object.entries(grouped)
       .map(([emotion, entryList]: [string, any]) => ({
         emotion: emotion as any, // Cast to match EmotionType in consuming code
         count: entryList.length,
         percentage: Math.round((entryList.length / total) * 100)
       }))
       .sort((a, b) => b.count - a.count)
   },

  /**
   * Calculates mood streaks (current and longest)
   */
  calculateMoodStreaks: (entries: any[]) => {
    if (entries.length === 0) {
      return { current: 0, longest: 0 }
    }

    // Sort entries by date
    const sortedEntries = [...entries].sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )

    let currentStreak = 0
    let longestStreak = 0
    let tempStreak = 1
    let lastDate = new Date(sortedEntries[0].created_at)

    for (let i = 1; i < sortedEntries.length; i++) {
      const currentDate = new Date(sortedEntries[i].created_at)
      const daysDiff = Math.floor((currentDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24))
      
      if (daysDiff === 1) {
        tempStreak++
      } else {
        longestStreak = Math.max(longestStreak, tempStreak)
        tempStreak = 1
      }
      
      lastDate = currentDate
    }
    
    longestStreak = Math.max(longestStreak, tempStreak)
    
    // Calculate current streak from the most recent entry
    const today = new Date()
    const lastEntryDate = new Date(sortedEntries[sortedEntries.length - 1].created_at)
    const daysSinceLastEntry = Math.floor((today.getTime() - lastEntryDate.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysSinceLastEntry <= 1) {
      currentStreak = tempStreak
    }
    
    return { current: currentStreak, longest: longestStreak }
   },

    /**
     * Groups entries by week for trend analysis
     */
    groupEntriesByWeek: (entries: any[]) => {
      const weekGroups: Record<string, any[]> = {}
      
      entries.forEach(entry => {
        const date = new Date(entry.created_at)
        // Get the start of the week (Sunday)
        const startOfWeek = new Date(date)
        startOfWeek.setDate(date.getDate() - date.getDay())
        const weekKey = startOfWeek.toISOString().split('T')[0]
        
        if (!weekGroups[weekKey]) {
          weekGroups[weekKey] = []
        }
        weekGroups[weekKey].push(entry)
      })
      
      return Object.entries(weekGroups)
        .map(([week, entries]) => ({
          date: week, // Use 'date' property to match expected interface
          entries,
          count: entries.length,
          averageIntensity: entries.reduce((sum, entry) => sum + entry.intensity, 0) / entries.length
        }))
        .sort((a, b) => a.date.localeCompare(b.date))
    },

    /**
     * Groups entries by month for trend analysis
     */
    groupEntriesByMonth: (entries: any[]) => {
     const monthGroups: Record<string, any[]> = {}
     
     entries.forEach(entry => {
       const date = new Date(entry.created_at)
       const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
       
       if (!monthGroups[monthKey]) {
         monthGroups[monthKey] = []
       }
       monthGroups[monthKey].push(entry)
     })
     
     return Object.entries(monthGroups)
        .map(([month, entries]) => ({
          date: month, // Use 'date' property to match expected interface
          entries,
          count: entries.length,
          averageIntensity: entries.reduce((sum, entry) => sum + entry.intensity, 0) / entries.length
        }))
        .sort((a, b) => a.date.localeCompare(b.date))
   },

   /**
    * Calculates intensity trends over time
    */
   calculateIntensityTrends: (entries: any[]) => {
     if (entries.length === 0) {
       return { trend: 'stable', change: 0, weeklyAverage: 0, monthlyAverage: 0 }
     }

     const sortedEntries = [...entries].sort((a, b) => 
       new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
     )

     const now = new Date()
     const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
     const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

     const weeklyEntries = sortedEntries.filter(entry => 
       new Date(entry.created_at) >= oneWeekAgo
     )
     const monthlyEntries = sortedEntries.filter(entry => 
       new Date(entry.created_at) >= oneMonthAgo
     )

     const weeklyAverage = weeklyEntries.length > 0 
       ? weeklyEntries.reduce((sum, entry) => sum + entry.intensity, 0) / weeklyEntries.length
       : 0

     const monthlyAverage = monthlyEntries.length > 0
       ? monthlyEntries.reduce((sum, entry) => sum + entry.intensity, 0) / monthlyEntries.length
       : 0

     const change = weeklyAverage - monthlyAverage
     let trend: 'improving' | 'declining' | 'stable' = 'stable'

     if (Math.abs(change) > 0.5) {
       trend = change > 0 ? 'improving' : 'declining'
     }

     return {
       trend,
       change: Math.round(change * 100) / 100,
       weeklyAverage: Math.round(weeklyAverage * 100) / 100,
       monthlyAverage: Math.round(monthlyAverage * 100) / 100
     }
   }
 }

/**
 * Chart data transformation utilities
 */
export const chartDataTransforms = {
  /**
   * Transforms mood entries into line chart data format
   */
  toLineChartData: (entries: any[]) => {
    const transformed = moodDataTransforms.transformForChart(entries)
    const dateMap = transformed.reduce((acc, entry) => {
      if (!acc[entry.date]) {
        acc[entry.date] = []
      }
      acc[entry.date].push(entry)
      return acc
    }, {})

    const labels = Object.keys(dateMap).sort((a, b) => 
      new Date(a).getTime() - new Date(b).getTime()
    )

    const datasets = [{
      label: 'Mood Intensity',
      data: labels.map(date => {
        const entries = dateMap[date]
        const avgIntensity = entries.reduce((sum, entry) => sum + entry.intensity, 0) / entries.length
        return Math.round(avgIntensity * 10) / 10 // Round to 1 decimal place
      }),
      borderColor: '#4F46E5',
      backgroundColor: 'rgba(79, 70, 229, 0.1)',
      tension: 0.3
    }]

    return { labels, datasets }
  },

  /**
   * Transforms mood entries into pie chart data format
   */
  toPieChartData: (entries: any[]) => {
    const grouped = moodDataTransforms.groupByEmotion(entries)
    
    const labels = Object.keys(grouped)
    const data = labels.map(emotion => grouped[emotion].length)
    
    // Generate colors based on emotion types
    const backgroundColors = labels.map(emotion => {
      const colorMap = {
        happy: '#4ADE80',
        sad: '#60A5FA',
        angry: '#F87171',
        anxious: '#FBBF24',
        neutral: '#94A3B8'
      }
      return colorMap[emotion as keyof typeof colorMap] || '#CBD5E1'
    })
    
    const datasets = [{
      data,
      backgroundColor: backgroundColors
    }]
    
    return { labels, datasets }
  },

  /**
   * Creates bar chart data for mood intensity distribution
   */
  createBarChartData: (entries: any[]) => {
    // Group entries by intensity level (1-10)
    const intensityGroups: Record<number, number> = {}
    for (let i = 1; i <= 10; i++) {
      intensityGroups[i] = 0
    }
    
    entries.forEach(entry => {
      const intensity = entry.intensity || 5
      intensityGroups[intensity] = (intensityGroups[intensity] || 0) + 1
    })
    
    const labels = Object.keys(intensityGroups).map(Number)
    const data = Object.values(intensityGroups)
    
    // Generate gradient colors from low to high intensity
    const backgroundColors = labels.map(intensity => {
      // Color gradient from blue (low) to purple (medium) to red (high)
      if (intensity <= 3) return `rgba(66, 153, 225, ${0.5 + (intensity/10)})`
      if (intensity <= 7) return `rgba(128, 90, 213, ${0.5 + (intensity/10)})`
      return `rgba(226, 82, 82, ${0.5 + (intensity/10)})`
    })
    
    const datasets = [{
      label: 'Intensity Distribution',
      data,
      backgroundColor: backgroundColors,
      borderColor: 'rgba(0, 0, 0, 0.1)',
      borderWidth: 1
    }]
    
    return { labels, datasets }
  },

  /**
   * Creates heatmap data for mood entries over time
   */
  createHeatmapData: (entries: any[]) => {
    if (entries.length === 0) return { data: [] }
    
    // Sort entries by date
    const sortedEntries = [...entries].sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    
    // Get date range
    const firstDate = new Date(sortedEntries[0].created_at)
    const lastDate = new Date(sortedEntries[sortedEntries.length - 1].created_at)
    
    // Create date-based map with intensity values
    const dateMap: Record<string, { count: number, avgIntensity: number }> = {}
    
    // Initialize all dates in range
    const currentDate = new Date(firstDate)
    while (currentDate <= lastDate) {
      const dateStr = currentDate.toISOString().split('T')[0]
      dateMap[dateStr] = { count: 0, avgIntensity: 0 }
      currentDate.setDate(currentDate.getDate() + 1)
    }
    
    // Fill with actual data
    sortedEntries.forEach(entry => {
      const dateStr = new Date(entry.created_at).toISOString().split('T')[0]
      const current = dateMap[dateStr]
      
      current.count += 1
      current.avgIntensity = (
        (current.avgIntensity * (current.count - 1) + entry.intensity) / current.count
      )
    })
    
    // Transform to heatmap format
    const data = Object.entries(dateMap).map(([date, value]) => ({
      date,
      count: value.count,
      intensity: Math.round(value.avgIntensity * 10) / 10,
      value: value.count > 0 ? value.avgIntensity : 0
    }))
    
    return { data }
  },

  /**
   * Alias methods for backward compatibility
   */
  createPieChartData: (entries: any[]) => chartDataTransforms.toPieChartData(entries),
  createLineChartData: (entries: any[]) => chartDataTransforms.toLineChartData(entries)
}
