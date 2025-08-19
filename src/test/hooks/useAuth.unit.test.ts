// Mock dependencies before imports
jest.mock('../../lib/supabase', () => ({
  supabase: require('../mocks/supabase').mockSupabaseClient
}));

import { renderHook, act, waitFor } from '@testing-library/react';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import {
  TEST_CREDENTIALS,
  MOCK_AUTHENTICATED_USER,
  MOCK_AUTHENTICATED_SESSION,
  setupAuthenticatedTest,
  setupUnauthenticatedTest,
  resetAuthState
} from '../utils/authTestConfig';
import { AppError, ErrorType } from '../../utils/errorHandling';

// Get the mocked supabase client
const mockSupabase = supabase as jest.Mocked<typeof supabase>;

describe('useAuth Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset all supabase mock implementations
    (mockSupabase.auth.signUp as jest.Mock).mockReset();
    (mockSupabase.auth.signInWithPassword as jest.Mock).mockReset();
    (mockSupabase.auth.signOut as jest.Mock).mockReset();
    (mockSupabase.auth.getSession as jest.Mock).mockReset();
    (mockSupabase.from as jest.Mock).mockReset();
  });

  describe('Authentication State Management', () => {
    it('should initialize with unauthenticated state', () => {
      // Arrange
      setupUnauthenticatedTest();
      (mockSupabase.auth.getSession as jest.Mock).mockResolvedValue({ data: { session: null }, error: null });
      
      // Act
      const { result } = renderHook(() => useAuth());
      
      // Assert
      expect(result.current.user).toBeNull();
      expect(result.current.session).toBeNull();
      expect(result.current.isInitialized).toBe(false); // Initial loading state
    });

    it('should load authenticated user on mount', async () => {
      // Arrange
      const user = { id: '1', email: 'test@example.com' };
      const session = { user, access_token: 'token' };
      const profile = { id: '1', user_id: '1', name: 'Test User' };
      
      (mockSupabase.auth.getSession as jest.Mock).mockResolvedValue({ data: { session }, error: null });
      (mockSupabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: profile, error: null })
          })
        })
      });
      
      // Act
      const { result } = renderHook(() => useAuth());
      
      // Wait for async operations
      await waitFor(() => {
        expect(result.current.isInitialized).toBe(true);
      });
      
      // Assert
      expect(result.current.user).toEqual(user);
      expect(result.current.session).toEqual(session);
      expect(result.current.profile).toEqual(profile);
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should sign in user successfully', async () => {
      // Arrange
      const user = { id: '1', email: 'test@example.com' };
      const session = { user, access_token: 'token' };
      (mockSupabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({ data: { user, session }, error: null });
      
      // Act
      const { result } = renderHook(() => useAuth());
      const signInResult = await result.current.signIn({ email: 'test@example.com', password: 'password' });
      
      // Assert
      expect(signInResult.success).toBe(true);
      expect(signInResult.error).toBeUndefined();
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password'
      });
    });

    it('should sign up user successfully', async () => {
      // Arrange
      const user = { id: '1', email: 'test@example.com' };
      const session = { user, access_token: 'token' };
      (mockSupabase.auth.signUp as jest.Mock).mockResolvedValue({ data: { user, session }, error: null });
      
      // Act
      const { result } = renderHook(() => useAuth());
      const signUpResult = await result.current.signUp({ email: 'test@example.com', password: 'password' });
      
      // Assert
      expect(signUpResult.success).toBe(true);
      expect(signUpResult.error).toBeUndefined();
      expect(mockSupabase.auth.signUp).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password',
        options: {
          data: {
            display_name: null
          }
        }
      });
    });

    it('should handle sign up bypassing email verification', async () => {
      // Arrange
      const userWithConfirmedEmail = {
        id: '1',
        email: TEST_CREDENTIALS.email,
        email_confirmed_at: new Date().toISOString() // Email verification bypassed
      };
      const session = { user: userWithConfirmedEmail, access_token: 'token' };
      
      (mockSupabase.auth.signUp as jest.Mock).mockResolvedValue({ 
        data: { user: userWithConfirmedEmail, session }, 
        error: null 
      });
      
      // Act
      const { result } = renderHook(() => useAuth());
      
      let signUpResult: any;
      await act(async () => {
        signUpResult = await result.current.signUp({ email: TEST_CREDENTIALS.email, password: TEST_CREDENTIALS.password });
      });
      
      // Assert
      expect(mockSupabase.auth.signUp).toHaveBeenCalledWith({
        email: TEST_CREDENTIALS.email,
        password: TEST_CREDENTIALS.password,
        options: {
          data: {
            display_name: null
          }
        }
      });
      expect(signUpResult.success).toBe(true);
    });
  });

  describe('Protected Route Access', () => {
    it('should allow access to protected routes when authenticated', async () => {
      // Arrange
      const user = { id: '1', email: 'test@example.com' };
      const session = { user, access_token: 'token' };
      const profile = { id: '1', user_id: '1', name: 'Test User' };
      
      (mockSupabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({ data: { user, session }, error: null });
      (mockSupabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: profile, error: null })
          })
        })
      });
      
      // Act
      const { result } = renderHook(() => useAuth());
      await result.current.signIn({ email: 'test@example.com', password: 'password' });
      
      // Wait for authentication to complete
      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });
      
      // Assert
      expect(result.current.user).toEqual(user);
      expect(result.current.session).toEqual(session);
      expect(result.current.profile).toEqual(profile);
    });

    it('should deny access to protected routes when not authenticated', () => {
      // Act
      const { result } = renderHook(() => useAuth());
      
      // Initially not authenticated
      expect(result.current.isAuthenticated).toBe(false);
      
      // Assert authentication state remains false
      expect(result.current.isAuthenticated).toBe(false);
    });

    it('should handle session expiration', async () => {
      // Arrange - Start with authenticated state
      const { user, session } = setupAuthenticatedTest();
      (mockSupabase.auth.getSession as jest.Mock).mockResolvedValue({ data: { session }, error: null });
      (mockSupabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: { id: user.id, email: user.email }, error: null })
          })
        })
      });
      
      // Act - Initialize with valid session
      const { result } = renderHook(() => useAuth());
      
      // Wait for initial authentication
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      
      // Initially authenticated
      expect(result.current.isAuthenticated).toBe(true);
      
      // Simulate session expiration by mocking null session and successful signOut
       (mockSupabase.auth.getSession as jest.Mock).mockResolvedValue({ data: { session: null }, error: null });
       (mockSupabase.auth.signOut as jest.Mock).mockResolvedValue({ error: null });
       
       // Trigger a re-check (this would normally happen via auth state change listener)
        await act(async () => {
          // Simulate what would happen when session expires
          await result.current.signOut();
        });
      
      // Assert
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
    });
  });

  describe('Error Handling', () => {
    it('should handle authentication errors', async () => {
      // Arrange
      const errorMessage = 'Invalid credentials';
      (mockSupabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({ 
        data: { user: null, session: null }, 
        error: { message: errorMessage } 
      });
      
      // Act
      const { result } = renderHook(() => useAuth());
      const signInResult = await result.current.signIn({ email: 'invalid@example.com', password: 'wrongpassword' });
      
      // Assert
      expect(signInResult.success).toBe(false);
      expect(signInResult.error).toBe('Failed to sign in'); // handleError returns this message
    });

    it('should clear errors on successful authentication', async () => {
      // Arrange
      const { user, session } = setupAuthenticatedTest();
      (mockSupabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({ data: { user, session }, error: null });
      (mockSupabase.auth.getSession as jest.Mock).mockResolvedValue({ data: { session: null }, error: null });
      (mockSupabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: { id: user.id, email: user.email }, error: null })
          })
        })
      });
      
      // Act
      const { result } = renderHook(() => useAuth());
      let signInResult;
      await act(async () => {
        signInResult = await result.current.signIn({ email: TEST_CREDENTIALS.email, password: TEST_CREDENTIALS.password });
      });
      
      // Assert
      expect(signInResult.success).toBe(true);
      expect(signInResult.error).toBeUndefined();
    });

    it('should handle profile loading errors', async () => {
      // Arrange
      const user = { id: '1', email: 'test@example.com' };
      const session = { user, access_token: 'token' };
      
      (mockSupabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({ data: { user, session }, error: null });
      (mockSupabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Profile not found' } })
          })
        })
      });
      
      // Act
      const { result } = renderHook(() => useAuth());
      await result.current.signIn({ email: 'test@example.com', password: 'password' });
      
      // Wait for profile loading attempt
      await waitFor(() => {
        expect(result.current.user).toEqual(user);
      });
      
      // Assert
      expect(result.current.profile).toBeNull();
    });
  });
});