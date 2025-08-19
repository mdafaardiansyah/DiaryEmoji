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

// Create mock Supabase client using Jest mocks
export const createMockSupabaseClient = () => {
  const mockClient = {
    auth: {
      signInWithPassword: jest.fn<Promise<AuthResponse>, any[]>(),
      signInWithOAuth: jest.fn<Promise<AuthResponse>, any[]>(),
      signUp: jest.fn<Promise<AuthResponse>, any[]>(),
      signOut: jest.fn<Promise<{ error: any }>, any[]>(),
      getSession: jest.fn<Promise<SessionResponse>, any[]>(),
      getUser: jest.fn<Promise<{ data: { user: User | null }; error: any }>, any[]>(),
      onAuthStateChange: jest.fn().mockImplementation((callback: AuthCallback) => {
        // Store the callback for testing
        (mockClient.auth.onAuthStateChange as any).callback = callback;
        return {
          data: { subscription: { unsubscribe: jest.fn() } }
        };
      }),
      resetPasswordForEmail: jest.fn<Promise<{ data: any; error: any }>, any[]>(),
      updateUser: jest.fn<Promise<{ data: { user: User | null }; error: any }>, any[]>()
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

return mockClient;
};

// Create a single instance for consistent mocking
const mockClient = createMockSupabaseClient();

// Export both the factory function and the instance
export const mockSupabaseClient = mockClient;
export default mockClient;