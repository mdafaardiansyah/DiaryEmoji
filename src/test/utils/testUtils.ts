import { EmotionType } from '../../types';
import { MoodEntry } from '../../types/mood';
import { User } from '@supabase/supabase-js';

export function createMockUser(): User {
  return {
    id: 'mock-user-id',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: new Date().toISOString(),
  };
}

export function createMockMoodEntry(overrides: Partial<MoodEntry> = {}): MoodEntry {
  return {
    id: 'mock-entry-id',
    user_id: 'mock-user-id',
    emotion: 'happy' as EmotionType,
    intensity: 5,
    notes: 'Mock note',
    tags: [],
    created_at: new Date().toISOString(),
    ...overrides,
  };
}