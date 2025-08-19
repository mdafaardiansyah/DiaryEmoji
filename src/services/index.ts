// Services
export { default as MoodEntryService } from './MoodEntryService'
export { default as MediaService } from './MediaService'
export { default as AuthService } from './AuthService'

// Service-specific interfaces
export type {
  UploadMediaOptions,
  MediaUploadResult,
  MediaValidationOptions
} from './MediaService'

// Re-export types from types directory
export type {
  MoodEntry,
  CreateMoodEntryData,
  UpdateMoodEntryData,
  MoodEntryStats,
  MediaAttachment,
  MediaType,
  EmotionType,
  SignInData,
  SignUpData,
  UpdateProfileData,
  UserProfile,
  MoodFilters as MoodEntryFilters,
  PaginationOptions
} from '../types'