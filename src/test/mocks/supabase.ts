import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import {
  TEST_CREDENTIALS,
  MOCK_AUTHENTICATED_USER,
  MOCK_AUTHENTICATED_SESSION,
  createMockAuthResponse,
  createMockSignUpResponse,
  createMockSessionResponse
} from '../utils/authTestConfig';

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
      signInWithPassword: jest.fn().mockImplementation(({ email, password }) => {
        // Check if using test credentials
        if (email === TEST_CREDENTIALS.email && password === TEST_CREDENTIALS.password) {
          return Promise.resolve(createMockAuthResponse(true));
        }
        // Default success for other valid credentials
        return Promise.resolve(createMockAuthResponse(true));
      }),
      signInWithOAuth: jest.fn<Promise<AuthResponse>, any[]>(),
      signUp: jest.fn().mockImplementation(({ email, password }) => {
        // Bypass email verification for test credentials
        if (email === TEST_CREDENTIALS.email && password === TEST_CREDENTIALS.password) {
          return Promise.resolve(createMockSignUpResponse(true));
        }
        // Default success with immediate session (no email verification)
        return Promise.resolve(createMockSignUpResponse(true));
      }),
      signOut: jest.fn<Promise<{ error: any }>, any[]>(),
      getSession: jest.fn().mockResolvedValue(createMockSessionResponse(true)),
      getUser: jest.fn().mockResolvedValue({
        data: {
          user: MOCK_AUTHENTICATED_USER
        },
        error: null
      }),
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
  from: jest.fn((table: string) => {
    const mockQueryBuilder = {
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
    };

    // Configure specific behavior for profiles table
    if (table === 'profiles') {
      mockQueryBuilder.single = jest.fn().mockImplementation(() => {
        // Check if this is for the test user ID
        const eqCalls = (mockQueryBuilder.eq as jest.Mock).mock.calls;
        const lastEqCall = eqCalls[eqCalls.length - 1];
        
        if (lastEqCall && lastEqCall[1] === MOCK_AUTHENTICATED_USER.id) {
          // Return mock profile for authenticated user
          return Promise.resolve({
            data: {
              id: MOCK_AUTHENTICATED_USER.id,
              display_name: MOCK_AUTHENTICATED_USER.user_metadata?.name || 'Test User',
              email: MOCK_AUTHENTICATED_USER.email,
              bio: 'Test bio',
              avatar_url: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            },
            error: null
          });
        } else {
          // Return not found error for other user IDs
          return Promise.resolve({
            data: null,
            error: { code: 'PGRST116', message: 'No rows found' }
          });
        }
      });
    }

    return mockQueryBuilder;
  }),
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