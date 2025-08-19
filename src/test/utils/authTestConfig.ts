import { User, Session } from '@supabase/supabase-js';
import { createMockUser, createMockSession } from './testFactories';

// Pre-configured test credentials
export const TEST_CREDENTIALS = {
  email: 'ardidafa21@gmail.com',
  password: '1233yuhan'
} as const;

// Pre-configured authenticated user for testing
export const MOCK_AUTHENTICATED_USER: User = {
  ...createMockUser(),
  id: 'test-user-id-12345',
  email: TEST_CREDENTIALS.email,
  email_confirmed_at: new Date().toISOString(), // Bypass email verification
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  user_metadata: {
    name: 'Test User',
    avatar_url: null
  },
  app_metadata: {},
  aud: 'authenticated',
  confirmation_sent_at: null,
  confirmed_at: new Date().toISOString(),
  recovery_sent_at: null,
  last_sign_in_at: new Date().toISOString(),
  role: 'authenticated',
  phone: null,
  phone_confirmed_at: null
};

// Pre-configured session with email verification bypassed
export const MOCK_AUTHENTICATED_SESSION: Session = {
  ...createMockSession(),
  user: MOCK_AUTHENTICATED_USER,
  access_token: 'mock-access-token-12345',
  refresh_token: 'mock-refresh-token-12345',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: 'bearer'
};

// Helper function to setup authenticated test environment
export const setupAuthenticatedTest = () => {
  return {
    user: MOCK_AUTHENTICATED_USER,
    session: MOCK_AUTHENTICATED_SESSION,
    credentials: TEST_CREDENTIALS
  };
};

// Helper function to setup unauthenticated test environment
export const setupUnauthenticatedTest = () => {
  return {
    user: null,
    session: null,
    credentials: TEST_CREDENTIALS
  };
};

// Helper function to create mock auth responses
export const createMockAuthResponse = (success: boolean = true) => {
  if (success) {
    return {
      data: {
        user: MOCK_AUTHENTICATED_USER,
        session: MOCK_AUTHENTICATED_SESSION
      },
      error: null
    };
  }
  
  return {
    data: {
      user: null,
      session: null
    },
    error: {
      message: 'Invalid login credentials',
      status: 400
    }
  };
};

// Helper function to create mock sign up response (bypassing email verification)
export const createMockSignUpResponse = (success: boolean = true) => {
  if (success) {
    return {
      data: {
        user: MOCK_AUTHENTICATED_USER,
        session: MOCK_AUTHENTICATED_SESSION // Immediate session, no email verification needed
      },
      error: null
    };
  }
  
  return {
    data: {
      user: null,
      session: null
    },
    error: {
      message: 'User already registered',
      status: 422
    }
  };
};

// Helper function to mock session retrieval
export const createMockSessionResponse = (authenticated: boolean = true) => {
  if (authenticated) {
    return {
      data: {
        session: MOCK_AUTHENTICATED_SESSION
      },
      error: null
    };
  }
  
  return {
    data: {
      session: null
    },
    error: null
  };
};

// Helper function to reset auth state for tests
export const resetAuthState = () => {
  return {
    user: null,
    session: null,
    loading: false,
    error: null
  };
};