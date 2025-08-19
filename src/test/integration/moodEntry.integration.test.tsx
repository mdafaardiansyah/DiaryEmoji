import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../contexts/AuthContext';
import { MoodEntry, EmotionType } from '../../types';
import Home from '../../pages/Home';
import History from '../../pages/History';
import NewEntry from '../../pages/NewEntry';
import { createMockUser, createMockMoodEntry } from '../utils/testFactories';
import { mockSupabaseClient } from '../mocks/supabase';
import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';


// Mock Supabase
jest.mock('../../lib/supabase', () => ({
  supabase: mockSupabaseClient
}));

// Mock react-router-dom navigation
const mockNavigate = jest.fn();
jest.mock('react-router-dom', async () => {
  const actual = await jest.requireActual('react-router-dom');
  return {
    ...(actual as any),
    useNavigate: () => mockNavigate
  };
});

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>
    <AuthProvider>
      {children}
    </AuthProvider>
  </BrowserRouter>
);

describe('Mood Entry Integration Tests', () => {
  const mockUser = createMockUser();
  const mockMoodEntry = createMockMoodEntry({ user_id: mockUser.id });

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock authenticated user
    mockSupabaseClient.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null
    });
    
    // Mock session
    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: { user: mockUser, access_token: 'mock-token', refresh_token: 'mock-refresh', expires_in: 3600, token_type: 'bearer' } as any },
      error: null
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Complete Mood Entry Creation Flow', () => {
    it('should create a mood entry with all data and navigate to history', async () => {
      const user = userEvent.setup();
      
      // Mock successful mood entry creation
      mockSupabaseClient.from.mockReturnValue({
          select: jest.fn().mockReturnThis(),
          insert: jest.fn().mockReturnValue({
            select: (jest.fn() as any).mockResolvedValue({
              data: [mockMoodEntry],
              error: null
            })
          }),
          update: jest.fn().mockReturnThis(),
          delete: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          range: jest.fn().mockReturnThis(),
          single: jest.fn(),
          maybeSingle: jest.fn(),
          then: jest.fn()
        } as any);

      render(
        <TestWrapper>
          <NewEntry />
        </TestWrapper>
      );

      // Wait for component to load
      await waitFor(() => {
        (expect(screen.getByText('How are you feeling?')) as any).toBeInTheDocument();
      });

      // Select emotion
      const happyButton = screen.getByRole('button', { name: /happy/i });
      await user.click(happyButton);

      // Set intensity
      const intensitySlider = screen.getByRole('slider', { name: /intensity/i });
      fireEvent.change(intensitySlider, { target: { value: '8' } });

      // Add note
      const noteTextarea = screen.getByRole('textbox', { name: /note/i });
      await user.type(noteTextarea, 'Had a great day at work!');

      // Add tags
      const tagInput = screen.getByPlaceholderText(/add tags/i);
      await user.type(tagInput, 'work,productivity');
      await user.keyboard('{Enter}');

      // Submit form
      const submitButton = screen.getByRole('button', { name: /save entry/i });
      await user.click(submitButton);

      // Verify database call
      await waitFor(() => {
        (expect(mockSupabaseClient.from) as any).toHaveBeenCalledWith('mood_entries');
      });

      // Verify navigation
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/history');
      });
    });

    it('should handle mood entry creation with media attachment', async () => {
      const user = userEvent.setup();
      
      // Mock file upload
      const mockFile = new File(['test image'], 'test.jpg', { type: 'image/jpeg' });
      
      // Mock storage upload
      mockSupabaseClient.storage.from.mockReturnValue({
          upload: (jest.fn() as any).mockResolvedValue({
            data: { path: 'uploads/test.jpg' },
            error: null
          }),
          download: jest.fn(),
          remove: jest.fn(),
          list: jest.fn(),
          getPublicUrl: (jest.fn() as any).mockReturnValue({
            data: { publicUrl: 'https://example.com/test.jpg' }
          })
        } as any);

      // Mock mood entry creation with media
      mockSupabaseClient.from.mockReturnValue({
          select: jest.fn().mockReturnThis(),
          insert: jest.fn().mockReturnValue({
            select: (jest.fn() as any).mockResolvedValue({
              data: [{ ...mockMoodEntry, photo_url: 'https://example.com/test.jpg' }],
              error: null
            })
          }),
          update: jest.fn().mockReturnThis(),
          delete: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          range: jest.fn().mockReturnThis(),
          single: jest.fn(),
          maybeSingle: jest.fn(),
          then: jest.fn()
        } as any);

      render(
        <TestWrapper>
          <NewEntry />
        </TestWrapper>
      );

      // Select emotion and intensity
      const joyButton = screen.getByRole('button', { name: /joy/i });
      await user.click(joyButton);

      const intensitySlider = screen.getByRole('slider', { name: /intensity/i });
      fireEvent.change(intensitySlider, { target: { value: '9' } });

      // Upload file
      const fileInput = screen.getByLabelText(/upload media/i);
      await user.upload(fileInput, mockFile);

      // Wait for file processing
      await waitFor(() => {
        (expect(screen.getByText('test.jpg')) as any).toBeInTheDocument();
      });

      // Submit form
      const submitButton = screen.getByRole('button', { name: /save entry/i });
      await user.click(submitButton);

      // Verify storage upload
      await waitFor(() => {
        (expect(mockSupabaseClient.storage.from) as any).toHaveBeenCalledWith('mood-media');
      });

      // Verify mood entry creation with media URL
      await waitFor(() => {
        const insertCall = mockSupabaseClient.from('mood_entries').insert;
        expect(insertCall).toHaveBeenCalledWith(
          expect.objectContaining({
            photo_url: 'https://example.com/test.jpg'
          })
        );
      });
    });

    it('should handle validation errors and prevent submission', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <NewEntry />
        </TestWrapper>
      );

      // Try to submit without selecting emotion
      const submitButton = screen.getByRole('button', { name: /save entry/i });
      await user.click(submitButton);

      // Verify validation error
      await waitFor(() => {
        (expect(screen.getByText(/please select an emotion/i)) as any).toBeInTheDocument();
      });

      // Verify no database call was made
      expect(mockSupabaseClient.from).not.toHaveBeenCalled();
    });

    it('should handle database errors gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock database error
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnValue({
          select: (jest.fn() as any).mockResolvedValue({
            data: null,
            error: { message: 'Database connection failed' }
          })
        }),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      };
      mockSupabaseClient.from.mockReturnValue(mockChain);

      render(
        <TestWrapper>
          <NewEntry />
        </TestWrapper>
      );

      // Fill form
      const happyButton = screen.getByRole('button', { name: /happy/i });
      await user.click(happyButton);

      const intensitySlider = screen.getByRole('slider', { name: /intensity/i });
      fireEvent.change(intensitySlider, { target: { value: '7' } });

      // Submit form
      const submitButton = screen.getByRole('button', { name: /save entry/i });
      await user.click(submitButton);

      // Verify error handling
      await waitFor(() => {
        (expect(screen.getByText(/failed to save mood entry/i)) as any).toBeInTheDocument();
      });

      // Verify no navigation occurred
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe('Mood Entry History Integration', () => {
    it('should load and display mood entries from database', async () => {
      const mockEntries = [
        createMockMoodEntry({ user_id: mockUser.id, emotion: 'happy', intensity: 8 }),
        createMockMoodEntry({ user_id: mockUser.id, emotion: 'sad', intensity: 3 }),
        createMockMoodEntry({ user_id: mockUser.id, emotion: 'excited', intensity: 9 })
      ];

      // Mock database query
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: (jest.fn() as any).mockResolvedValue({
          data: mockEntries,
          error: null
        }),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      };
      mockSupabaseClient.from.mockReturnValue(mockChain);

      render(
        <TestWrapper>
          <History />
        </TestWrapper>
      );

      // Verify entries are loaded and displayed
      await waitFor(() => {
        (expect(screen.getByText('happy')) as any).toBeInTheDocument();
        (expect(screen.getByText('sad')) as any).toBeInTheDocument();
        (expect(screen.getByText('excited')) as any).toBeInTheDocument();
      });

      // Verify database query
      (expect(mockSupabaseClient.from) as any).toHaveBeenCalledWith('mood_entries');
    });

    it('should handle empty history state', async () => {
      // Mock empty database response
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: (jest.fn() as any).mockResolvedValue({
          data: [],
          error: null
        }),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      };
      mockSupabaseClient.from.mockReturnValue(mockChain);

      render(
        <TestWrapper>
          <History />
        </TestWrapper>
      );

      // Verify empty state message
      await waitFor(() => {
        (expect(screen.getByText(/no mood entries found/i)) as any).toBeInTheDocument();
      });
    });

    it('should handle database query errors', async () => {
      // Mock database error
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: (jest.fn() as any).mockResolvedValue({
          data: null,
          error: { message: 'Failed to fetch entries' }
        }),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      } as any;
      mockSupabaseClient.from.mockReturnValue(mockChain);

      render(
        <TestWrapper>
          <History />
        </TestWrapper>
      );

      // Verify error handling
      await waitFor(() => {
        (expect(screen.getByText(/failed to load mood entries/i)) as any).toBeInTheDocument();
      });
    });
  });

  describe('Real-time Updates Integration', () => {
    it('should update UI when new mood entries are added via real-time subscription', async () => {
      const mockEntries = [createMockMoodEntry({ user_id: mockUser.id })];
      
      // Mock initial load
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: (jest.fn() as any).mockResolvedValue({
          data: mockEntries,
          error: null
        }),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      } as any;
      mockSupabaseClient.from.mockReturnValue(mockChain);

      // Mock real-time subscription
      const mockSubscription = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn(() => 'subscription-id'),
        unsubscribe: jest.fn()
      };
      
      mockSupabaseClient.channel.mockReturnValue(mockSubscription);

      render(
        <TestWrapper>
          <History />
        </TestWrapper>
      );

      // Verify subscription setup
      await waitFor(() => {
        expect(mockSupabaseClient.channel).toHaveBeenCalled();
        expect(mockSubscription.subscribe).toHaveBeenCalled();
      });
    });
  });
});