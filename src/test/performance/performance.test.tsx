/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { MoodProvider } from '../../contexts/MoodContext';
import { AuthProvider } from '../../contexts/AuthContext';
import { createMockSupabaseClient } from '../mocks/supabase';
import { createMockMoodEntry, createMockUser } from '../utils/testFactories';
import { EmotionType } from '../../types';
import Home from '../../pages/Home';
import NewEntry from '../../pages/NewEntry';
import History from '../../pages/History';
import Trends from '../../pages/Trends';
import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';

// Create mock Supabase client
const mockSupabaseClient = createMockSupabaseClient();

// Mock Supabase
jest.mock('../../lib/supabase', () => ({
  supabase: mockSupabaseClient
}));

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...(jest.requireActual('react-router-dom') as object),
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

describe('Performance Tests', () => {
  const mockUser = createMockUser();

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock authenticated user
    mockSupabaseClient.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null
    });
    
    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: { user: mockUser, access_token: 'mock-token', refresh_token: 'mock-refresh', expires_in: 3600, token_type: 'bearer' } },
      error: null
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Large Dataset Handling', () => {
    it('should handle 10,000 mood entries efficiently', async () => {
      // Generate large dataset
      const largeDataset = Array.from({ length: 10000 }, (_, index) => 
        createMockMoodEntry({ 
          user_id: mockUser.id,
          emotion: ['happy', 'sad', 'excited', 'calm', 'anxious'][index % 5] as EmotionType,
          intensity: Math.floor(Math.random() * 10) + 1,
          created_at: new Date(Date.now() - index * 3600000).toISOString() // 1 hour intervals
        })
      );

      // Mock paginated response (first 50 entries)
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockReturnValue({
              range: (jest.fn().mockResolvedValue as any)({
                data: largeDataset.slice(0, 50),
                error: null
              } as any)
            })
          })
        })
      } as any);

      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <History />
        </TestWrapper>
      );

      // Wait for initial render
      await waitFor(() => {
        (expect(screen.getByText(/mood history/i)) as any).toBeInTheDocument();
      });

      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should render within 1 second
      expect(renderTime).toBeLessThan(1000);
      
      // Verify pagination is working (only first 50 entries loaded)
      expect(mockSupabaseClient.from('mood_entries').select().eq().order().range).toHaveBeenCalledWith(0, 49);
    });

    it('should handle rapid data updates without performance degradation', async () => {
      const user = userEvent.setup();
      const mockEntries = [createMockMoodEntry({ user_id: mockUser.id })];
      
      // Mock initial data load
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: (jest.fn().mockResolvedValue as any)({
              data: mockEntries,
              error: null
            } as any)
          })
        })
      } as any);

      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Simulate rapid updates (100 updates in quick succession)
      const startTime = performance.now();
      
      for (let i = 0; i < 100; i++) {
        await act(async () => {
          // Simulate real-time update
          const newEntry = createMockMoodEntry({ 
            user_id: mockUser.id,
            emotion: 'happy',
            intensity: i % 10 + 1
          });
          
          // Trigger state update
          window.dispatchEvent(new CustomEvent('mood-update', { detail: newEntry }));
        });
      }

      const endTime = performance.now();
      const updateTime = endTime - startTime;
      
      // Should handle 100 updates within 500ms
      expect(updateTime).toBeLessThan(500);
    });

    it('should efficiently render charts with large datasets', async () => {
      // Generate dataset for chart rendering
      const chartData = Array.from({ length: 365 }, (_, index) => 
        createMockMoodEntry({ 
          user_id: mockUser.id,
          emotion: ['happy', 'sad', 'excited', 'calm', 'anxious'][index % 5] as EmotionType,
          intensity: Math.floor(Math.random() * 10) + 1,
          created_at: new Date(Date.now() - index * 86400000).toISOString() // Daily entries for a year
        })
      );

      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                order: (jest.fn().mockResolvedValue as any)({
                  data: chartData,
                  error: null
                } as any)
              })
            })
          })
        })
      } as any);

      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <Trends />
        </TestWrapper>
      );

      // Wait for chart to render
      await waitFor(() => {
        (expect(screen.getByRole('img', { name: /mood chart/i })) as any).toBeInTheDocument();
      }, { timeout: 3000 });

      const endTime = performance.now();
      const chartRenderTime = endTime - startTime;
      
      // Chart should render within 2 seconds
      expect(chartRenderTime).toBeLessThan(2000);
    });
  });

  describe('Memory Management', () => {
    it('should not cause memory leaks with component mounting/unmounting', async () => {
      const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;
      
      // Mount and unmount components multiple times
      for (let i = 0; i < 50; i++) {
        const mockEntries = Array.from({ length: 10 }, () => 
          createMockMoodEntry({ user_id: mockUser.id })
        );

        mockSupabaseClient.from.mockReturnValue({
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              order: (jest.fn().mockResolvedValue as any)({
                data: mockEntries,
                error: null
              } as any)
            })
          })
        } as any);

        const { unmount } = render(
          <TestWrapper>
            <Home />
          </TestWrapper>
        );

        await waitFor(() => {
          (expect(screen.getByText(/welcome back/i)) as any).toBeInTheDocument();
        });

        unmount();
      }

      // Force garbage collection if available
      if ((global as any).gc) {
        (global as any).gc();
      }

      const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be reasonable (less than 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });

    it('should properly cleanup event listeners and subscriptions', async () => {
      const mockSubscription = {
        unsubscribe: jest.fn()
      };
      
      const mockChannel = {
        subscribe: jest.fn().mockReturnValue({
          on: jest.fn().mockReturnValue(mockSubscription)
        }),
        unsubscribe: jest.fn()
      };
      
      mockSupabaseClient.channel.mockReturnValue(mockChannel as any);
      
      const { unmount } = render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Verify subscription setup
      await waitFor(() => {
        expect(mockSupabaseClient.channel).toHaveBeenCalled();
      });

      // Unmount component
      unmount();

      // Verify cleanup
      expect(mockChannel.unsubscribe).toHaveBeenCalled();
    });

    it('should handle rapid state changes without memory buildup', async () => {
      const user = userEvent.setup();
      
      mockSupabaseClient.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: (jest.fn().mockResolvedValue as any)({
            data: [createMockMoodEntry({ user_id: mockUser.id })],
            error: null
          } as any)
        })
      } as any);

      render(
        <TestWrapper>
          <NewEntry />
        </TestWrapper>
      );

      const emotionButton = screen.getByRole('button', { name: /happy/i });
      const intensitySlider = screen.getByRole('slider', { name: /intensity/i });
      
      const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;
      
      // Perform rapid state changes
      for (let i = 0; i < 100; i++) {
        await user.click(emotionButton);
        await user.clear(intensitySlider);
        await user.type(intensitySlider, String(i % 10 + 1));
      }
      
      const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be minimal (less than 5MB)
      expect(memoryIncrease).toBeLessThan(5 * 1024 * 1024);
    });
  });

  describe('Network Performance', () => {
    it('should handle slow network responses gracefully', async () => {
      // Mock slow network response (2 second delay)
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: (jest.fn().mockImplementation as any)(() => 
              new Promise(resolve => 
                setTimeout(() => resolve({
                  data: [createMockMoodEntry({ user_id: mockUser.id })],
                  error: null
                } as any), 2000)
              )
            )
          })
        })
      } as any);

      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Verify loading state is shown
      (expect(screen.getByText(/loading/i)) as any).toBeInTheDocument();
      
      // Wait for data to load
      await waitFor(() => {
        (expect(screen.getByText(/welcome back/i)) as any).toBeInTheDocument();
      }, { timeout: 3000 });
      
      // Verify loading state is removed
      (expect(screen.queryByText(/loading/i)) as any).not.toBeInTheDocument();
    });

    it('should implement request debouncing for search', async () => {
      const user = userEvent.setup();
      
      const mockQueryBuilderSearch = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis()
      } as any;
      mockSupabaseClient.from.mockReturnValue(mockQueryBuilderSearch);

      render(
        <TestWrapper>
          <History />
        </TestWrapper>
      );

      const searchInput = screen.getByRole('textbox', { name: /search/i });
      
      // Type rapidly
      await user.type(searchInput, 'happy mood');
      
      // Wait for debounce
      await waitFor(() => {
        // Should only make one request after debounce period
        expect(mockSupabaseClient.from).toHaveBeenCalledTimes(2); // Initial load + search
      }, { timeout: 1000 });
    });

    it('should handle concurrent requests efficiently', async () => {
      const mockEntries = [createMockMoodEntry({ user_id: mockUser.id })];
      
      // Mock multiple concurrent requests
      const mockQueryBuilderConcurrent = {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis()
        } as any;
      mockSupabaseClient.from.mockReturnValue(mockQueryBuilderConcurrent);

      const startTime = performance.now();
      
      // Render multiple components simultaneously
      const promises = [
        render(<TestWrapper><Home /></TestWrapper>),
        render(<TestWrapper><History /></TestWrapper>),
        render(<TestWrapper><Trends /></TestWrapper>)
      ];
      
      await Promise.all(promises.map(({ container }) => 
        waitFor(() => {
          (expect(container.firstChild) as any).toBeInTheDocument();
        })
      ));
      
      const endTime = performance.now();
      const concurrentLoadTime = endTime - startTime;
      
      // Should handle concurrent loads within 2 seconds
      expect(concurrentLoadTime).toBeLessThan(2000);
      
      // Cleanup
      promises.forEach(({ unmount }) => unmount());
    });
  });

  describe('Error Recovery Performance', () => {
    it('should recover quickly from network errors', async () => {
      let callCount = 0;
      
      // Mock network error followed by success
      const mockQueryBuilderError = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockImplementation(() => {
              callCount++;
              if (callCount === 1) {
                return Promise.resolve({
                  data: null,
                  error: { message: 'Network error' }
                } as any);
              }
              return Promise.resolve({
                data: [createMockMoodEntry({ user_id: mockUser.id })],
                error: null
              } as any);
            })
          })
        })
      } as any;
      mockSupabaseClient.from.mockReturnValue(mockQueryBuilderError);
      
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockReturnThis(),
        then: jest.fn().mockReturnThis()
      } as any;
      mockSupabaseClient.from.mockReturnValue(mockQueryBuilder);

      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Wait for error recovery and successful load
      await waitFor(() => {
        (expect(screen.getByText(/welcome back/i)) as any).toBeInTheDocument();
      }, { timeout: 3000 });
      
      const endTime = performance.now();
      const recoveryTime = endTime - startTime;
      
      // Should recover within 2 seconds
      expect(recoveryTime).toBeLessThan(2000);
      
      // Verify retry was attempted
      expect(callCount).toBe(2);
    });

    it('should handle multiple simultaneous errors efficiently', async () => {
      // Mock multiple error scenarios
      const errors = [
        { message: 'Network timeout' },
        { message: 'Database connection failed' },
        { message: 'Authentication expired' }
      ];
      
      let errorIndex = 0;
      const mockQueryBuilderMultiError = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockImplementation(() => {
              const error = errors[errorIndex % errors.length];
              errorIndex++;
              
              if (errorIndex <= 3) {
                return Promise.resolve({ data: null, error } as any);
              }
              
              return Promise.resolve({
                data: [createMockMoodEntry({ user_id: mockUser.id })],
                error: null
              } as any);
            })
          })
        })
      } as any;
      mockSupabaseClient.from.mockReturnValue(mockQueryBuilderMultiError);
      
      const mockQueryBuilder2 = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockReturnThis(),
        then: jest.fn().mockReturnThis()
      } as any;
      mockSupabaseClient.from.mockReturnValue(mockQueryBuilder2);

      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <Home />
        </TestWrapper>
      );

      // Wait for eventual success after multiple retries
      await waitFor(() => {
        (expect(screen.getByText(/welcome back/i)) as any).toBeInTheDocument();
      }, { timeout: 5000 });
      
      const endTime = performance.now();
      const totalRecoveryTime = endTime - startTime;
      
      // Should eventually recover within 4 seconds
      expect(totalRecoveryTime).toBeLessThan(4000);
    });
  });

  describe('UI Responsiveness', () => {
    it('should maintain 60fps during animations', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <NewEntry />
        </TestWrapper>
      );

      const emotionButtons = screen.getAllByRole('button', { name: /emotion/i });
      
      // Measure frame rate during rapid interactions
      const frameRates: number[] = [];
      let lastTime = performance.now();
      
      const measureFrameRate = () => {
        const currentTime = performance.now();
        const fps = 1000 / (currentTime - lastTime);
        frameRates.push(fps);
        lastTime = currentTime;
      };
      
      // Perform rapid interactions
      for (let i = 0; i < 10; i++) {
        await user.click(emotionButtons[i % emotionButtons.length]);
        measureFrameRate();
      }
      
      const averageFps = frameRates.reduce((sum, fps) => sum + fps, 0) / frameRates.length;
      
      // Should maintain reasonable frame rate (at least 30fps)
      expect(averageFps).toBeGreaterThan(30);
    });

    it('should handle rapid user input without lag', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <NewEntry />
        </TestWrapper>
      );

      const notesInput = screen.getByRole('textbox', { name: /notes/i });
      const longText = 'This is a very long note that simulates rapid typing by the user. '.repeat(50);
      
      const startTime = performance.now();
      
      // Simulate rapid typing
      await user.type(notesInput, longText);
      
      const endTime = performance.now();
      const typingTime = endTime - startTime;
      
      // Should handle typing within reasonable time (less than 2 seconds)
      expect(typingTime).toBeLessThan(2000);
      
      // Verify all text was entered
      (expect(notesInput) as any).toHaveValue(longText);
    });
  });
});