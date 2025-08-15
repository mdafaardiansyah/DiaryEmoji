// API-related types and interfaces

// Base API Types
export interface ApiResponse<T = any> {
  data: T | null;
  error: string | null;
  loading: boolean;
  success?: boolean;
  message?: string;
}

export interface ApiError {
  message: string;
  code?: string | number;
  details?: Record<string, any>;
  statusCode?: number;
  timestamp?: string;
}

export interface ApiSuccess<T = any> {
  data: T;
  message?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    hasMore?: boolean;
  };
}

// Request/Response Wrappers
export interface PaginatedRequest {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
  filters?: Record<string, any>;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Authentication API Types
export interface SignUpRequest {
  email: string;
  password: string;
  display_name?: string;
}

export interface SignUpResponse {
  user: {
    id: string;
    email: string;
    display_name?: string;
  };
  session: {
    access_token: string;
    refresh_token: string;
    expires_at: number;
  };
}

export interface SignInRequest {
  email: string;
  password: string;
}

export interface SignInResponse extends SignUpResponse {}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface RefreshTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetResponse {
  message: string;
}

export interface PasswordUpdateRequest {
  current_password: string;
  new_password: string;
}

// User Profile API Types
export interface UpdateProfileRequest {
  display_name?: string;
  bio?: string;
  avatar_url?: string;
}

export interface UpdateProfileResponse {
  user: {
    id: string;
    email: string;
    display_name?: string;
    bio?: string;
    avatar_url?: string;
    updated_at: string;
  };
}

export interface GetProfileResponse {
  user: {
    id: string;
    email: string;
    display_name?: string;
    bio?: string;
    avatar_url?: string;
    created_at: string;
    updated_at: string;
  };
}

// Mood Entry API Types
export interface CreateMoodEntryRequest {
  emotion: string;
  intensity: number;
  notes?: string;
  tags?: string[];
  activities?: string[];
  photo?: File;
  voice_note?: Blob;
}

export interface CreateMoodEntryResponse {
  entry: {
    id: string;
    user_id: string;
    emotion: string;
    intensity: number;
    notes?: string;
    tags?: string[];
    activities?: string[];
    photo_url?: string;
    voice_note_url?: string;
    created_at: string;
    updated_at: string;
  };
}

export interface UpdateMoodEntryRequest {
  emotion?: string;
  intensity?: number;
  notes?: string;
  tags?: string[];
  activities?: string[];
}

export interface UpdateMoodEntryResponse extends CreateMoodEntryResponse {}

export interface GetMoodEntriesRequest extends PaginatedRequest {
  date_from?: string;
  date_to?: string;
  emotions?: string[];
  intensity_min?: number;
  intensity_max?: number;
  has_media?: boolean;
  tags?: string[];
}

export interface GetMoodEntriesResponse extends PaginatedResponse<any> {}

export interface DeleteMoodEntryResponse {
  message: string;
}

// Analytics API Types
export interface GetAnalyticsRequest {
  date_from?: string;
  date_to?: string;
  granularity?: 'day' | 'week' | 'month';
  metrics?: string[];
}

export interface GetAnalyticsResponse {
  stats: {
    total_entries: number;
    average_intensity: number;
    most_common_emotion: string;
    current_streak: number;
    longest_streak: number;
  };
  trends: {
    emotion_distribution: Array<{
      emotion: string;
      count: number;
      percentage: number;
    }>;
    intensity_trends: Array<{
      date: string;
      average_intensity: number;
    }>;
    weekly_patterns: Record<string, number>;
    monthly_patterns: Record<string, number>;
  };
  insights: string[];
}

// Notifications API Types
export interface GetNotificationsRequest extends PaginatedRequest {
  unread_only?: boolean;
  type?: string;
}

export interface GetNotificationsResponse extends PaginatedResponse<any> {}

export interface MarkNotificationReadRequest {
  notification_id: string;
}

export interface MarkNotificationReadResponse {
  message: string;
}

export interface MarkAllNotificationsReadResponse {
  message: string;
  count: number;
}

// Settings API Types
export interface UpdatePrivacySettingsRequest {
  data_visibility?: 'private' | 'friends' | 'public';
  activity_tracking?: boolean;
  analytics_opt_in?: boolean;
  third_party_sharing?: boolean;
  location_tracking?: boolean;
  profile_visibility?: 'private' | 'public';
}

export interface UpdatePrivacySettingsResponse {
  settings: {
    data_visibility: 'private' | 'friends' | 'public';
    activity_tracking: boolean;
    analytics_opt_in: boolean;
    third_party_sharing: boolean;
    location_tracking: boolean;
    profile_visibility: 'private' | 'public';
    updated_at: string;
  };
}

export interface UpdateSecuritySettingsRequest {
  two_factor_enabled?: boolean;
  session_timeout?: number;
  login_notifications?: boolean;
  account_recovery_enabled?: boolean;
}

export interface UpdateSecuritySettingsResponse {
  settings: {
    two_factor_enabled: boolean;
    session_timeout: number;
    login_notifications: boolean;
    password_last_changed: string;
    backup_codes_generated: boolean;
    account_recovery_enabled: boolean;
    updated_at: string;
  };
}

// File Upload API Types
export interface FileUploadRequest {
  file: File;
  bucket: string;
  path?: string;
}

export interface FileUploadResponse {
  url: string;
  path: string;
  size: number;
  type: string;
  uploaded_at: string;
}

export interface FileDeleteRequest {
  path: string;
  bucket: string;
}

export interface FileDeleteResponse {
  message: string;
}

// Data Export/Import API Types
export interface DataExportRequest {
  format: 'json' | 'csv' | 'pdf';
  date_from?: string;
  date_to?: string;
  include_media?: boolean;
}

export interface DataExportResponse {
  download_url: string;
  expires_at: string;
  file_size: number;
  format: string;
}

export interface DataImportRequest {
  file: File;
  format: 'json' | 'csv';
  overwrite_existing?: boolean;
}

export interface DataImportResponse {
  imported_count: number;
  skipped_count: number;
  errors: string[];
  success: boolean;
}

// Search API Types
export interface SearchRequest {
  query: string;
  type?: 'entries' | 'all';
  limit?: number;
  filters?: {
    date_from?: string;
    date_to?: string;
    emotions?: string[];
    tags?: string[];
  };
}

export interface SearchResponse {
  results: Array<{
    id: string;
    type: 'entry';
    title: string;
    content: string;
    date: string;
    relevance_score: number;
    highlights: string[];
  }>;
  total: number;
  query: string;
  took: number;
}

// Health Check API Types
export interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  version: string;
  services: {
    database: 'up' | 'down';
    storage: 'up' | 'down';
    auth: 'up' | 'down';
  };
}

// Webhook Types
export interface WebhookPayload<T = any> {
  event: string;
  data: T;
  timestamp: string;
  signature: string;
}

export interface WebhookResponse {
  received: boolean;
  processed: boolean;
  message?: string;
}