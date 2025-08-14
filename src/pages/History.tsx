import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Calendar as CalendarIcon, List, Search, Filter } from 'lucide-react'
import Calendar from 'react-calendar'
import { useAuth } from '../contexts/AuthContext'
import { useMoodEntries } from '../hooks/useMoodEntries'
import { MoodEntry, EmotionType, FilterOptions } from '../types'
import { getEmotionConfig } from '../constants/emotions'
import { format, startOfDay, endOfDay, isWithinInterval } from 'date-fns'
import 'react-calendar/dist/Calendar.css'

type ViewMode = 'timeline' | 'calendar'
type Value = Date | null
type ValuePiece = Date | null

const History: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { entries, loading } = useMoodEntries()
  const [viewMode, setViewMode] = useState<ViewMode>('timeline')
  const [selectedDate, setSelectedDate] = useState<Value>(new Date())
  const [searchTerm, setSearchTerm] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<FilterOptions>({
    emotions: [],
    dateRange: { start: null, end: null },
    intensityRange: { min: 1, max: 10 }
  })
  const [filteredEntries, setFilteredEntries] = useState<MoodEntry[]>([])

  useEffect(() => {
    applyFilters()
  }, [entries, searchTerm, filters])

  const applyFilters = () => {
    let filtered = [...entries]

    // Search filter
    if (searchTerm.trim()) {
      filtered = filtered.filter(entry =>
        entry.text_content?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Emotion filter
    if (filters.emotions.length > 0) {
      filtered = filtered.filter(entry =>
        filters.emotions.includes(entry.emotion)
      )
    }

    // Date range filter
    if (filters.dateRange.start && filters.dateRange.end) {
      filtered = filtered.filter(entry => {
        const entryDate = new Date(entry.created_at)
        return isWithinInterval(entryDate, {
          start: startOfDay(filters.dateRange.start!),
          end: endOfDay(filters.dateRange.end!)
        })
      })
    }

    // Intensity filter
    filtered = filtered.filter(entry =>
      entry.mood_intensity >= filters.intensityRange.min &&
      entry.mood_intensity <= filters.intensityRange.max
    )

    setFilteredEntries(filtered)
  }

  const getEntriesForDate = (date: Date): MoodEntry[] => {
    return entries.filter(entry => {
      const entryDate = new Date(entry.created_at)
      return format(entryDate, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
    })
  }

  const hasEntryOnDate = (date: Date): boolean => {
    return getEntriesForDate(date).length > 0
  }

  const getDateTileContent = ({ date }: { date: Date }) => {
    const dayEntries = getEntriesForDate(date)
    if (dayEntries.length === 0) return null

    return (
      <div className="flex justify-center mt-1">
        <div className="w-2 h-2 bg-[#E9C46A] rounded-full"></div>
      </div>
    )
  }

  const toggleEmotionFilter = (emotion: EmotionType) => {
    setFilters(prev => ({
      ...prev,
      emotions: prev.emotions.includes(emotion)
        ? prev.emotions.filter(e => e !== emotion)
        : [...prev.emotions, emotion]
    }))
  }

  const clearFilters = () => {
    setFilters({
      emotions: [],
      dateRange: { start: null, end: null },
      intensityRange: { min: 1, max: 10 }
    })
    setSearchTerm('')
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Please log in to view your history</h2>
          <button
            onClick={() => navigate('/auth')}
            className="bg-[#E9C46A] hover:bg-[#E9C46A]/90 text-gray-800 font-semibold py-2 px-4 rounded-lg transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <button
              onClick={() => navigate('/')}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors mr-3"
            >
              <ArrowLeft className="w-6 h-6 text-gray-700" />
            </button>
            <h1 className="font-display text-2xl font-bold text-gray-800">History</h1>
          </div>

          {/* View Mode Toggle */}
          <div className="flex bg-white/80 rounded-lg p-1">
            <button
              onClick={() => setViewMode('timeline')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                viewMode === 'timeline'
                  ? 'bg-[#E9C46A] text-gray-800'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <List className="w-4 h-4" />
              <span>Timeline</span>
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-[#E9C46A] text-gray-800'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <CalendarIcon className="w-4 h-4" />
              <span>Calendar</span>
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search your entries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#E9C46A] focus:border-transparent outline-none"
              />
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                showFilters || filters.emotions.length > 0
                  ? 'bg-[#E9C46A] text-gray-800'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span>Filters</span>
              {filters.emotions.length > 0 && (
                <span className="bg-white text-gray-800 text-xs px-2 py-1 rounded-full">
                  {filters.emotions.length}
                </span>
              )}
            </button>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="space-y-4">
                {/* Emotion Filters */}
                <div>
                  <h3 className="font-medium text-gray-800 mb-2">Emotions</h3>
                  <div className="flex flex-wrap gap-2">
                    {['happy', 'sad', 'anxious', 'calm', 'excited', 'frustrated', 'peaceful', 'overwhelmed', 'grateful', 'angry'].map((emotion) => {
                      const config = getEmotionConfig(emotion as EmotionType)
                      const isSelected = filters.emotions.includes(emotion as EmotionType)
                      return (
                        <button
                          key={emotion}
                          onClick={() => toggleEmotionFilter(emotion as EmotionType)}
                          className={`px-3 py-1 rounded-full text-sm transition-colors ${
                            isSelected
                              ? 'text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                          style={{
                            backgroundColor: isSelected ? config.color : undefined
                          }}
                        >
                          {config.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Intensity Range */}
                <div>
                  <h3 className="font-medium text-gray-800 mb-2">
                    Intensity: {filters.intensityRange.min} - {filters.intensityRange.max}
                  </h3>
                  <div className="flex items-center space-x-4">
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={filters.intensityRange.min}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        intensityRange: { ...prev.intensityRange, min: parseInt(e.target.value) }
                      }))}
                      className="flex-1"
                    />
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={filters.intensityRange.max}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        intensityRange: { ...prev.intensityRange, max: parseInt(e.target.value) }
                      }))}
                      className="flex-1"
                    />
                  </div>
                </div>

                {/* Clear Filters */}
                <button
                  onClick={clearFilters}
                  className="text-sm text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Clear all filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        {viewMode === 'timeline' ? (
          /* Timeline View */
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E9C46A] mx-auto"></div>
                <p className="text-gray-600 mt-2">Loading entries...</p>
              </div>
            ) : filteredEntries.length > 0 ? (
              filteredEntries.map((entry) => {
                const emotionConfig = getEmotionConfig(entry.emotion)
                return (
                  <div
                    key={entry.id}
                    className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow"
                  >
                    <div className="flex items-start space-x-4">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0"
                        style={{ backgroundColor: emotionConfig.color }}
                      >
                        {emotionConfig.icon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <h3 className="font-semibold text-gray-800">
                              {emotionConfig.label}
                            </h3>
                            <span className="font-sans text-sm text-gray-500">
                              Intensity: {entry.mood_intensity}/10
                            </span>
                          </div>
                          <p className="font-sans text-sm text-gray-500">
                            {format(new Date(entry.created_at), 'MMM d, yyyy \u2022 h:mm a')}
                          </p>
                        </div>
                        
                        {entry.text_content && (
                          <p className="font-sans text-gray-700 mb-3">{entry.text_content}</p>
                        )}
                        
                        <div className="flex items-center space-x-4">
                          {entry.photo_url && (
                            <img
                              src={entry.photo_url}
                              alt="Entry photo"
                              className="w-16 h-16 object-cover rounded-lg"
                            />
                          )}
                          {entry.voice_note_url && (
                            <audio controls className="h-8">
                              <source src={entry.voice_note_url} type="audio/webm" />
                            </audio>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-12">
                <CalendarIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="font-display text-lg font-medium text-gray-600 mb-2">No entries found</h3>
                <p className="font-sans text-gray-500">Try adjusting your search or filters</p>
              </div>
            )}
          </div>
        ) : (
          /* Calendar View */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Calendar */}
            <div className="lg:col-span-2">
              <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
                <Calendar
                  onChange={(value) => {
                    if (value instanceof Date) {
                      setSelectedDate(value)
                    } else if (Array.isArray(value) && value[0] instanceof Date) {
                      setSelectedDate(value[0])
                    }
                  }}
                  value={selectedDate}
                  tileContent={getDateTileContent}
                  className="w-full border-none"
                  tileClassName={({ date }) => {
                    const hasEntry = hasEntryOnDate(date)
                    return hasEntry ? 'has-entry' : ''
                  }}
                />
              </div>
            </div>

            {/* Selected Date Entries */}
            <div className="lg:col-span-1">
              <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
                <h3 className="font-semibold text-gray-800 mb-4">
                  {selectedDate ? format(selectedDate, 'MMMM d, yyyy') : 'Select a date'}
                </h3>
                
                {selectedDate && (
                  <div className="space-y-3">
                    {getEntriesForDate(selectedDate).map((entry) => {
                      const emotionConfig = getEmotionConfig(entry.emotion)
                      return (
                        <div
                          key={entry.id}
                          className="p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="flex items-center space-x-2 mb-2">
                            <div
                              className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-semibold"
                              style={{ backgroundColor: emotionConfig.color }}
                            >
                              {emotionConfig.label.charAt(0)}
                            </div>
                            <span className="font-medium text-gray-800">
                              {emotionConfig.label}
                            </span>
                            <span className="text-xs text-gray-500">
                              {entry.mood_intensity}/10
                            </span>
                          </div>
                          {entry.text_content && (
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {entry.text_content}
                            </p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            {format(new Date(entry.created_at), 'h:mm a')}
                          </p>
                        </div>
                      )
                    })}
                    
                    {getEntriesForDate(selectedDate).length === 0 && (
                      <p className="text-gray-500 text-sm">No entries for this date</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .react-calendar {
          background: transparent !important;
          border: none !important;
          font-family: inherit !important;
        }
        
        .react-calendar__tile {
          background: transparent !important;
          border: none !important;
          color: #374151 !important;
        }
        
        .react-calendar__tile:enabled:hover {
          background: #E9C46A !important;
          color: #1F2937 !important;
        }
        
        .react-calendar__tile--active {
          background: #E9C46A !important;
          color: #1F2937 !important;
        }
        
        .react-calendar__tile.has-entry {
          background: #F3F4F6 !important;
        }
      `}</style>
    </div>
  )
}

export default History