// Mock dependencies before imports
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
  createMockAuthResponse
} from '../utils/authTestConfig';
import { AppError, ErrorType } from '../../utils/errorHandling';

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    authService = AuthService.getInstance();
  });

  describe('Authentication Flow', () => {
    it('should sign in successfully with test credentials', async () => {
      // Arrange
      const { credentials } = setupAuthenticatedTest();
      
      // Act
      const result = await authService.signIn({ email: credentials.email, password: credentials.password });
      
      // Assert
      expect(result.user).toEqual(MOCK_AUTHENTICATED_USER);
      expect(result.session).toEqual(MOCK_AUTHENTICATED_SESSION);
      expect(result.user?.email_confirmed_at).toBeTruthy(); // Email verification bypassed
    });

    it('should sign up successfully bypassing email verification', async () => {
      // Arrange
      const { credentials } = setupAuthenticatedTest();
      
      // Act
      const result = await authService.signUp({ email: credentials.email, password: credentials.password });
      
      // Assert
      expect(result.user).toEqual(MOCK_AUTHENTICATED_USER);
      expect(result.session).toEqual(MOCK_AUTHENTICATED_SESSION);
      expect(result.user?.email_confirmed_at).toBeTruthy(); // Verification bypassed
      expect(result.session).not.toBeNull(); // Immediate session
    });

    it('should handle authentication errors gracefully', async () => {
      // Arrange
      const mockError = new AppError('Invalid credentials', ErrorType.AUTHENTICATION);
      jest.spyOn(authService as any, 'executeQuery').mockRejectedValue(mockError);
      
      // Act & Assert
      await expect(authService.signIn({ email: 'invalid@email.com', password: 'wrongpassword' }))
        .rejects.toThrow('Invalid credentials');
    });

    it('should sign out and clear session', async () => {
      // Arrange
      setupAuthenticatedTest();
      
      // Act
      await authService.signOut();
      
      // Assert
      const session = await authService.getCurrentSession();
      expect(session).toBeNull();
    });
  });

  describe('Session Management', () => {
    it('should retrieve current session for authenticated user', async () => {
      // Arrange
      const { session } = setupAuthenticatedTest();
      
      // Act
      const currentSession = await authService.getCurrentSession();
      
      // Assert
      expect(currentSession).toEqual(session);
      expect(currentSession?.user.email).toBe(TEST_CREDENTIALS.email);
    });

    it('should return null session for unauthenticated user', async () => {
      // Arrange
      setupUnauthenticatedTest();
      jest.spyOn(authService as any, 'executeQuery').mockResolvedValue({
        data: { session: null },
        error: null
      });
      
      // Act
      const session = await authService.getCurrentSession();
      
      // Assert
      expect(session).toBeNull();
    });

    it('should get user profile for authenticated user', async () => {
      // Arrange
      const { user } = setupAuthenticatedTest();
      
      // Act
      const profile = await authService.getUserProfile(TEST_CREDENTIALS.email);
      
      // Assert
      expect(profile).toEqual(user);
      expect(profile?.email).toBe(TEST_CREDENTIALS.email);
      expect(profile?.id).toBeTruthy();
    });

    it('should handle session retrieval errors', async () => {
      // Arrange
      const mockError = new AppError('Session expired', ErrorType.AUTHENTICATION);
      jest.spyOn(authService as any, 'executeQuery').mockRejectedValue(mockError);
      
      // Act & Assert
      await expect(authService.getCurrentSession())
        .rejects.toThrow('Session expired');
    });
  });

  describe('Business Logic Validation', () => {
    it('should validate email format before authentication', async () => {
      // Arrange
      const invalidEmail = 'invalid-email';
      
      // Act & Assert
      await expect(authService.signIn({ email: invalidEmail, password: TEST_CREDENTIALS.password }))
        .rejects.toThrow(AppError);
    });

    it('should validate password requirements', async () => {
      // Arrange
      const weakPassword = '123';
      
      // Act & Assert
      await expect(authService.signUp({ email: TEST_CREDENTIALS.email, password: weakPassword }))
        .rejects.toThrow(AppError);
    });

    it('should handle concurrent authentication requests', async () => {
      // Arrange
      const { credentials } = setupAuthenticatedTest();
      
      // Act
      const promises = [
        authService.signIn({ email: credentials.email, password: credentials.password }),
        authService.signIn({ email: credentials.email, password: credentials.password }),
        authService.signIn({ email: credentials.email, password: credentials.password })
      ];
      
      const results = await Promise.all(promises);
      
      // Assert
      results.forEach(result => {
        expect(result.user?.email).toBe(credentials.email);
        expect(result.session).toBeTruthy();
      });
    });
  });
});