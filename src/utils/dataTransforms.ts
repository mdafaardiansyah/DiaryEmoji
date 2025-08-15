/**
 * Data transformation utilities for consistent data processing across the application
 */

import { format, parseISO, isValid, startOfDay, endOfDay, subDays, addDays } from 'date-fns'
import type { MoodEntry, EmotionType, MoodTrendData, EmotionDistribution, IntensityTrend } from '../types'
import { EMOTION_LIST } from '../constants'

/**
 * Date formatting utilities
 */
export const dateUtils = {
  /**
   * Format date for display
   */
  formatDisplay: (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? parseISO(date) : date
    return isValid(dateObj) ? format(dateObj, 'MMM dd, yyyy') : 'Invalid Date'
  },

  /**
   * Format date and time for display
   */
  formatDateTime: (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? parseISO(date) : date
    return isValid(dateObj) ? format(dateObj, 'MMM dd, yyyy HH:mm') : 'Invalid Date'
  },

  /**
   * Format time only
   */
  formatTime: (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? parseISO(date) : date
    return isValid(dateObj) ? format(dateObj, 'HH:mm') : 'Invalid Time'
  },

  /**
   * Format date for API calls (ISO string)
   */
  formatForAPI: (date: Date): string => {
    return date.toISOString()
  },

  /**
   * Get relative date string
   */
  getRelativeDate: (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? parseISO(date) : date
    if (!isValid(dateObj)) return 'Invalid Date'

    const now = new Date()
    const diffInDays = Math.floor((now.getTime() - dateObj.getTime()) / (1000 * 60 * 60 * 24))

    if (diffInDays === 0) return 'Today'
    if (diffInDays === 1) return 'Yesterday'
    if (diffInDays < 7) return `${diffInDays} days ago`
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`
    if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} months ago`
    return `${Math.floor(diffInDays / 365)} years ago`
  },

  /**
   * Get date range for filtering
   */
  getDateRange: (period: 'week' | 'month' | 'quarter' | 'year'): { start: Date; end: Date } => {
    const now = new Date()
    const end = endOfDay(now)
    let start: Date

    switch (period) {
      case 'week':
        start = startOfDay(subDays(now, 7))
        break
      case 'month':
        start = startOfDay(subDays(now, 30))
        break
      case 'quarter':
        start = startOfDay(subDays(now, 90))
        break
      case 'year':
        start = startOfDay(subDays(now, 365))
        break
      default:
        start = startOfDay(subDays(now, 30))
    }

    return { start, end }
  },

  /**
   * Check if date is today
   */
  isToday: (date: Date | string): boolean => {
    const dateObj = typeof date === 'string' ? parseISO(date) : date
    if (!isValid(dateObj)) return false

    const today = new Date()
    return (
      dateObj.getDate() === today.getDate() &&
      dateObj.getMonth() === today.getMonth() &&
      dateObj.getFullYear() === today.getFullYear()
    )
  }
}

/**
 * Mood entry data transformations
 */
export const moodDataTransforms = {
  /**
   * Group mood entries by date
   */
  groupByDate: (entries: MoodEntry[]): Record<string, MoodEntry[]> => {
    return entries.reduce((groups, entry) => {
      const date = dateUtils.formatDisplay(entry.created_at)
      if (!groups[date]) {
        groups[date] = []
      }
      groups[date].push(entry)
      return groups
    }, {} as Record<string, MoodEntry[]>)
  },

  /**
   * Group mood entries by emotion
   */
  groupByEmotion: (entries: MoodEntry[]): Record<EmotionType, MoodEntry[]> => {
    return entries.reduce((groups, entry) => {
      if (!groups[entry.emotion]) {
        groups[entry.emotion] = []
      }
      groups[entry.emotion].push(entry)
      return groups
    }, {} as Record<EmotionType, MoodEntry[]>)
  },

  /**
   * Calculate emotion distribution
   */
  calculateEmotionDistribution: (entries: MoodEntry[]): EmotionDistribution[] => {
    const emotionCounts = entries.reduce((counts, entry) => {
      counts[entry.emotion] = (counts[entry.emotion] || 0) + 1
      return counts
    }, {} as Record<EmotionType, number>)

    return EMOTION_LIST.map(emotion => ({
      emotion: emotion,
      count: emotionCounts[emotion] || 0,
      percentage: entries.length > 0 ? ((emotionCounts[emotion] || 0) / entries.length) * 100 : 0
    }))
  },

  /**
   * Calculate intensity trends over time
   */
  calculateIntensityTrends: (entries: MoodEntry[], days: number = 30): IntensityTrend[] => {
    const endDate = new Date()
    const startDate = subDays(endDate, days)
    const trends: IntensityTrend[] = []

    for (let i = 0; i < days; i++) {
      const currentDate = addDays(startDate, i)
      const dayEntries = entries.filter(entry => {
        const entryDate = parseISO(entry.created_at)
        return (
          entryDate.getDate() === currentDate.getDate() &&
          entryDate.getMonth() === currentDate.getMonth() &&
          entryDate.getFullYear() === currentDate.getFullYear()
        )
      })

      const averageIntensity = dayEntries.length > 0
        ? dayEntries.reduce((sum, entry) => sum + entry.intensity, 0) / dayEntries.length
        : 0

      trends.push({
        date: dateUtils.formatForAPI(currentDate),
        averageIntensity: Math.round(averageIntensity * 100) / 100,
        entryCount: dayEntries.length
      })
    }

    return trends
  },

  /**
   * Calculate mood streaks
   */
  calculateMoodStreaks: (entries: MoodEntry[]): {
    currentStreak: number
    longestStreak: number
    lastEntryDate: string | null
  } => {
    if (entries.length === 0) {
      return { currentStreak: 0, longestStreak: 0, lastEntryDate: null }
    }

    // Sort entries by date (newest first)
    const sortedEntries = [...entries].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )

    const lastEntryDate = sortedEntries[0].created_at
    const today = new Date()
    const lastEntry = parseISO(lastEntryDate)

    // Check if last entry was today or yesterday
    const daysSinceLastEntry = Math.floor(
      (today.getTime() - lastEntry.getTime()) / (1000 * 60 * 60 * 24)
    )

    let currentStreak = 0
    let longestStreak = 0
    let tempStreak = 0

    // Calculate current streak
    if (daysSinceLastEntry <= 1) {
      const entriesByDate = moodDataTransforms.groupByDate(sortedEntries)
      const dates = Object.keys(entriesByDate).sort((a, b) => 
        new Date(b).getTime() - new Date(a).getTime()
      )

      let consecutiveDays = 0
      let currentDate = new Date()

      for (const dateStr of dates) {
        const entryDate = new Date(dateStr)
        const expectedDate = subDays(currentDate, consecutiveDays)
        
        if (
          entryDate.getDate() === expectedDate.getDate() &&
          entryDate.getMonth() === expectedDate.getMonth() &&
          entryDate.getFullYear() === expectedDate.getFullYear()
        ) {
          consecutiveDays++
        } else {
          break
        }
      }

      currentStreak = consecutiveDays
    }

    // Calculate longest streak
    const entriesByDate = moodDataTransforms.groupByDate(entries)
    const allDates = Object.keys(entriesByDate).sort((a, b) => 
      new Date(a).getTime() - new Date(b).getTime()
    )

    for (let i = 0; i < allDates.length; i++) {
      tempStreak = 1
      
      for (let j = i + 1; j < allDates.length; j++) {
        const currentDate = new Date(allDates[j - 1])
        const nextDate = new Date(allDates[j])
        const dayDiff = Math.floor(
          (nextDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)
        )
        
        if (dayDiff === 1) {
          tempStreak++
        } else {
          break
        }
      }
      
      longestStreak = Math.max(longestStreak, tempStreak)
    }

    return {
      currentStreak,
      longestStreak,
      lastEntryDate
    }
  },

  /**
   * Get mood summary for a period
   */
  getMoodSummary: (entries: MoodEntry[]) => {
    if (entries.length === 0) {
      return {
        totalEntries: 0,
        averageIntensity: 0,
        mostCommonEmotion: null,
        moodVariability: 0
      }
    }

    const totalEntries = entries.length
    const averageIntensity = entries.reduce((sum, entry) => sum + entry.intensity, 0) / totalEntries
    
    // Find most common emotion
    const emotionCounts = entries.reduce((counts, entry) => {
      counts[entry.emotion] = (counts[entry.emotion] || 0) + 1
      return counts
    }, {} as Record<EmotionType, number>)
    
    const mostCommonEmotion = Object.entries(emotionCounts).reduce((a, b) => 
      emotionCounts[a[0] as EmotionType] > emotionCounts[b[0] as EmotionType] ? a : b
    )[0] as EmotionType

    // Calculate mood variability (standard deviation of intensity)
    const intensityVariance = entries.reduce((sum, entry) => 
      sum + Math.pow(entry.intensity - averageIntensity, 2), 0
    ) / totalEntries
    const moodVariability = Math.sqrt(intensityVariance)

    return {
      totalEntries,
      averageIntensity: Math.round(averageIntensity * 100) / 100,
      mostCommonEmotion,
      moodVariability: Math.round(moodVariability * 100) / 100
    }
  }
}

/**
 * Chart data transformations
 */
export const chartDataTransforms = {
  /**
   * Transform mood entries to line chart data
   */
  toLineChartData: (entries: MoodEntry[], days: number = 30): MoodTrendData => {
    const trends = moodDataTransforms.calculateIntensityTrends(entries, days)
    
    return {
      labels: trends.map(trend => dateUtils.formatDisplay(trend.date)),
      datasets: [{
        label: 'Average Mood Intensity',
        data: trends.map(trend => trend.averageIntensity),
        borderColor: 'rgb(99, 102, 241)',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        tension: 0.4
      }]
    }
  },

  /**
   * Transform emotion distribution to pie chart data
   */
  toPieChartData: (entries: MoodEntry[]) => {
    const distribution = moodDataTransforms.calculateEmotionDistribution(entries)
    const filteredData = distribution.filter(item => item.count > 0)
    
    return {
      labels: filteredData.map(item => item.emotion),
      datasets: [{
        data: filteredData.map(item => item.count),
        backgroundColor: [
          '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
          '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF',
          '#4BC0C0', '#FF6384'
        ]
      }]
    }
  },

  /**
   * Transform entries to bar chart data (emotions by intensity)
   */
  toBarChartData: (entries: MoodEntry[]) => {
    const emotionIntensities = entries.reduce((acc, entry) => {
      if (!acc[entry.emotion]) {
        acc[entry.emotion] = []
      }
      acc[entry.emotion].push(entry.intensity)
      return acc
    }, {} as Record<EmotionType, number[]>)

    const labels = Object.keys(emotionIntensities)
    const averageIntensities = labels.map(emotion => {
      const intensities = emotionIntensities[emotion as EmotionType]
      return intensities.reduce((sum, intensity) => sum + intensity, 0) / intensities.length
    })

    return {
      labels,
      datasets: [{
        label: 'Average Intensity',
        data: averageIntensities,
        backgroundColor: 'rgba(99, 102, 241, 0.6)',
        borderColor: 'rgb(99, 102, 241)',
        borderWidth: 1
      }]
    }
  }
}

/**
 * Text processing utilities
 */
export const textUtils = {
  /**
   * Truncate text with ellipsis
   */
  truncate: (text: string, maxLength: number): string => {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength - 3) + '...'
  },

  /**
   * Capitalize first letter
   */
  capitalize: (text: string): string => {
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
  },

  /**
   * Convert to title case
   */
  toTitleCase: (text: string): string => {
    return text.replace(/\w\S*/g, (txt) => 
      txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    )
  },

  /**
   * Extract hashtags from text
   */
  extractHashtags: (text: string): string[] => {
    const hashtagRegex = /#[\w]+/g
    return text.match(hashtagRegex) || []
  },

  /**
   * Remove HTML tags
   */
  stripHtml: (html: string): string => {
    return html.replace(/<[^>]*>/g, '')
  },

  /**
   * Generate word cloud data from text
   */
  generateWordCloudData: (texts: string[]): Array<{ text: string; value: number }> => {
    const wordCounts: Record<string, number> = {}
    
    texts.forEach(text => {
      const words = text.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(word => word.length > 3) // Filter out short words
        .filter(word => !['this', 'that', 'with', 'have', 'will', 'been', 'from', 'they', 'know', 'want', 'been', 'good', 'much', 'some', 'time', 'very', 'when', 'come', 'here', 'just', 'like', 'long', 'make', 'many', 'over', 'such', 'take', 'than', 'them', 'well', 'were'].includes(word)) // Filter common words
      
      words.forEach(word => {
        wordCounts[word] = (wordCounts[word] || 0) + 1
      })
    })

    return Object.entries(wordCounts)
      .map(([text, value]) => ({ text, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 50) // Top 50 words
  }
}

/**
 * Array utilities
 */
export const arrayUtils = {
  /**
   * Remove duplicates from array
   */
  unique: <T>(array: T[]): T[] => {
    return [...new Set(array)]
  },

  /**
   * Group array by key
   */
  groupBy: <T, K extends keyof T>(array: T[], key: K): Record<string, T[]> => {
    return array.reduce((groups, item) => {
      const groupKey = String(item[key])
      if (!groups[groupKey]) {
        groups[groupKey] = []
      }
      groups[groupKey].push(item)
      return groups
    }, {} as Record<string, T[]>)
  },

  /**
   * Sort array by multiple keys
   */
  sortBy: <T>(array: T[], ...keys: Array<keyof T | ((item: T) => any)>): T[] => {
    return [...array].sort((a, b) => {
      for (const key of keys) {
        const aVal = typeof key === 'function' ? key(a) : a[key]
        const bVal = typeof key === 'function' ? key(b) : b[key]
        
        if (aVal < bVal) return -1
        if (aVal > bVal) return 1
      }
      return 0
    })
  },

  /**
   * Chunk array into smaller arrays
   */
  chunk: <T>(array: T[], size: number): T[][] => {
    const chunks: T[][] = []
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size))
    }
    return chunks
  }
}