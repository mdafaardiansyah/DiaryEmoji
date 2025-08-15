/**
 * Service Layer Index
 * Provides centralized exports for all service modules
 */

export { MoodEntryService } from './MoodEntryService'
export type {
  CreateMoodEntryData,
  UpdateMoodEntryData,
  MoodEntryFilters,
  PaginationOptions,
  MoodEntryStats
} from './MoodEntryService'

export { MediaService } from './MediaService'
export type {
  UploadMediaOptions,
  MediaUploadResult,
  MediaValidationOptions
} from './MediaService'

export { AuthService } from './AuthService'
export type {
  SignUpData,
  SignInData,
  UpdateProfileData,
  UpdatePasswordData,
  AuthState
} from './AuthService'