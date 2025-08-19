// Mock Supabase before imports
jest.mock('../../lib/supabase', () => ({
  supabase: require('../mocks/supabase').mockSupabaseClient
}));

import AuthService from '../../services/AuthService';
import {
  TEST_CREDENTIALS,
  MOCK_AUTHENTICATED_USER,
  MOCK_AUTHENTICATED_SESSION,
  setupAuthenticatedTest,
  setupUnauthenticatedTest,
  createMockAuthResponse,
  createMockSignUpResponse,
  createMockSessionResponse
} from '../utils/authTestConfig';
import { mockSupabaseClient } from '../mocks/supabase';

describe('Authentication Unit Tests', () => {
  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    authService = AuthService.getInstance();
    // Reset to default authenticated state
    const { session, user } = setupAuthenticatedTest();
    (mockSupabaseClient.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session },
      error: null
    });
  });

  describe('Sign In Flow', () => {
    it('should authenticate successfully with test credentials', async () => {
      // Arrange
      const { credentials } = setupAuthenticatedTest();
      const mockResponse = createMockAuthResponse(true);
      (mockSupabaseClient.auth.signInWithPassword as jest.Mock).mockResolvedValue(mockResponse);

      // Act
      const result = await authService.signIn({ email: credentials.email, password: credentials.password });

      // Assert
      expect(mockSupabaseClient.auth.signInWithPassword).toHaveBeenCalledWith({
        email: TEST_CREDENTIALS.email,
        password: TEST_CREDENTIALS.password
      });
      expect(result.user).toEqual(MOCK_AUTHENTICATED_USER);
      expect(result.session).toEqual(MOCK_AUTHENTICATED_SESSION);
    });

    it('should handle invalid credentials gracefully', async () => {
      // Arrange
      const mockResponse = createMockAuthResponse(false);
      (mockSupabaseClient.auth.signInWithPassword as jest.Mock).mockResolvedValue(mockResponse);

      // Act & Assert
      await expect(
        authService.signIn({ email: 'invalid@email.com', password: 'wrongpassword' })
      ).rejects.toThrow('Invalid login credentials');
    });

    it('should handle network errors during sign in', async () => {
      // Arrange
      (mockSupabaseClient.auth.signInWithPassword as jest.Mock).mockRejectedValue(
        new Error('Network error')
      );

      // Act & Assert
      await expect(
        authService.signIn({ email: TEST_CREDENTIALS.email, password: TEST_CREDENTIALS.password })
      ).rejects.toThrow('Network error');
    });
  });

  describe('Sign Up Flow (Email Verification Bypassed)', () => {
    it('should register user with immediate session (no email verification)', async () => {
      // Arrange
      const { credentials } = setupAuthenticatedTest();
      const mockResponse = createMockSignUpResponse(true);
      (mockSupabaseClient.auth.signUp as jest.Mock).mockResolvedValue(mockResponse);

      // Act
      const result = await authService.signUp({ 
        email: credentials.email, 
        password: credentials.password,
        displayName: 'Test User'
      });

      // Assert
      expect(mockSupabaseClient.auth.signUp).toHaveBeenCalledWith({
        email: TEST_CREDENTIALS.email,
        password: TEST_CREDENTIALS.password,
        options: {
          data: {
            user_metadata: {
              display_name: 'Test User'
            }
          }
        }
      });
      expect(result.user).toEqual(MOCK_AUTHENTICATED_USER);
      expect(result.session).toEqual(MOCK_AUTHENTICATED_SESSION);
      expect(result.user?.email_confirmed_at).toBeTruthy(); // Email verification bypassed
    });

    it('should handle duplicate registration attempts', async () => {
      // Arrange
      const mockResponse = createMockSignUpResponse(false);
      (mockSupabaseClient.auth.signUp as jest.Mock).mockResolvedValue(mockResponse);

      // Act & Assert
      await expect(
        authService.signUp({ email: TEST_CREDENTIALS.email, password: TEST_CREDENTIALS.password })
      ).rejects.toThrow('User already registered');
    });
  });

  describe('Session Management', () => {
    it('should retrieve current session for authenticated user', async () => {
      // Arrange
      const { session, user } = setupAuthenticatedTest();
      (mockSupabaseClient.auth.getSession as jest.Mock).mockResolvedValue({
        data: { session },
        error: null
      });

      // Act
      const result = await authService.getCurrentSession();

      // Assert
      expect(result.session).toEqual(session);
      expect(result.user).toEqual(user);
      expect(mockSupabaseClient.auth.getSession).toHaveBeenCalled();
    });

    it('should return null for unauthenticated user', async () => {
      // Arrange - Clear cache and override the mock with unauthenticated state
      (authService as any).clearCache(); // Clear any cached session data
      (mockSupabaseClient.auth.getSession as jest.Mock).mockReset();
      (mockSupabaseClient.auth.getSession as jest.Mock).mockResolvedValue({
        data: { session: null },
        error: null
      });

      // Act
      const result = await authService.getCurrentSession();

      // Assert
      expect(result.session).toBeNull();
      expect(result.user).toBeNull();
    });
  });

  describe('User Profile Management', () => {
    it('should retrieve user profile for authenticated user', async () => {
      // Arrange
      const { user } = setupAuthenticatedTest();
      (mockSupabaseClient.auth.getUser as jest.Mock).mockResolvedValue({
        data: { user },
        error: null
      });

      // Act
      const result = await authService.getUserProfile(MOCK_AUTHENTICATED_USER.id);

      // Assert
      expect(result).toBeDefined();
      expect(result?.id).toBe(MOCK_AUTHENTICATED_USER.id);
      expect(result?.email).toBe(MOCK_AUTHENTICATED_USER.email);
      expect(result?.display_name).toBe('Test User');
      expect(result?.bio).toBe('Test bio');
    });

    it('should handle missing user profile gracefully', async () => {
      // Arrange
      (mockSupabaseClient.auth.getUser as jest.Mock).mockResolvedValue({
        data: { user: null },
        error: { message: 'User not found' }
      });

      // Act
      const result = await authService.getUserProfile('non-existent-id');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('Sign Out Flow', () => {
    it('should sign out successfully', async () => {
      // Arrange
      (mockSupabaseClient.auth.signOut as jest.Mock).mockResolvedValue({
        error: null
      });

      // Act
      await authService.signOut();

      // Assert
      expect(mockSupabaseClient.auth.signOut).toHaveBeenCalled();
    });

    it('should handle sign out errors gracefully', async () => {
      // Arrange
      (mockSupabaseClient.auth.signOut as jest.Mock).mockResolvedValue({
        error: { message: 'Sign out failed' }
      });

      // Act & Assert
      await expect(authService.signOut()).rejects.toThrow('Sign out failed');
    });
  });
});