import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, TrendingUp, Calendar, BarChart3 } from 'lucide-react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js'
import { Line, Pie } from 'react-chartjs-2'
import { useAuth } from '../contexts/AuthContext'
import { useMoodEntries } from '../hooks/useMoodEntries'
import { MoodEntry, EmotionType } from '../types'
import { getEmotionConfig } from '../constants/emotions'
import { format, subDays, startOfDay, endOfDay, eachDayOfInterval, isWithinInterval } from 'date-fns'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
)

type TimeRange = '7d' | '30d' | '90d' | '1y'

const Trends: React.FC = React.memo(() => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { entries, loading } = useMoodEntries()
  const [timeRange, setTimeRange] = useState<TimeRange>('30d')
  const [selectedMetric, setSelectedMetric] = useState<'intensity' | 'frequency'>('intensity')

  // Memoized handlers
  const handleTimeRangeChange = useCallback((range: TimeRange) => {
    setTimeRange(range)
  }, [])

  const handleMetricChange = useCallback((metric: 'intensity' | 'frequency') => {
    setSelectedMetric(metric)
  }, [])

  const timeRangeOptions = useMemo(() => ({
    '7d': { label: '7 Days', days: 7 },
    '30d': { label: '30 Days', days: 30 },
    '90d': { label: '90 Days', days: 90 },
    '1y': { label: '1 Year', days: 365 }
  }), [])

  const filteredEntries = useMemo(() => {
    const days = timeRangeOptions[timeRange].days
    const startDate = startOfDay(subDays(new Date(), days))
    const endDate = endOfDay(new Date())
    
    return entries.filter(entry => {
      const entryDate = new Date(entry.created_at)
      return isWithinInterval(entryDate, { start: startDate, end: endDate })
    })
  }, [entries, timeRange, timeRangeOptions])

  // Line Chart Data
  const lineChartData = useMemo(() => {
    const days = timeRangeOptions[timeRange].days
    const startDate = subDays(new Date(), days)
    const dateRange = eachDayOfInterval({ start: startDate, end: new Date() })
    
    const dailyData = dateRange.map(date => {
      const dayEntries = filteredEntries.filter(entry => {
        const entryDate = new Date(entry.created_at)
        return format(entryDate, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
      })
      
      if (selectedMetric === 'intensity') {
        const avgIntensity = dayEntries.length > 0 
          ? dayEntries.reduce((sum, entry) => sum + entry.intensity, 0) / dayEntries.length
          : null
        return { date, value: avgIntensity }
      } else {
        return { date, value: dayEntries.length }
      }
    })
    
    return {
      labels: dailyData.map(d => format(d.date, days <= 7 ? 'EEE' : 'MMM d')),
      datasets: [
        {
          label: selectedMetric === 'intensity' ? 'Average Mood Intensity' : 'Number of Entries',
          data: dailyData.map(d => d.value),
          borderColor: '#E9C46A',
          backgroundColor: 'rgba(233, 196, 106, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#E9C46A',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 6,
          pointHoverRadius: 8,
        },
      ],
    }
  }, [filteredEntries, timeRange, selectedMetric, timeRangeOptions])

  // Emotion Breakdown Data
  const emotionBreakdown = useMemo(() => {
    const emotionCounts = filteredEntries.reduce((acc, entry) => {
      acc[entry.emotion] = (acc[entry.emotion] || 0) + 1
      return acc
    }, {} as Record<EmotionType, number>)

    const emotions = Object.keys(emotionCounts) as EmotionType[]
    const data = emotions.map(emotion => emotionCounts[emotion])
    const colors = emotions.map(emotion => getEmotionConfig(emotion).color)
    const labels = emotions.map(emotion => getEmotionConfig(emotion).label)

    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderColor: colors.map(color => color),
          borderWidth: 2,
          hoverBorderWidth: 3,
        },
      ],
    }
  }, [filteredEntries])

  // Word Cloud Data (simplified as tag cloud)
  const wordCloudData = useMemo(() => {
    const allText = filteredEntries
      .map(entry => entry.notes || '')
      .join(' ')
      .toLowerCase()
    
    const words = allText
      .split(/\s+/)
      .filter(word => word.length > 3 && !['this', 'that', 'with', 'have', 'will', 'been', 'from', 'they', 'know', 'want', 'been', 'good', 'much', 'some', 'time', 'very', 'when', 'come', 'here', 'just', 'like', 'long', 'make', 'many', 'over', 'such', 'take', 'than', 'them', 'well', 'were'].includes(word))
    
    const wordCounts = words.reduce((acc, word) => {
      acc[word] = (acc[word] || 0) + 1
      return acc
    }, {} as Record<string, number>)
    
    return Object.entries(wordCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 20)
      .map(([word, count]) => ({ word, count }))
  }, [filteredEntries])

  // Statistics
  const stats = useMemo(() => {
    if (filteredEntries.length === 0) {
      return {
        avgIntensity: 0,
        totalEntries: 0,
        mostCommonEmotion: null,
        intensityTrend: 0
      }
    }

    const avgIntensity = filteredEntries.reduce((sum, entry) => sum + entry.intensity, 0) / filteredEntries.length
    
    const emotionCounts = filteredEntries.reduce((acc, entry) => {
      acc[entry.emotion] = (acc[entry.emotion] || 0) + 1
      return acc
    }, {} as Record<EmotionType, number>)
    
    const mostCommonEmotion = Object.entries(emotionCounts)
      .sort(([, a], [, b]) => b - a)[0]?.[0] as EmotionType
    
    // Calculate trend (compare first half vs second half)
    const midPoint = Math.floor(filteredEntries.length / 2)
    const firstHalf = filteredEntries.slice(0, midPoint)
    const secondHalf = filteredEntries.slice(midPoint)
    
    const firstHalfAvg = firstHalf.length > 0 
      ? firstHalf.reduce((sum, entry) => sum + entry.intensity, 0) / firstHalf.length 
      : 0
    const secondHalfAvg = secondHalf.length > 0 
      ? secondHalf.reduce((sum, entry) => sum + entry.intensity, 0) / secondHalf.length 
      : 0
    
    const intensityTrend = secondHalfAvg - firstHalfAvg
    
    return {
      avgIntensity,
      totalEntries: filteredEntries.length,
      mostCommonEmotion,
      intensityTrend
    }
  }, [filteredEntries])

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] dark:from-dark-bg-primary dark:via-dark-bg-secondary dark:to-dark-bg-tertiary flex items-center justify-center p-4 transition-colors duration-300">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-dark-text-primary mb-4 transition-colors duration-300">Please log in to view your trends</h2>
          <button
            onClick={() => navigate('/auth')}
            className="bg-[#E9C46A] dark:bg-dark-accent-primary hover:bg-[#E9C46A]/90 dark:hover:bg-dark-accent-primary/90 text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg transition-colors duration-300"
          >
            Go to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] dark:from-dark-bg-primary dark:via-dark-bg-secondary dark:to-dark-bg-tertiary p-4 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <button
              onClick={() => navigate('/')}
              className="p-2 hover:bg-white/20 dark:hover:bg-dark-bg-secondary/50 rounded-lg transition-colors mr-3"
            >
              <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-dark-text-secondary" />
            </button>
            <h1 className="font-display text-2xl font-bold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">Trends & Analytics</h1>
          </div>

          {/* Time Range Selector */}
          <div className="flex bg-white/80 dark:bg-dark-bg-primary rounded-lg p-1 transition-colors duration-300">
            {Object.entries(timeRangeOptions).map(([key, option]) => (
              <button
                key={key}
                onClick={() => handleTimeRangeChange(key as TimeRange)}
                className={`px-3 py-2 rounded-md text-sm transition-colors duration-300 ${
                  timeRange === key
                    ? 'bg-[#E9C46A] dark:bg-dark-accent-primary text-gray-800 dark:text-dark-text-primary'
                    : 'text-gray-600 dark:text-dark-text-secondary hover:text-gray-800 dark:hover:text-dark-text-primary'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E9C46A] dark:border-dark-accent-primary mx-auto transition-colors duration-300"></div>
            <p className="text-gray-600 dark:text-dark-text-secondary mt-2 transition-colors duration-300">Loading analytics...</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="text-center py-12">
            <TrendingUp className="w-16 h-16 text-gray-400 dark:text-dark-text-tertiary mx-auto mb-4 transition-colors duration-300" />
            <h3 className="text-lg font-medium text-gray-600 dark:text-dark-text-secondary mb-2 transition-colors duration-300">No data available</h3>
            <p className="text-gray-500 dark:text-dark-text-tertiary transition-colors duration-300">Start logging your moods to see trends and analytics</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary transition-colors duration-300">Average Intensity</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">
                      {stats.avgIntensity.toFixed(1)}/10
                    </p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-[#E9C46A] dark:text-dark-accent-primary transition-colors duration-300" />
                </div>
              </div>

              <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary transition-colors duration-300">Total Entries</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">{stats.totalEntries}</p>
                  </div>
                  <Calendar className="w-8 h-8 text-[#A8DADC] dark:text-dark-accent-secondary transition-colors duration-300" />
                </div>
              </div>

              <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary transition-colors duration-300">Most Common</p>
                    <p className="text-lg font-bold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">
                      {stats.mostCommonEmotion ? getEmotionConfig(stats.mostCommonEmotion).label : 'N/A'}
                    </p>
                  </div>
                  {stats.mostCommonEmotion && (
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold"
                      style={{ backgroundColor: getEmotionConfig(stats.mostCommonEmotion).color }}
                    >
                      {getEmotionConfig(stats.mostCommonEmotion).icon}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary transition-colors duration-300">Trend</p>
                    <p className={`text-2xl font-bold transition-colors duration-300 ${
                      stats.intensityTrend > 0 ? 'text-green-600 dark:text-green-400' : 
                      stats.intensityTrend < 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-dark-text-secondary'
                    }`}>
                      {stats.intensityTrend > 0 ? '+' : ''}{stats.intensityTrend.toFixed(1)}
                    </p>
                  </div>
                  <BarChart3 className={`w-8 h-8 transition-colors duration-300 ${
                    stats.intensityTrend > 0 ? 'text-green-500 dark:text-green-400' : 
                    stats.intensityTrend < 0 ? 'text-red-500 dark:text-red-400' : 'text-gray-500 dark:text-dark-text-tertiary'
                  }`} />
                </div>
              </div>
            </div>

            {/* Line Chart */}
            <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-xl font-semibold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">Mood Trends</h2>
                <div className="flex bg-gray-100 dark:bg-dark-bg-tertiary rounded-lg p-1 transition-colors duration-300">
                  <button
                    onClick={() => handleMetricChange('intensity')}
                    className={`px-3 py-1 rounded-md text-sm transition-colors duration-300 ${
                      selectedMetric === 'intensity'
                        ? 'bg-white dark:bg-dark-bg-secondary text-gray-800 dark:text-dark-text-primary shadow-sm dark:shadow-dark-border'
                        : 'text-gray-600 dark:text-dark-text-secondary hover:text-gray-800 dark:hover:text-dark-text-primary'
                    }`}
                  >
                    Intensity
                  </button>
                  <button
                    onClick={() => handleMetricChange('frequency')}
                    className={`px-3 py-1 rounded-md text-sm transition-colors duration-300 ${
                      selectedMetric === 'frequency'
                        ? 'bg-white dark:bg-dark-bg-secondary text-gray-800 dark:text-dark-text-primary shadow-sm dark:shadow-dark-border'
                        : 'text-gray-600 dark:text-dark-text-secondary hover:text-gray-800 dark:hover:text-dark-text-primary'
                    }`}
                  >
                    Frequency
                  </button>
                </div>
              </div>
              <div className="h-80">
                <Line
                  data={lineChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: false,
                      },
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        max: selectedMetric === 'intensity' ? 10 : undefined,
                        grid: {
                          color: 'rgba(0, 0, 0, 0.1)',
                        },
                      },
                      x: {
                        grid: {
                          display: false,
                        },
                      },
                    },
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Emotion Breakdown */}
              <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
                <h2 className="font-display text-xl font-semibold text-gray-800 dark:text-dark-text-primary mb-6 transition-colors duration-300">Emotion Breakdown</h2>
                <div className="h-80">
                  <Pie
                    data={emotionBreakdown}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: {
                          position: 'bottom',
                          labels: {
                            padding: 20,
                            usePointStyle: true,
                          },
                        },
                      },
                    }}
                  />
                </div>
              </div>

              {/* Word Cloud */}
              <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
                <h2 className="font-display text-xl font-semibold text-gray-800 dark:text-dark-text-primary mb-6 transition-colors duration-300">Common Words</h2>
                <div className="flex flex-wrap gap-2 justify-center">
                  {wordCloudData.map(({ word, count }) => {
                    const size = Math.max(12, Math.min(24, 12 + (count * 2)))
                    return (
                      <span
                        key={word}
                        className="px-3 py-1 bg-[#E9C46A]/20 dark:bg-dark-accent-primary/20 text-gray-700 dark:text-dark-text-primary rounded-full font-medium transition-colors duration-300"
                        style={{ fontSize: `${size}px` }}
                      >
                        {word}
                      </span>
                    )
                  })}
                </div>
                {wordCloudData.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-gray-500 dark:text-dark-text-tertiary transition-colors duration-300">No text data available for word analysis</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
})

export default Trends;