import { User } from '@supabase/supabase-js';
import { MoodEntry, EmotionType } from '../../types';

// Mock user factory
export const createMockUser = (overrides: Partial<User> = {}): User => ({
  id: 'test-user-id',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'test@example.com',
  email_confirmed_at: new Date().toISOString(),
  phone: '',
  confirmed_at: new Date().toISOString(),
  last_sign_in_at: new Date().toISOString(),
  app_metadata: {},
  user_metadata: {},
  identities: [],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides
});

// Mock mood entry factory
export const createMockMoodEntry = (overrides: Partial<MoodEntry> = {}): MoodEntry => ({
  id: 'test-entry-id',
  user_id: 'test-user-id',
  emotion: 'happy' as EmotionType,
  intensity: 7,
  notes: 'Test mood entry',
  tags: ['test', 'mood'],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),

  ...overrides
});

// Mock session factory
export const createMockSession = (overrides: any = {}) => ({
  access_token: 'mock-access-token',
  refresh_token: 'mock-refresh-token',
  expires_in: 3600,
  expires_at: Date.now() / 1000 + 3600,
  token_type: 'bearer',
  user: createMockUser(),
  ...overrides
});

// Mock file factory
export const createMockFile = (name = 'test.jpg', type = 'image/jpeg', size = 1024): File => {
  const file = new File(['test content'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

// Mock media URL factory
export const createMockMediaUrl = (fileId: string): string => {
  return `https://example.com/storage/media/${fileId}`;
};

export const createMockUserSettings = (overrides: any = {}) => ({
  theme: 'light' as const,
  notifications: true,
  language: 'en',
  timezone: 'UTC',
  ...overrides
});