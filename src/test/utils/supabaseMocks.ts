// Mock functions for Jest - using jest directly
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';

// Mock auth callback type
type AuthCallback = (event: AuthChangeEvent, session: Session | null) => void;

// Mock response types
type AuthResponse = {
  data: { user: User | null; session: Session | null };
  error: any;
};

type SessionResponse = {
  data: { session: Session | null };
  error: any;
};

// Mock Supabase client
export const mockSupabaseClient = {
  auth: {
    signInWithPassword: jest.fn(),
    signInWithOAuth: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
    getSession: jest.fn(),
    getUser: jest.fn(),
    onAuthStateChange: jest.fn((callback: AuthCallback) => {
      // Store the callback for testing
      (mockSupabaseClient.auth.onAuthStateChange as any).callback = callback;
      return {
        data: { subscription: { unsubscribe: jest.fn() } }
      };
    }) as any,
    resetPasswordForEmail: jest.fn(),
    updateUser: jest.fn()
  },
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    range: jest.fn().mockReturnThis(),
    single: jest.fn(),
    maybeSingle: jest.fn(),
    then: jest.fn()
  })),
  storage: {
    from: jest.fn(() => ({
      upload: jest.fn(),
      download: jest.fn(),
      remove: jest.fn(),
      list: jest.fn(),
      getPublicUrl: jest.fn(() => ({
        data: { publicUrl: 'https://example.com/mock-url' }
      }))
    }))
  },
  channel: jest.fn(() => ({
    on: jest.fn().mockReturnThis(),
    subscribe: jest.fn(() => 'SUBSCRIBED'),
    unsubscribe: jest.fn()
  })),
  removeChannel: jest.fn()
};

// Mock Supabase module
jest.mock('../../lib/supabase', () => ({
  supabase: mockSupabaseClient
}));

export default mockSupabaseClient;