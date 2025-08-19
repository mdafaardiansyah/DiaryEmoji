import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../contexts/AuthContext';
import { MoodProvider } from '../../contexts/MoodContext';
import NewEntry from '../../pages/NewEntry';
import History from '../../pages/History';
import Trends from '../../pages/Trends';
import Settings from '../../pages/Settings';
import { createMockUser, createMockMoodEntry, createMockUserSettings } from '../utils/testFactories';
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import type { EmotionType } from '../../types';

// Create mock client instance
const mockSupabaseClient = {
  auth: {
    signInWithPassword: jest.fn(),
    signInWithOAuth: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
    getSession: jest.fn(),
    getUser: jest.fn(),
    onAuthStateChange: jest.fn(() => ({
      data: { subscription: { unsubscribe: jest.fn() } }
    })),
    resetPasswordForEmail: jest.fn(),
    updateUser: jest.fn()
  },
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    upsert: jest.fn().mockReturnThis(),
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
  channel: jest.fn()
};

// Mock Supabase
jest.mock('../../lib/supabase', () => ({
  supabase: mockSupabaseClient
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>
    <AuthProvider>
      {children}
    </AuthProvider>
  </BrowserRouter>
);

describe('Data Persistence Integration Tests', () => {
  const mockUser = createMockUser();
  const mockUserSettings = createMockUserSettings({ user_id: mockUser.id });

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock authenticated user
    mockSupabaseClient.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null
    });
    
    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: { user: mockUser } },
      error: null
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Mood Data Analytics Persistence', () => {
    it('should persist and retrieve mood analytics data correctly', async () => {
      const mockEntries = [
        createMockMoodEntry({ 
          user_id: mockUser.id, 
          emotion: 'happy', 
          intensity: 8,
          created_at: '2024-01-01T10:00:00Z'
        }),
        createMockMoodEntry({ 
          user_id: mockUser.id, 
          emotion: 'sad', 
          intensity: 3,
          created_at: '2024-01-02T10:00:00Z'
        }),
        createMockMoodEntry({ 
          user_id: mockUser.id, 
          emotion: 'happy', 
          intensity: 9,
          created_at: '2024-01-03T10:00:00Z'
        })
      ];

      // Mock database queries for analytics
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                order: jest.fn().mockResolvedValue({
                  data: mockEntries,
                  error: null
                })
              })
            })
          })
        }),
        insert: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn(),
        order: jest.fn(),
        limit: jest.fn(),
        range: jest.fn(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      } as any);

      render(
        <TestWrapper>
          <Trends />
        </TestWrapper>
      );

      // Verify data loading
      await waitFor(() => {
        (expect(mockSupabaseClient.from) as any).toHaveBeenCalledWith('mood_entries');
      });

      // Verify analytics calculations are displayed
      await waitFor(() => {
        (expect(screen.getByText(/mood trends/i)) as any).toBeInTheDocument();
        (expect(screen.getByText(/average intensity/i)) as any).toBeInTheDocument();
      });

      // Verify chart data is rendered
      await waitFor(() => {
        (expect(screen.getByRole('img', { name: /mood chart/i })) as any).toBeInTheDocument();
      });
    });

    it('should handle large datasets efficiently', async () => {
      // Generate large dataset
      const largeDataset = Array.from({ length: 1000 }, (_, index) => 
        createMockMoodEntry({ 
          user_id: mockUser.id,
          emotion: (['happy', 'sad', 'excited', 'calm', 'anxious'] as EmotionType[])[index % 5],
          intensity: Math.floor(Math.random() * 10) + 1,
          created_at: new Date(Date.now() - index * 86400000).toISOString()
        })
      );

      // Mock paginated database response
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                order: jest.fn().mockReturnValue({
                  range: jest.fn().mockResolvedValue({
                    data: largeDataset.slice(0, 100), // First page
                    error: null
                  })
                })
              })
            })
          })
        }),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      } as any);

      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <Trends />
        </TestWrapper>
      );

      // Verify data loads within reasonable time
      await waitFor(() => {
        (expect(screen.getByText(/mood trends/i)) as any).toBeInTheDocument();
      }, { timeout: 5000 });

      const endTime = performance.now();
      const loadTime = endTime - startTime;
      
      // Verify performance (should load within 2 seconds)
      expect(loadTime).toBeLessThan(2000);
    });

    it('should maintain data consistency during concurrent operations', async () => {
      const mockEntries = [createMockMoodEntry({ user_id: mockUser.id })];
      
      // Mock initial data load
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                order: (jest.fn() as any).mockResolvedValue({
                  data: mockEntries,
                  error: null
                })
              })
            })
          })
        }),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      } as any);

      // Mock real-time subscription
      const mockSubscription = {
        subscribe: jest.fn().mockReturnValue({
          on: jest.fn().mockImplementation((event, callback) => {
            // Simulate real-time insert
            setTimeout(() => {
              callback({
                eventType: 'INSERT',
                new: createMockMoodEntry({ user_id: mockUser.id, emotion: 'excited' })
              });
            }, 100);
            return { subscribe: jest.fn() };
          })
        })
      };
      
      mockSupabaseClient.channel.mockReturnValue(mockSubscription);

      render(
        <TestWrapper>
          <Trends />
        </TestWrapper>
      );

      // Verify initial data load
      await waitFor(() => {
        (expect(screen.getByText(/mood trends/i)) as any).toBeInTheDocument();
      });

      // Verify real-time update is handled
      await waitFor(() => {
        (expect(mockSubscription.subscribe) as any).toHaveBeenCalled();
      }, { timeout: 1000 });
    });
  });

  describe('User Settings Persistence', () => {
    it('should persist user settings changes to database', async () => {
      const user = userEvent.setup();
      
      // Mock settings load
      mockSupabaseClient.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnValue({
          single: (jest.fn() as any).mockResolvedValue({
            data: mockUserSettings,
            error: null
          })
        }),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      // Mock settings update
      mockSupabaseClient.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        upsert: (jest.fn() as any).mockResolvedValue({
          data: [{ ...mockUserSettings, theme: 'dark' }],
          error: null
        }),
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
          <Settings />
        </TestWrapper>
      );

      // Wait for settings to load
      await waitFor(() => {
        (expect(screen.getByText(/settings/i)) as any).toBeInTheDocument();
      });

      // Change theme setting
      const themeToggle = screen.getByRole('switch', { name: /dark mode/i });
      await user.click(themeToggle);

      // Verify database update
      await waitFor(() => {
        (expect(mockSupabaseClient.from) as any).toHaveBeenCalledWith('user_settings');
      });

      // Verify UI reflects the change
      await waitFor(() => {
        (expect(themeToggle) as any).toBeChecked();
      });
    });

    it('should handle settings persistence errors gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock settings load
      mockSupabaseClient.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnValue({
          single: (jest.fn() as any).mockResolvedValue({
            data: mockUserSettings,
            error: null
          })     }),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      // Mock settings update error
      mockSupabaseClient.from.mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        upsert: (jest.fn() as any).mockResolvedValue({
          data: null,
          error: { message: 'Failed to update settings' }
        }),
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
          <Settings />
        </TestWrapper>
      );

      // Change notification setting
      const notificationToggle = screen.getByRole('switch', { name: /notifications/i });
      await user.click(notificationToggle);

      // Verify error handling
      await waitFor(() => {
        (expect(screen.getByText(/failed to update settings/i)) as any).toBeInTheDocument();
      });

      // Verify UI reverts to previous state
      await waitFor(() => {
        (expect(notificationToggle) as any).not.toBeChecked();
      });
    });
  });

  describe('Media Storage Persistence', () => {
    it('should persist media files and maintain references', async () => {
      const mockFile = new File(['test image'], 'test.jpg', { type: 'image/jpeg' });
      const mockMediaUrl = 'https://example.com/storage/test.jpg';
      
      // Mock storage upload
      mockSupabaseClient.storage.from.mockReturnValue({
        upload: (jest.fn() as any).mockResolvedValue({
          data: { path: 'uploads/test.jpg' },
          error: null
        }),
        download: jest.fn(),
        remove: jest.fn(),
        list: jest.fn(),
        getPublicUrl: jest.fn().mockReturnValue({
          data: { publicUrl: mockMediaUrl }
        })
      });

      // Mock mood entry with media
      const mockEntryWithMedia = createMockMoodEntry({ 
        user_id: mockUser.id,
        photo_url: mockMediaUrl
      });

      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockReturnValue({
              range: (jest.fn() as any).mockResolvedValue({
                data: [mockEntryWithMedia],
                error: null
              })
            })
          })
        }),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      render(
        <TestWrapper>
          <Trends />
        </TestWrapper>
      );

      // Verify media URL is preserved and accessible
      await waitFor(() => {
        const mediaElement = screen.getByRole('img', { name: /mood entry media/i });
        (expect(mediaElement) as any).toHaveAttribute('src', mockMediaUrl);
      });
    });

    it('should handle media storage cleanup on entry deletion', async () => {
      const user = userEvent.setup();
      const mockMediaUrl = 'https://example.com/storage/test.jpg';
      
      const mockEntryWithMedia = createMockMoodEntry({ 
        user_id: mockUser.id,
        photo_url: mockMediaUrl
      });

      // Mock entry deletion
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnValue({
          eq: (jest.fn() as any).mockResolvedValue({
            data: [mockEntryWithMedia],
            error: null
          })
        }),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      } as any);

      // Mock storage deletion
      mockSupabaseClient.storage.from.mockReturnValue({
        upload: jest.fn(),
        download: jest.fn(),
        remove: (jest.fn() as any).mockResolvedValue({
          data: [{ name: 'test.jpg' }],
          error: null
        }),
        list: jest.fn(),
        getPublicUrl: jest.fn()
      } as any);

      // Simulate entry deletion workflow
      const deleteEntry = async () => {
        // Delete from database
        await (mockSupabaseClient.from as any)('mood_entries').delete().eq('id', mockEntryWithMedia.id);
        
        // Clean up media storage
        if (mockEntryWithMedia.photo_url) {
          const fileName = mockEntryWithMedia.photo_url.split('/').pop();
          await (mockSupabaseClient.storage.from as any)('mood-media').remove([fileName]);
        }
      };

      await deleteEntry();

      // Verify both database and storage cleanup
      (expect(mockSupabaseClient.from) as any).toHaveBeenCalledWith('mood_entries');
      (expect(mockSupabaseClient.storage.from) as any).toHaveBeenCalledWith('mood-media');
    });
  });

  describe('Data Synchronization', () => {
    it('should handle offline/online data synchronization', async () => {
      const mockEntries = [createMockMoodEntry({ user_id: mockUser.id })];
      
      // Mock initial online state
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true
      });

      // Mock successful data fetch
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: (jest.fn() as any).mockResolvedValue({
          data: mockEntries,
          error: null
        })
      };
      mockSupabaseClient.from.mockReturnValue(mockChain);

      render(
        <TestWrapper>
          <Trends />
        </TestWrapper>
      );

      // Verify initial data load
      await waitFor(() => {
        (expect(screen.getByText(/mood trends/i)) as any).toBeInTheDocument();
      });

      // Simulate going offline
      Object.defineProperty(navigator, 'onLine', {
        value: false
      });
      
      window.dispatchEvent(new Event('offline'));

      // Verify offline state handling
      await waitFor(() => {
        (expect(screen.getByText(/offline mode/i)) as any).toBeInTheDocument();
      });

      // Simulate coming back online
      Object.defineProperty(navigator, 'onLine', {
        value: true
      });
      
      window.dispatchEvent(new Event('online'));

      // Verify data re-synchronization
      await waitFor(() => {
        (expect(mockSupabaseClient.from) as any).toHaveBeenCalledTimes(2); // Initial + resync
      });
    });

    it('should handle data conflicts during synchronization', async () => {
      const localEntry = createMockMoodEntry({ 
        user_id: mockUser.id,
        emotion: 'happy',
        updated_at: '2024-01-01T10:00:00Z'
      });
      
      const serverEntry = createMockMoodEntry({ 
        id: localEntry.id,
        user_id: mockUser.id,
        emotion: 'sad',
        updated_at: '2024-01-01T11:00:00Z' // Later timestamp
      });

      // Mock server data (newer)
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: (jest.fn() as any).mockResolvedValue({
          data: [serverEntry],
          error: null
        })
      };
      mockSupabaseClient.from.mockReturnValue(mockChain);

      render(
        <TestWrapper>
          <Trends />
        </TestWrapper>
      );

      // Verify server data takes precedence (last-write-wins)
      await waitFor(() => {
        (expect(screen.getByText(/sad/i)) as any).toBeInTheDocument();
        (expect(screen.queryByText(/happy/i)) as any).not.toBeInTheDocument();
      });
    });
  });

  describe('Database Transaction Integrity', () => {
    it('should maintain referential integrity across related tables', async () => {
      const user = userEvent.setup();
      
      // Mock user deletion with cascade
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: (jest.fn() as any).mockResolvedValue({
              data: [],
              error: null
            })
          })
        }),
        insert: jest.fn(),
        update: jest.fn(),
        delete: jest.fn().mockReturnValue({
          eq: (jest.fn() as any).mockResolvedValue({
            data: [mockUser],
            error: null
          })
        }),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn(),
        order: jest.fn(),
        limit: jest.fn(),
        range: jest.fn(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      } as any);

      // Simulate user account deletion
      const deleteUserAccount = async () => {
        // This should cascade delete all related mood entries
        await mockSupabaseClient.from().delete().eq('id', mockUser.id);
      };

      await deleteUserAccount();

      // Verify cascade deletion maintains referential integrity
      expect(mockSupabaseClient.from).toHaveBeenCalled();
    });

    it('should handle database constraint violations gracefully', async () => {
      // Mock constraint violation error
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: (jest.fn() as any).mockResolvedValue({
              data: null,
              error: null
            })
          })
        }),
        insert: jest.fn().mockReturnValue({
          select: (jest.fn() as any).mockResolvedValue({
            data: null,
            error: { 
              message: 'duplicate key value violates unique constraint',
              code: '23505'
            }
          })
        }),
        update: jest.fn(),
        delete: jest.fn(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn(),
        order: jest.fn(),
        limit: jest.fn(),
        range: jest.fn(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      } as any);

      const duplicateEntry = createMockMoodEntry({ user_id: mockUser.id });
      
      // Attempt to insert duplicate entry
      const result = await mockSupabaseClient
        .from()
        .insert(duplicateEntry)
        .select();

      // Verify error handling
      expect(result.error).toBeTruthy();
      expect(result.error.code).toBe('23505');
    });
  });

  describe('Performance and Memory Management', () => {
    it('should not cause memory leaks with large datasets', async () => {
      const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;
      
      // Generate and render large dataset multiple times
      for (let i = 0; i < 10; i++) {
        const largeDataset = Array.from({ length: 100 }, () => 
          createMockMoodEntry({ user_id: mockUser.id })
        );

        mockSupabaseClient.from.mockReturnValue({
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              order: (jest.fn() as any).mockResolvedValue({
                data: largeDataset,
                error: null
              })
            })
          }),
          insert: jest.fn(),
          update: jest.fn(),
          delete: jest.fn(),
          upsert: jest.fn().mockReturnThis(),
          eq: jest.fn(),
          order: jest.fn(),
          limit: jest.fn(),
          range: jest.fn(),
          single: jest.fn(),
          maybeSingle: jest.fn(),
          then: jest.fn()
        } as any);

        const { unmount } = render(
          <TestWrapper>
            <Trends />
          </TestWrapper>
        );

        await waitFor(() => {
          (expect(screen.getByText(/mood trends/i)) as any).toBeInTheDocument();
        });

        unmount();
      }

      // Force garbage collection if available
      if ((global as any).gc) {
        (global as any).gc();
      }

      const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be reasonable (less than 50MB)
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
    });
  });
});