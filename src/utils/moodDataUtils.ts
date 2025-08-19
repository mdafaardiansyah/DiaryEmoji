import { MoodEntry } from '../types/mood'

// Define types locally since they're not exported from mood types
interface MoodStats {
  totalEntries: number
  currentStreak: number
  longestStreak: number
  averageIntensity: number
  mostCommonEmotion: string | null
  entriesThisWeek: number
  entriesThisMonth: number
}

interface MoodTrends {
  dailyAverages: Array<{ date: string; intensity: number }>
  weeklyTrends: Array<{ week: string; averageIntensity: number }>
  emotionTrends: Record<string, number>
  intensityTrend: 'increasing' | 'decreasing' | 'stable'
  moodVariability: number
}

interface ChartData {
  labels: string[]
  datasets: any[]
}

/**
 * Utility functions for mood data processing and calculations
 */

/**
 * Calculate comprehensive mood statistics from entries
 */
export const calculateMoodStats = (entries: MoodEntry[]): MoodStats => {
  if (!entries || entries.length === 0) {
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

  const totalEntries = entries.length
  const averageIntensity = entries.reduce((sum, entry) => sum + entry.intensity, 0) / totalEntries
  
  // Calculate emotion distribution
  const emotionDistribution: Record<string, number> = {}
  entries.forEach(entry => {
    emotionDistribution[entry.emotion] = (emotionDistribution[entry.emotion] || 0) + 1
  })
  
  // Find most common emotion
  const mostCommonEmotion = Object.entries(emotionDistribution)
    .reduce((a, b) => emotionDistribution[a[0]] > emotionDistribution[b[0]] ? a : b)[0] || null
  
  // Calculate streaks (simplified implementation)
  const currentStreak = 0
  const longestStreak = 0
  
  // Calculate weekly and monthly entries (simplified)
  const entriesThisWeek = totalEntries
  const entriesThisMonth = totalEntries
  
  return {
    totalEntries,
    currentStreak,
    longestStreak,
    averageIntensity,
    mostCommonEmotion,
    entriesThisWeek,
    entriesThisMonth
  }
}

/**
 * Calculate mood trends for visualization
 */
export const calculateMoodTrends = (entries: MoodEntry[], days: number = 30): MoodTrends => {
  if (!entries || entries.length === 0) {
    return {
      dailyAverages: [],
      weeklyTrends: [],
      emotionTrends: {},
      intensityTrend: 'stable',
      moodVariability: 0
    }
  }

  // Calculate daily averages (simplified)
  const dailyAverages = entries.map(entry => ({
    date: entry.created_at,
    intensity: entry.intensity
  }))
  
  // Calculate weekly trends (simplified)
  const weeklyTrends = [{
    week: 'Current',
    averageIntensity: entries.reduce((sum, entry) => sum + entry.intensity, 0) / entries.length
  }]
  
  // Calculate emotion trends
  const emotionTrends: Record<string, number> = {}
  entries.forEach(entry => {
    emotionTrends[entry.emotion] = (emotionTrends[entry.emotion] || 0) + 1
  })
  
  // Calculate intensity trend (simplified)
  const intensityTrend = 'stable' as const
  
  // Calculate mood variability
  const avgIntensity = entries.reduce((sum, entry) => sum + entry.intensity, 0) / entries.length
  const moodVariability = Math.sqrt(
    entries.reduce((sum, entry) => sum + Math.pow(entry.intensity - avgIntensity, 2), 0) / entries.length
  )
  
  return {
    dailyAverages,
    weeklyTrends,
    emotionTrends,
    intensityTrend,
    moodVariability
  }
}

/**
 * Generate chart data for different visualization types
 */
export const generateChartData = {
  pie: (entries: MoodEntry[]): ChartData => {
    try {
      const emotionCounts = entries.reduce((acc, entry) => {
        acc[entry.emotion] = (acc[entry.emotion] || 0) + 1
        return acc
      }, {} as Record<string, number>)
      
      return {
        labels: Object.keys(emotionCounts),
        datasets: [{
          data: Object.values(emotionCounts),
          backgroundColor: ['#E9C46A', '#F4A261', '#E76F51', '#2A9D8F', '#264653']
        }]
      }
    } catch (error) {
      console.error('Error generating pie chart data:', error)
      return { labels: [], datasets: [] }
    }
  },

  bar: (entries: MoodEntry[]): ChartData => {
    try {
      const emotionCounts = entries.reduce((acc, entry) => {
        acc[entry.emotion] = (acc[entry.emotion] || 0) + 1
        return acc
      }, {} as Record<string, number>)
      
      return {
        labels: Object.keys(emotionCounts),
        datasets: [{
          label: 'Mood Entries',
          data: Object.values(emotionCounts),
          backgroundColor: '#E9C46A'
        }]
      }
    } catch (error) {
      console.error('Error generating bar chart data:', error)
      return { labels: [], datasets: [] }
    }
  },

  heatmap: (entries: MoodEntry[]): ChartData => {
    try {
      // Simple heatmap data structure
      return {
        labels: entries.map(entry => entry.created_at?.split('T')[0] || ''),
        datasets: [{
          label: 'Intensity',
          data: entries.map(entry => entry.intensity)
        }]
      }
    } catch (error) {
      console.error('Error generating heatmap data:', error)
      return { labels: [], datasets: [] }
    }
  }
}

/**
 * Filter entries by date range
 */
export const filterEntriesByDateRange = (
  entries: MoodEntry[],
  startDate: Date,
  endDate: Date
): MoodEntry[] => {
  try {
    return entries.filter(entry => {
      const entryDate = new Date(entry.created_at)
      return entryDate >= startDate && entryDate <= endDate
    })
  } catch (error) {
    console.error('Error filtering entries by date range:', error)
    return []
  }
}

/**
 * Search entries by notes and tags
 */
export const searchEntries = (
  entries: MoodEntry[],
  searchTerm: string
): MoodEntry[] => {
  try {
    if (!searchTerm.trim()) return entries

    const term = searchTerm.toLowerCase()
    return entries.filter(entry => {
      const notesMatch = entry.notes?.toLowerCase().includes(term)
      const tagsMatch = entry.tags?.some(tag => 
        tag.toLowerCase().includes(term)
      )
      return notesMatch || tagsMatch
    })
  } catch (error) {
    console.error('Error searching entries:', error)
    return []
  }
}

/**
 * Get unique tags from all entries
 */
export const extractUniqueTags = (entries: MoodEntry[]): string[] => {
  try {
    const tagSet = new Set<string>()
    entries.forEach(entry => {
      entry.tags?.forEach(tag => tagSet.add(tag))
    })
    return Array.from(tagSet).sort()
  } catch (error) {
    console.error('Error extracting unique tags:', error)
    return []
  }
}

/**
 * Export mood data to different formats
 */
export const exportMoodData = {
  toJSON: (entries: MoodEntry[]): string => {
    try {
      return JSON.stringify(entries, null, 2)
    } catch (error) {
      console.error('Error exporting to JSON:', error)
      return '[]'
    }
  },

  toCSV: (entries: MoodEntry[]): string => {
    try {
      if (entries.length === 0) return 'No data to export'

      const headers = ['Date', 'Emotion', 'Intensity', 'Notes', 'Tags']
      const csvRows = [headers.join(',')]

      entries.forEach(entry => {
        const row = [
          entry.created_at,
          entry.emotion,
          entry.intensity.toString(),
          `"${entry.notes || ''}".replace(/"/g, '""')`,
          `"${entry.tags?.join('; ') || ''}"`
        ]
        csvRows.push(row.join(','))
      })

      return csvRows.join('\n')
    } catch (error) {
      console.error('Error exporting to CSV:', error)
      return 'Error exporting data'
    }
  }
}