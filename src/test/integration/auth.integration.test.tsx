import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../contexts/AuthContext';
import Auth from '../../components/layout/Auth';
import Home from '../../pages/Home';
import { createMockUser } from '../utils/testFactories';
// Mock Supabase with inline mock
const mockSupabaseClient = {
  auth: {
    getUser: jest.fn(),
    getSession: jest.fn(),
    signInWithPassword: jest.fn(),
    signInWithOAuth: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
    onAuthStateChange: jest.fn().mockImplementation((callback: any) => {
      (mockSupabaseClient.auth.onAuthStateChange as any).callback = callback;
      return {
        data: { subscription: { unsubscribe: jest.fn() } },
        subscription: { unsubscribe: jest.fn() }
      };
    })
  },
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    single: jest.fn()
  })),
  storage: {
    from: jest.fn(() => ({
      upload: jest.fn(),
      remove: jest.fn(),
      getPublicUrl: jest.fn(() => ({
        data: { publicUrl: 'https://example.com/mock-url' }
      }))
    }))
  }
};

jest.mock('../../lib/supabase', () => ({
  supabase: mockSupabaseClient
}));

// Mock react-router-dom navigation
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate
}));

// Test wrapper component
const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <BrowserRouter>
    <AuthProvider>
      {children}
    </AuthProvider>
  </BrowserRouter>
);

describe('Authentication Integration Tests', () => {
  const mockUser = createMockUser();
  const mockSession = {
    user: mockUser,
    access_token: 'mock-access-token',
    refresh_token: 'mock-refresh-token',
    expires_at: Date.now() + 3600000
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default to no authenticated user
    mockSupabaseClient.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null
    });
    
    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: null
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Login Flow Integration', () => {
    it('should complete successful email/password login flow', async () => {
      const user = userEvent.setup();
      
      // Mock successful login
      mockSupabaseClient.auth.signInWithPassword.mockResolvedValue({
        data: {
          user: mockUser,
          session: mockSession
        },
        error: null
      });

      render(
        <TestWrapper>
          <Auth />
        </TestWrapper>
      );

      // Fill login form
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const loginButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(loginButton);

      // Verify authentication call
      await waitFor(() => {
        expect(mockSupabaseClient.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'password123'
        });
      });

      // Verify navigation to home
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/');
      });
    });

    it('should handle login validation errors', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <Auth />
        </TestWrapper>
      );

      // Try to submit with empty fields
      const loginButton = screen.getByRole('button', { name: /sign in/i });
      await user.click(loginButton);

      // Verify validation errors
      await waitFor(() => {
        expect(screen.getByText(/email is required/i)).toBeInTheDocument();
        expect(screen.getByText(/password is required/i)).toBeInTheDocument();
      });

      // Verify no authentication call was made
      expect(mockSupabaseClient.auth.signInWithPassword).not.toHaveBeenCalled();
    });

    it('should handle authentication errors from Supabase', async () => {
      const user = userEvent.setup();
      
      // Mock authentication error
      mockSupabaseClient.auth.signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Invalid login credentials' }
      });

      render(
        <TestWrapper>
          <Auth />
        </TestWrapper>
      );

      // Fill and submit form
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const loginButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'wrong@example.com');
      await user.type(passwordInput, 'wrongpassword');
      await user.click(loginButton);

      // Verify error display
      await waitFor(() => {
        expect(screen.getByText(/invalid login credentials/i)).toBeInTheDocument();
      });

      // Verify no navigation occurred
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('should complete successful Google OAuth login flow', async () => {
      const user = userEvent.setup();
      
      // Mock successful OAuth login
      mockSupabaseClient.auth.signInWithOAuth.mockResolvedValue({
        data: { url: 'https://oauth.google.com/auth' },
        error: null
      });

      render(
        <TestWrapper>
          <Auth />
        </TestWrapper>
      );

      // Click Google login button
      const googleButton = screen.getByRole('button', { name: /continue with google/i });
      await user.click(googleButton);

      // Verify OAuth call
      await waitFor(() => {
        expect(mockSupabaseClient.auth.signInWithOAuth).toHaveBeenCalledWith({
          provider: 'google',
          options: {
            redirectTo: expect.stringContaining(window.location.origin)
          }
        });
      });
    });
  });

  describe('Registration Flow Integration', () => {
    it('should complete successful user registration flow', async () => {
      const user = userEvent.setup();
      
      // Mock successful registration
      mockSupabaseClient.auth.signUp.mockResolvedValue({
        data: {
          user: mockUser,
          session: mockSession
        },
        error: null
      });

      render(
        <TestWrapper>
          <Auth />
        </TestWrapper>
      );

      // Switch to registration mode
      const signUpLink = screen.getByText(/don't have an account/i);
      await user.click(signUpLink);

      // Fill registration form
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const signUpButton = screen.getByRole('button', { name: /sign up/i });

      await user.type(emailInput, 'newuser@example.com');
      await user.type(passwordInput, 'newpassword123');
      await user.type(confirmPasswordInput, 'newpassword123');
      await user.click(signUpButton);

      // Verify registration call
      await waitFor(() => {
        expect(mockSupabaseClient.auth.signUp).toHaveBeenCalledWith({
          email: 'newuser@example.com',
          password: 'newpassword123'
        });
      });

      // Verify navigation or confirmation message
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/');
      });
    });

    it('should handle password confirmation mismatch', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <Auth />
        </TestWrapper>
      );

      // Switch to registration mode
      const signUpLink = screen.getByText(/don't have an account/i);
      await user.click(signUpLink);

      // Fill form with mismatched passwords
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const signUpButton = screen.getByRole('button', { name: /sign up/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'differentpassword');
      await user.click(signUpButton);

      // Verify validation error
      await waitFor(() => {
        expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
      });

      // Verify no registration call was made
      expect(mockSupabaseClient.auth.signUp).not.toHaveBeenCalled();
    });
  });

  describe('Session Management Integration', () => {
    it('should maintain authentication state across page refreshes', async () => {
      // Mock existing session
      mockSupabaseClient.auth.getSession.mockResolvedValue({
        data: { session: mockSession },
        error: null
      });

      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null
      });

      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Verify user is authenticated
      await waitFor(() => {
        expect(screen.getByText(`Welcome back, ${mockUser.email}`)).toBeInTheDocument();
      });

      // Verify session check was called
      expect(mockSupabaseClient.auth.getSession).toHaveBeenCalled();
    });

    it('should handle session expiration and redirect to login', async () => {
      // Mock expired session
      mockSupabaseClient.auth.getSession.mockResolvedValue({
        data: { session: null },
        error: { message: 'Session expired' }
      });

      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Verify redirect to login
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });

    it('should complete logout flow and clear session', async () => {
      const user = userEvent.setup();
      
      // Mock authenticated state
      mockSupabaseClient.auth.getSession.mockResolvedValue({
        data: { session: mockSession },
        error: null
      });

      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null
      });

      // Mock successful logout
      mockSupabaseClient.auth.signOut.mockResolvedValue({
        error: null
      });

      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Wait for authenticated state
      await waitFor(() => {
        expect(screen.getByText(`Welcome back, ${mockUser.email}`)).toBeInTheDocument();
      });

      // Click logout button
      const logoutButton = screen.getByRole('button', { name: /logout/i });
      await user.click(logoutButton);

      // Verify logout call
      await waitFor(() => {
        expect(mockSupabaseClient.auth.signOut).toHaveBeenCalled();
      });

      // Verify navigation to login
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });
  });

  describe('Authentication State Changes Integration', () => {
    it('should handle real-time authentication state changes', async () => {
      let authStateCallback: ((event: string, session: any) => void) | null = null;
      
      // Mock auth state change listener
      mockSupabaseClient.auth.onAuthStateChange.mockImplementation((callback) => {
        authStateCallback = callback;
        return {
          data: { subscription: { unsubscribe: jest.fn() } },
          subscription: { unsubscribe: jest.fn() }
        };
      });

      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Verify listener was set up
      expect(mockSupabaseClient.auth.onAuthStateChange).toHaveBeenCalled();

      // Simulate sign in event
      if (authStateCallback) {
        authStateCallback('SIGNED_IN', mockSession);
      }

      // Verify UI updates for authenticated state
      await waitFor(() => {
        expect(screen.getByText(`Welcome back, ${mockUser.email}`)).toBeInTheDocument();
      });

      // Simulate sign out event
      if (authStateCallback) {
        authStateCallback('SIGNED_OUT', null);
      }

      // Verify navigation to login
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });

    it('should handle token refresh automatically', async () => {
      let authStateCallback: ((event: string, session: any) => void) | null = null;
      
      mockSupabaseClient.auth.onAuthStateChange.mockImplementation((callback) => {
        authStateCallback = callback;
        return {
          data: { subscription: { unsubscribe: jest.fn() } },
          subscription: { unsubscribe: jest.fn() }
        };
      });

      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Simulate token refresh event
      const refreshedSession = {
        ...mockSession,
        access_token: 'new-access-token',
        refresh_token: 'new-refresh-token'
      };

      if (authStateCallback) {
        authStateCallback('TOKEN_REFRESHED', refreshedSession);
      }

      // Verify session is updated (no navigation should occur)
      await waitFor(() => {
        expect(mockNavigate).not.toHaveBeenCalledWith('/login');
      });
    });
  });

  describe('Protected Route Integration', () => {
    it('should redirect unauthenticated users to login', async () => {
      // Mock no session
      mockSupabaseClient.auth.getSession.mockResolvedValue({
        data: { session: null },
        error: null
      });

      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Verify redirect to login
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });

    it('should allow authenticated users to access protected routes', async () => {
      // Mock authenticated session
      mockSupabaseClient.auth.getSession.mockResolvedValue({
        data: { session: mockSession },
        error: null
      });

      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null
      });

      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Verify access to protected content
      await waitFor(() => {
        expect(screen.getByText(`Welcome back, ${mockUser.email}`)).toBeInTheDocument();
      });

      // Verify no redirect occurred
      expect(mockNavigate).not.toHaveBeenCalledWith('/login');
    });
  });
});