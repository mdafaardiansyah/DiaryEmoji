import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Calendar, TrendingUp, Flame } from 'lucide-react'
import { format } from 'date-fns'

import { useAuth } from '../contexts/AuthContext'
import { useMoodEntries } from '../hooks/useMoodEntries'
import { MoodEntry, MoodStreak } from '../types'
import { getEmotionConfig } from '../constants/emotions'
import { NAVIGATION, BUTTONS, FORM_LABELS, COLORS } from '../constants'
import MoodEntryModal from '../components/features/MoodEntryModal'
import ProfileMenu from '../components/shared/ProfileMenu'
import { NotificationMenu } from '../components/shared/NotificationMenu'

const Home: React.FC = React.memo(() => {
  const { user, loading: authLoading } = useAuth()
  const { entries, loading, getMoodStreak, getRecentEntries } = useMoodEntries()

  const [streak, setStreak] = useState<MoodStreak>({ current_streak: 0, longest_streak: 0, last_entry_date: '' })
  const [selectedEntry, setSelectedEntry] = useState<MoodEntry | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Memoized recent entries to avoid unnecessary re-renders
  const recentEntries = useMemo(() => entries.slice(0, 3), [entries])

  // Memoized entry click handler
  const handleEntryClick = useCallback((entry: MoodEntry) => {
    setSelectedEntry(entry)
    setIsModalOpen(true)
  }, [])

  const loadData = useCallback(async () => {
    try {
      const streakData = await getMoodStreak()
      setStreak(streakData)
    } catch (error) {
      console.error('Error loading home data:', error)
    }
  }, [getMoodStreak])

  useEffect(() => {
    if (user && !authLoading) {
      loadData()
    }
  }, [user, authLoading, loadData])

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] dark:from-dark-bg-primary dark:via-dark-bg-secondary dark:to-dark-bg-tertiary flex items-center justify-center p-4 transition-colors duration-300">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#E9C46A] dark:border-dark-accent-primary mx-auto mb-4"></div>
          <p className="text-lg text-gray-600 dark:text-dark-text-secondary transition-colors duration-300">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Mood Journal
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Track your emotions and discover patterns in your mental wellness journey.
          </p>
          <div className="space-y-4">
            <Link
              to="/auth"
              className="block w-full bg-[#E9C46A] hover:bg-[#E9C46A]/90 text-gray-800 font-semibold py-3 px-6 rounded-lg transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] via-[#A8DADC] to-[#E9C46A] dark:from-dark-bg-primary dark:via-dark-bg-secondary dark:to-dark-bg-tertiary p-4 transition-colors duration-300">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="relative mb-8">
          {/* Navigation Menu */}
          <div className="absolute top-0 right-0 flex items-center space-x-3">
            <NotificationMenu />
            <ProfileMenu />
          </div>
          
          {/* Welcome Text */}
          <div className="text-center">
            <h1 className="font-display text-3xl font-semibold text-gray-800 dark:text-dark-text-primary mb-2 transition-colors duration-300">
              Welcome back! 👋
            </h1>
            <p className="font-sans text-gray-600 dark:text-dark-text-secondary transition-colors duration-300">
              How are you feeling today?
            </p>
          </div>
        </div>

        {/* Quick Entry Button */}
        <div className="mb-8">
          <Link
            to="/new-entry"
            className="block w-full bg-[#E9C46A] hover:bg-[#E9C46A]/90 text-gray-800 font-semibold py-4 px-6 rounded-xl transition-all transform hover:scale-105 shadow-lg"
          >
            <div className="flex items-center justify-center space-x-3">
              <Plus className="w-6 h-6" />
              <span className="text-lg">Add New Entry</span>
            </div>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {/* Current Streak */}
          <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
            <div className="flex items-center space-x-3 mb-2">
              <Flame className="w-6 h-6 text-orange-500 dark:text-dark-accent-secondary" />
              <h3 className="font-semibold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">Current Streak</h3>
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-dark-text-primary transition-colors duration-300">
              {streak.current_streak} {streak.current_streak === 1 ? 'day' : 'days'}
            </p>
          </div>

          {/* Longest Streak */}
          <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
            <div className="flex items-center space-x-3 mb-2">
              <TrendingUp className="w-6 h-6 text-green-500 dark:text-dark-accent-tertiary" />
              <h3 className="font-semibold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">Best Streak</h3>
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-dark-text-primary transition-colors duration-300">
              {streak.longest_streak} {streak.longest_streak === 1 ? 'day' : 'days'}
            </p>
          </div>

          {/* Total Entries */}
          <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
            <div className="flex items-center space-x-3 mb-2">
              <Calendar className="w-6 h-6 text-blue-500 dark:text-dark-accent-primary" />
              <h3 className="font-semibold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">Total Entries</h3>
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-dark-text-primary transition-colors duration-300">
              {entries.length}
            </p>
          </div>
        </div>

        {/* Recent Entries */}
        <div className="bg-white/80 dark:bg-dark-bg-secondary/80 backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-semibold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">Recent Entries</h2>
            <Link
              to="/history"
              className="text-[#E9C46A] dark:text-dark-accent-primary hover:text-[#E9C46A]/80 dark:hover:text-dark-accent-primary/80 font-medium transition-colors"
            >
              View All
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E9C46A] dark:border-dark-accent-primary mx-auto"></div>
              <p className="text-gray-600 dark:text-dark-text-secondary mt-2 transition-colors duration-300">Loading entries...</p>
            </div>
          ) : entries.length > 0 ? (
            <div className="space-y-3">
              {recentEntries.map((entry) => {
                const emotionConfig = getEmotionConfig(entry.emotion)
                return (
                  <div
                    key={entry.id}
                    className="flex items-center space-x-4 p-4 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary/80 transition-colors duration-300 cursor-pointer"
                    onClick={() => handleEntryClick(entry)}
                  >
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold"
                      style={{ backgroundColor: emotionConfig.color }}
                    >
                      {emotionConfig.label.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-sans font-medium text-gray-800 dark:text-dark-text-primary transition-colors duration-300">
                          {emotionConfig.label}
                        </h3>
                        <span className="font-sans text-sm text-gray-500 dark:text-dark-text-tertiary transition-colors duration-300">
                          Intensity: {entry.intensity}/10
                        </span>
                      </div>
                      {entry.notes && (
                        <p className="font-sans text-gray-600 dark:text-dark-text-secondary text-sm mt-1 line-clamp-2 transition-colors duration-300">
                          {entry.notes}
                        </p>
                      )}
                      <p className="font-sans text-xs text-gray-500 dark:text-dark-text-tertiary mt-1 transition-colors duration-300">
                        {format(new Date(entry.created_at), 'MMM d, yyyy \u2022 h:mm a')}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-gray-400 dark:text-dark-text-tertiary mx-auto mb-3 transition-colors duration-300" />
              <p className="font-sans text-gray-600 dark:text-dark-text-secondary mb-4 transition-colors duration-300">No entries yet</p>
              <Link
                to="/new-entry"
                className="inline-flex items-center space-x-2 bg-[#E9C46A] dark:bg-dark-accent-primary hover:bg-[#E9C46A]/90 dark:hover:bg-dark-accent-primary/90 text-gray-800 dark:text-dark-text-primary font-medium py-2 px-4 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Create your first entry</span>
              </Link>
            </div>
          )}
        </div>

        {/* Quick Navigation */}
        <div className="grid grid-cols-2 gap-4 mt-8">
          <Link
            to="/history"
            className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border hover:shadow-xl transition-all transform hover:scale-105"
          >
            <div className="text-center">
              <Calendar className="w-8 h-8 text-[#A8DADC] dark:text-dark-accent-primary mx-auto mb-2 transition-colors duration-300" />
              <h3 className="font-semibold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">View History</h3>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1 transition-colors duration-300">Browse past entries</p>
            </div>
          </Link>

          <Link
            to="/trends"
            className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border hover:shadow-xl transition-all transform hover:scale-105"
          >
            <div className="text-center">
              <TrendingUp className="w-8 h-8 text-[#A8DADC] dark:text-dark-accent-primary mx-auto mb-2 transition-colors duration-300" />
              <h3 className="font-semibold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">View Trends</h3>
              <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1 transition-colors duration-300">Analyze your mood</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && selectedEntry && (
        <MoodEntryModal
          entry={selectedEntry}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false)
            setSelectedEntry(null)
          }}
        />
      )}
    </div>
  )
})

export default Home