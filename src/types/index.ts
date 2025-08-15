// Emotion types
export type EmotionType = 
  | 'happy'
  | 'sad'
  | 'anxious'
  | 'calm'
  | 'excited'
  | 'frustrated'
  | 'peaceful'
  | 'overwhelmed'
  | 'grateful'
  | 'angry'

// Media attachment types
export type MediaType = 'photo' | 'voice'

// Database interfaces
export interface MoodEntry {
  id: string
  user_id: string
  emotion: EmotionType
  text_content?: string
  mood_intensity: number // 1-10 scale
  created_at: string
  updated_at: string
  metadata?: Record<string, any>
  media_attachments?: MediaAttachment[]
  photo_url?: string
  voice_note_url?: string
}

export interface MediaAttachment {
  id: string
  mood_entry_id: string
  file_type: MediaType
  file_url: string
  file_name?: string
  file_size?: number
  created_at: string
}

export interface UserPreferences {
  id: string
  user_id: string
  notification_settings: {
    daily_reminder: boolean
    reminder_time: string // HH:MM format
  }
  privacy_settings: {
    data_sharing: boolean
    analytics: boolean
  }
  timezone: string
  theme: 'light' | 'dark'
  updated_at: string
  dataRetention?: string
  dataProcessingConsent?: boolean
  marketingCommunications?: boolean
}

// Form interfaces
export interface NewMoodEntryForm {
  emotion: EmotionType
  text_content: string
  mood_intensity: number
  photos: File[]
  voice_recording?: Blob
  photo_url: string
  voice_note_url: string
}

// Chart data interfaces
export interface MoodTrendData {
  date: string
  mood_intensity: number
  emotion: EmotionType
}

export interface EmotionBreakdown {
  emotion: EmotionType
  count: number
  percentage: number
}

export interface WordCloudData {
  text: string
  value: number
}

// UI state interfaces
export interface FilterOptions {
  dateRange: {
    start: Date
    end: Date
  }
  emotions: EmotionType[]
  intensityRange: {
    min: number
    max: number
  }
}

export interface ViewMode {
  type: 'timeline' | 'calendar' | 'grid'
}

// Utility types
export interface ApiResponse<T> {
  data: T | null
  error: string | null
  loading: boolean
}

export interface PaginationOptions {
  page: number
  limit: number
  total?: number
}

// Emotion configuration
export interface EmotionConfig {
  emotion: EmotionType
  label: string
  color: string
  icon: string
  description: string
}

// Streak data
export interface MoodStreak {
  current_streak: number
  longest_streak: number
  last_entry_date: string
}