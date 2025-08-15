/**
 * Custom hook for analytics and data processing
 * Provides mood data analysis, chart data preparation, and statistical calculations
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { MoodEntry, EmotionType } from '../types'
import { EMOTION_LIST, getEmotionConfig } from '../constants/emotions'
import { startOfWeek, endOfWeek, format, eachDayOfInterval, subDays, isWithinInterval } from 'date-fns'

interface MoodStats {
  averageIntensity: number
  mostCommonEmotion: EmotionType
  totalEntries: number
  emotionDistribution: Record<EmotionType, number>
  weeklyAverage: number
  trend: 'improving' | 'declining' | 'stable'
}

interface ChartDataPoint {
  date: string
  intensity: number
  emotion: EmotionType
  count: number
}

interface EmotionChartData {
  labels: string[]
  datasets: {
    label: string
    data: number[]
    backgroundColor: string[]
    borderColor: string[]
    borderWidth: number
  }[]
}

interface IntensityChartData {
  labels: string[]
  datasets: {
    label: string
    data: number[]
    borderColor: string
    backgroundColor: string
    tension: number
    fill: boolean
  }[]
}

interface UseAnalyticsOptions {
  timeRange?: 'week' | 'month' | 'quarter' | 'year'
  includeEmptyDays?: boolean
  smoothData?: boolean
}

interface UseAnalyticsReturn {
  // Statistics
  stats: MoodStats
  
  // Chart data
  emotionChartData: EmotionChartData
  intensityChartData: IntensityChartData
  weeklyData: ChartDataPoint[]
  
  // Computed values
  filteredEntries: MoodEntry[]
  dateRange: { start: Date; end: Date }
  
  // Actions
  setTimeRange: (range: UseAnalyticsOptions['timeRange']) => void
  refreshAnalytics: () => void
  
  // Utilities
  getEmotionTrend: (emotion: EmotionType) => 'up' | 'down' | 'stable'
  getIntensityTrend: () => 'up' | 'down' | 'stable'
  getMoodInsights: () => string[]
}

/**
 * Custom hook for mood analytics and data visualization.
 * Processes mood entries to generate statistics and chart data.
 * 
 * @param entries - Array of mood entries to analyze
 * @param options - Configuration options for analytics
 * @returns Object containing analytics data and utilities
 * 
 * @example
 * ```typescript
 * const {
 *   stats,
 *   emotionChartData,
 *   intensityChartData,
 *   weeklyData,
 *   filteredEntries,
 *   setTimeRange,
 *   getEmotionTrend,
 *   getMoodInsights
 * } = useAnalytics(moodEntries, {
 *   timeRange: 'month',
 *   includeEmptyDays: true,
 *   smoothData: false
 * })
 * ```
 */
export const useAnalytics = (
  entries: MoodEntry[],
  options: UseAnalyticsOptions = {}
): UseAnalyticsReturn => {
  const {
    timeRange = 'month',
    includeEmptyDays = true,
    smoothData = false
  } = options
  
  const [currentTimeRange, setCurrentTimeRange] = useState<UseAnalyticsOptions['timeRange']>(timeRange)
  const [refreshKey, setRefreshKey] = useState(0)
  
  // Calculate date range based on time range
  const dateRange = useMemo(() => {
    const now = new Date()
    let start: Date
    
    switch (currentTimeRange) {
      case 'week':
        start = startOfWeek(now)
        break
      case 'month':
        start = subDays(now, 30)
        break
      case 'quarter':
        start = subDays(now, 90)
        break
      case 'year':
        start = subDays(now, 365)
        break
      default:
        start = subDays(now, 30)
    }
    
    return { start, end: now }
  }, [currentTimeRange])
  
  // Filter entries by date range
  const filteredEntries = useMemo(() => {
    return entries.filter(entry => 
      isWithinInterval(new Date(entry.created_at), dateRange)
    )
  }, [entries, dateRange, refreshKey])
  
  // Calculate mood statistics
  const stats = useMemo((): MoodStats => {
    if (filteredEntries.length === 0) {
      return {
        averageIntensity: 0,
        mostCommonEmotion: 'happy',
        totalEntries: 0,
        emotionDistribution: {} as Record<EmotionType, number>,
        weeklyAverage: 0,
        trend: 'stable'
      }
    }
    
    // Calculate average intensity
    const totalIntensity = filteredEntries.reduce((sum, entry) => sum + entry.intensity, 0)
    const averageIntensity = totalIntensity / filteredEntries.length
    
    // Calculate emotion distribution
    const emotionDistribution = filteredEntries.reduce((acc, entry) => {
      acc[entry.emotion] = (acc[entry.emotion] || 0) + 1
      return acc
    }, {} as Record<EmotionType, number>)
    
    // Find most common emotion
    const mostCommonEmotion = Object.entries(emotionDistribution)
      .reduce((a, b) => emotionDistribution[a[0] as EmotionType] > emotionDistribution[b[0] as EmotionType] ? a : b)[0] as EmotionType
    
    // Calculate weekly average
    const weeklyEntries = filteredEntries.filter(entry => 
      isWithinInterval(new Date(entry.created_at), {
        start: startOfWeek(new Date()),
        end: endOfWeek(new Date())
      })
    )
    const weeklyAverage = weeklyEntries.length > 0 
      ? weeklyEntries.reduce((sum, entry) => sum + entry.intensity, 0) / weeklyEntries.length
      : 0
    
    // Calculate trend
    const recentEntries = filteredEntries.slice(-7) // Last 7 entries
    const olderEntries = filteredEntries.slice(-14, -7) // Previous 7 entries
    
    const recentAvg = recentEntries.length > 0 
      ? recentEntries.reduce((sum, entry) => sum + entry.intensity, 0) / recentEntries.length
      : 0
    const olderAvg = olderEntries.length > 0 
      ? olderEntries.reduce((sum, entry) => sum + entry.intensity, 0) / olderEntries.length
      : 0
    
    let trend: 'improving' | 'declining' | 'stable' = 'stable'
    if (recentAvg > olderAvg + 0.5) trend = 'improving'
    else if (recentAvg < olderAvg - 0.5) trend = 'declining'
    
    return {
      averageIntensity,
      mostCommonEmotion,
      totalEntries: filteredEntries.length,
      emotionDistribution,
      weeklyAverage,
      trend
    }
  }, [filteredEntries])
  
  // Prepare emotion chart data
  const emotionChartData = useMemo((): EmotionChartData => {
    const emotionCounts = EMOTION_LIST.map(emotion => ({
      emotion,
      count: stats.emotionDistribution[emotion] || 0,
      config: getEmotionConfig(emotion)
    }))
    
    return {
      labels: emotionCounts.map(item => `${item.config.icon} ${item.config.label}`),
      datasets: [{
        label: 'Emotion Distribution',
        data: emotionCounts.map(item => item.count),
        backgroundColor: emotionCounts.map(item => `${item.config.color}80`), // 50% opacity
        borderColor: emotionCounts.map(item => item.config.color),
        borderWidth: 2
      }]
    }
  }, [stats.emotionDistribution])
  
  // Prepare intensity chart data
  const intensityChartData = useMemo((): IntensityChartData => {
    const dailyData = new Map<string, { total: number; count: number }>()
    
    // Group entries by date
    filteredEntries.forEach(entry => {
      const date = format(new Date(entry.created_at), 'yyyy-MM-dd')
      const existing = dailyData.get(date) || { total: 0, count: 0 }
      dailyData.set(date, {
        total: existing.total + entry.intensity,
        count: existing.count + 1
      })
    })
    
    // Generate date range
    const dateInterval = eachDayOfInterval(dateRange)
    const labels = dateInterval.map(date => format(date, 'MMM dd'))
    const data = dateInterval.map(date => {
      const dateKey = format(date, 'yyyy-MM-dd')
      const dayData = dailyData.get(dateKey)
      return dayData ? dayData.total / dayData.count : (includeEmptyDays ? 0 : null)
    }).filter(value => value !== null) as number[]
    
    // Apply smoothing if requested
    const smoothedData = smoothData ? applySmoothingFilter(data) : data
    
    return {
      labels: labels.slice(0, smoothedData.length),
      datasets: [{
        label: 'Average Daily Intensity',
        data: smoothedData,
        borderColor: '#3b82f6',
        backgroundColor: '#3b82f620',
        tension: 0.4,
        fill: true
      }]
    }
  }, [filteredEntries, dateRange, includeEmptyDays, smoothData])
  
  // Prepare weekly data
  const weeklyData = useMemo((): ChartDataPoint[] => {
    const weeklyMap = new Map<string, ChartDataPoint>()
    
    filteredEntries.forEach(entry => {
      const weekStart = startOfWeek(new Date(entry.created_at))
      const weekKey = format(weekStart, 'yyyy-MM-dd')
      
      const existing = weeklyMap.get(weekKey) || {
        date: format(weekStart, 'MMM dd'),
        intensity: 0,
        emotion: entry.emotion,
        count: 0
      }
      
      weeklyMap.set(weekKey, {
        ...existing,
        intensity: (existing.intensity * existing.count + entry.intensity) / (existing.count + 1),
        count: existing.count + 1
      })
    })
    
    return Array.from(weeklyMap.values()).sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    )
  }, [filteredEntries])
  
  // Utility functions
  const setTimeRange = useCallback((range: UseAnalyticsOptions['timeRange']) => {
    setCurrentTimeRange(range)
  }, [])
  
  const refreshAnalytics = useCallback(() => {
    setRefreshKey(prev => prev + 1)
  }, [])
  
  const getEmotionTrend = useCallback((emotion: EmotionType): 'up' | 'down' | 'stable' => {
    const recentCount = filteredEntries.slice(-7).filter(e => e.emotion === emotion).length
    const olderCount = filteredEntries.slice(-14, -7).filter(e => e.emotion === emotion).length
    
    if (recentCount > olderCount) return 'up'
    if (recentCount < olderCount) return 'down'
    return 'stable'
  }, [filteredEntries])
  
  const getIntensityTrend = useCallback((): 'up' | 'down' | 'stable' => {
    return stats.trend === 'improving' ? 'up' : stats.trend === 'declining' ? 'down' : 'stable'
  }, [stats.trend])
  
  const getMoodInsights = useCallback((): string[] => {
    const insights: string[] = []
    
    if (stats.totalEntries === 0) {
      insights.push('No mood entries found for the selected time period.')
      return insights
    }
    
    // Average intensity insight
    if (stats.averageIntensity >= 7) {
      insights.push('Your mood has been consistently positive! Keep up the great work.')
    } else if (stats.averageIntensity <= 4) {
      insights.push('Your mood seems to be on the lower side. Consider reaching out for support.')
    } else {
      insights.push('Your mood has been fairly balanced overall.')
    }
    
    // Most common emotion insight
    const emotionConfig = getEmotionConfig(stats.mostCommonEmotion)
    insights.push(`You've been feeling ${emotionConfig.label.toLowerCase()} most often.`)
    
    // Trend insight
    if (stats.trend === 'improving') {
      insights.push('Great news! Your mood trend is improving over time.')
    } else if (stats.trend === 'declining') {
      insights.push('Your mood trend shows some decline. Consider self-care activities.')
    }
    
    // Entry frequency insight
    const daysInRange = Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24))
    const entriesPerDay = stats.totalEntries / daysInRange
    
    if (entriesPerDay >= 1) {
      insights.push('Excellent job maintaining consistent mood tracking!')
    } else if (entriesPerDay >= 0.5) {
      insights.push('Good consistency with mood tracking. Try to log daily for better insights.')
    } else {
      insights.push('Consider tracking your mood more regularly for better insights.')
    }
    
    return insights
  }, [stats, dateRange])
  
  return {
    // Statistics
    stats,
    
    // Chart data
    emotionChartData,
    intensityChartData,
    weeklyData,
    
    // Computed values
    filteredEntries,
    dateRange,
    
    // Actions
    setTimeRange,
    refreshAnalytics,
    
    // Utilities
    getEmotionTrend,
    getIntensityTrend,
    getMoodInsights
  }
}

/**
 * Apply a simple moving average smoothing filter to data
 */
function applySmoothingFilter(data: number[], windowSize: number = 3): number[] {
  if (data.length < windowSize) return data
  
  const smoothed: number[] = []
  
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - Math.floor(windowSize / 2))
    const end = Math.min(data.length, i + Math.ceil(windowSize / 2))
    const window = data.slice(start, end)
    const average = window.reduce((sum, val) => sum + val, 0) / window.length
    smoothed.push(average)
  }
  
  return smoothed
}