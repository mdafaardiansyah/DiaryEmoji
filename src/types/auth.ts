export interface UserProfile {
  id: string
  display_name: string | null
  email: string
  bio: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface AuthState {
  user: any | null
  session: any | null
  profile: UserProfile | null
  isAuthenticated: boolean
  isInitialized: boolean
}

export interface SignUpData {
  email: string
  password: string
  confirmPassword?: string
  displayName?: string
  fullName?: string
}

export interface SignInData {
  email: string
  password: string
}

export interface UpdateProfileData {
  display_name?: string
  bio?: string
  avatar_url?: string
}

export interface PasswordChangeData {
  currentPassword: string
  newPassword: string
  confirmPassword?: string
}

export interface TwoFactorSetup {
  qrCode: string
  backupCodes: string[]
  secret: string
}

export interface ActiveSession {
  id: string
  device: string
  browser: string
  location: string
  lastActive: string
  current: boolean
}

export interface LoginHistoryEntry {
  id: string
  timestamp: string
  device: string
  browser: string
  location: string
  success: boolean
}