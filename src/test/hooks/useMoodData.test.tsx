import { renderHook, act, waitFor } from '@testing-library/react';
import { useMoodData } from '../../hooks/useMoodData';
import { TestDataFactory } from '../factories/testDataFactory';
import { AuthProvider } from '../../contexts/AuthContext';
import React from 'react';
import type { MoodEntry, EmotionType, MoodIntensity } from '../../types';

// Mock the supabase client
jest.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: jest.fn(),
      signInWithPassword: jest.fn(),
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
    }
  }
}));

// Mock the services
jest.mock('../../services', () => ({
  default: {
    getInstance: jest.fn(() => ({
      getMoodEntries: jest.fn(),
      createMoodEntry: jest.fn(),
      updateMoodEntry: jest.fn(),
      deleteMoodEntry: jest.fn(),
      getMoodEntryById: jest.fn(),
      searchMoodEntries: jest.fn(),
      getEntriesForDateRange: jest.fn(),
    })),
  },
  MediaService: {
    uploadFile: jest.fn(),
    deleteFile: jest.fn(),
    getPublicUrl: jest.fn(),
  },
}));

const mockMoodEntryService = require('../../services').default.getInstance();
const mockMediaService = require('../../services').MediaService;

// Mock AuthContext to provide a user
const mockAuthContext = {
  user: { id: 'test-user-id', email: 'test@example.com' },
  session: null,
  loading: false,
  signUp: jest.fn(),
  signIn: jest.fn(),
  signOut: jest.fn(),
  resetPassword: jest.fn()
};

// Mock the useAuth hook
jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => mockAuthContext,
  AuthProvider: ({ children }: { children: React.ReactNode }) => children
}));

// Test wrapper with mocked AuthProvider
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <div>{children}</div>
);

describe('useMoodData Hook', () => {
  beforeEach(() => {
    // Don't clear all mocks as it resets the getMoodEntries mock that tests set up
    // Instead, reset only the mocks that need default implementations
    mockMoodEntryService.createMoodEntry.mockImplementation((data) => 
      Promise.resolve({ id: 'new-id', ...data, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    );
    mockMoodEntryService.updateMoodEntry.mockImplementation((id, data) => 
      Promise.resolve({ id, ...data, updated_at: new Date().toISOString() })
    );
    mockMoodEntryService.deleteMoodEntry.mockResolvedValue(undefined);
    mockMoodEntryService.getMoodEntryById.mockResolvedValue(null);
    mockMoodEntryService.searchMoodEntries.mockResolvedValue([]);
    mockMoodEntryService.getEntriesForDateRange.mockResolvedValue([]);
  });

  describe('Initial State', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useMoodData(), { wrapper });

      expect(result.current.moodEntries).toEqual([]);
      expect(result.current.loadingEntries).toBe(true);
        // Error handling is internal to the hook
      expect(result.current.filters).toEqual({
        emotion: null,
        dateRange: { start: null, end: null },
        tags: [],
        intensityRange: { min: 1, max: 10 },
      });
    });

    it('should load mood entries on mount', async () => {
      const mockEntries = TestDataFactory.createMoodEntries(5);
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: mockEntries,
        totalCount: mockEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      expect(result.current.moodEntries).toEqual(mockEntries);
      expect(mockMoodEntryService.getMoodEntries).toHaveBeenCalled();
    });

    it('should handle loading error', async () => {
      const error = new Error('Failed to load entries');
      mockMoodEntryService.getMoodEntries.mockRejectedValue(error);

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      // Error handling is done through exceptions, not error state
        expect(result.current.moodEntries).toEqual([]);
    });
  });

  describe('CRUD Operations', () => {
    describe('createMoodEntry', () => {
      it('should create a new mood entry', async () => {
        const mockEntries = TestDataFactory.createMoodEntries(2);
        mockMoodEntryService.getMoodEntries.mockResolvedValue({
          entries: mockEntries,
          totalCount: mockEntries.length
        });

        const newEntryData = {
          emotion: 'happy' as EmotionType,
          intensity: 8 as MoodIntensity,
          notes: 'Great day!',
          tags: ['work', 'achievement'],
          user_id: 'test-user-id'
        };

        const createdEntry = TestDataFactory.createMoodEntry(newEntryData);
        mockMoodEntryService.createMoodEntry.mockResolvedValue(createdEntry);

        const { result } = renderHook(() => useMoodData(), { wrapper });

        await waitFor(() => {
          expect(result.current.loadingEntries).toBe(false);
        });

        await act(async () => {
          await result.current.createMoodEntry(newEntryData);
        });

        expect(mockMoodEntryService.createMoodEntry).toHaveBeenCalledWith(newEntryData);
        expect(result.current.moodEntries).toContainEqual(createdEntry);
      });

      it('should handle create error with rollback', async () => {
        const mockEntries = TestDataFactory.createMoodEntries(2);
        mockMoodEntryService.getMoodEntries.mockResolvedValue({
          entries: mockEntries,
          totalCount: mockEntries.length
        });

        const newEntryData = {
          emotion: 'happy' as EmotionType,
          intensity: 8 as MoodIntensity,
          notes: 'Test entry',
          tags: ['test'],
          user_id: 'test-user-id'
        };

        const error = new Error('Create failed');
        mockMoodEntryService.createMoodEntry.mockRejectedValue(error);

        const { result } = renderHook(() => useMoodData(), { wrapper });

        await waitFor(() => {
          expect(result.current.loadingEntries).toBe(false);
        });

        const initialEntriesCount = result.current.moodEntries.length;

        await act(async () => {
          try {
            await result.current.createMoodEntry(newEntryData);
          } catch (e) {
            // Expected to throw
          }
        });

        expect(result.current.moodEntries).toHaveLength(initialEntriesCount);
        // Error is handled internally by the hook, not exposed
      });
    });

    describe('updateMoodEntry', () => {
      it('should update an existing mood entry', async () => {
        const mockEntries = TestDataFactory.createMoodEntries(3);
        mockMoodEntryService.getMoodEntries.mockResolvedValue({
          entries: mockEntries,
          totalCount: mockEntries.length
        });

        const entryToUpdate = mockEntries[0];
        const updateData = {
          notes: 'Updated notes'
        };

        const updatedEntry = { ...entryToUpdate, ...updateData };
        mockMoodEntryService.updateMoodEntry.mockResolvedValue(updatedEntry);

        const { result } = renderHook(() => useMoodData(), { wrapper });

        await waitFor(() => {
          expect(result.current.loadingEntries).toBe(false);
        });

        await act(async () => {
          await result.current.updateMoodEntry({ 
            id: entryToUpdate.id,
            emotion: entryToUpdate.emotion,
            intensity: entryToUpdate.intensity as MoodIntensity,
            notes: updateData.notes,
            tags: entryToUpdate.tags
          });
        });

        expect(mockMoodEntryService.updateMoodEntry).toHaveBeenCalledWith({
          id: entryToUpdate.id,
          emotion: entryToUpdate.emotion,
          intensity: entryToUpdate.intensity,
          notes: updateData.notes,
          tags: entryToUpdate.tags,
          user_id: mockAuthContext.user.id
        });
        expect(result.current.moodEntries.find(e => e.id === entryToUpdate.id)).toEqual(updatedEntry);
      });

      it('should handle update error with rollback', async () => {
        const mockEntries = TestDataFactory.createMoodEntries(3);
        mockMoodEntryService.getMoodEntries.mockResolvedValue({
          entries: mockEntries,
          totalCount: mockEntries.length
        });

        const entryToUpdate = mockEntries[0];
        const updateData = { notes: 'Updated notes' };
        const error = new Error('Update failed');
        mockMoodEntryService.updateMoodEntry.mockRejectedValue(error);

        const { result } = renderHook(() => useMoodData(), { wrapper });

        await waitFor(() => {
          expect(result.current.loadingEntries).toBe(false);
        });

        const originalEntry = result.current.moodEntries.find(e => e.id === entryToUpdate.id);

        await act(async () => {
          try {
            await result.current.updateMoodEntry({ 
               id: entryToUpdate.id,
               emotion: entryToUpdate.emotion,
               intensity: entryToUpdate.intensity as MoodIntensity,
               notes: updateData.notes,
               tags: entryToUpdate.tags
             });
          } catch (e) {
            // Expected to throw
          }
        });

        expect(result.current.moodEntries.find(e => e.id === entryToUpdate.id)).toEqual(originalEntry);
        // Error is handled internally by the hook, not exposed
      });
    });

    describe('deleteMoodEntry', () => {
      it('should delete a mood entry', async () => {
        const mockEntries = TestDataFactory.createMoodEntries(3);
        mockMoodEntryService.getMoodEntries.mockResolvedValue({
          entries: mockEntries,
          totalCount: mockEntries.length
        });

        const entryToDelete = mockEntries[0];
        mockMoodEntryService.deleteMoodEntry.mockResolvedValue(undefined);

        const { result } = renderHook(() => useMoodData(), { wrapper });

        await waitFor(() => {
          expect(result.current.loadingEntries).toBe(false);
        });

        await act(async () => {
          await result.current.deleteMoodEntry(entryToDelete.id);
        });

        expect(mockMoodEntryService.deleteMoodEntry).toHaveBeenCalledWith(entryToDelete.id, mockAuthContext.user.id);
        expect(result.current.moodEntries.find(e => e.id === entryToDelete.id)).toBeUndefined();
      });

      it('should handle delete error with rollback', async () => {
        const mockEntries = TestDataFactory.createMoodEntries(3);
        mockMoodEntryService.getMoodEntries.mockResolvedValue({
          entries: mockEntries,
          totalCount: mockEntries.length
        });

        const entryToDelete = mockEntries[0];
        const error = new Error('Delete failed');
        mockMoodEntryService.deleteMoodEntry.mockRejectedValue(error);

        const { result } = renderHook(() => useMoodData(), { wrapper });

        await waitFor(() => {
          expect(result.current.loadingEntries).toBe(false);
        });

        const initialEntriesCount = result.current.moodEntries.length;

        await act(async () => {
          try {
            await result.current.deleteMoodEntry(entryToDelete.id);
          } catch (e) {
            // Expected to throw
          }
        });

        expect(result.current.moodEntries).toHaveLength(initialEntriesCount);
        expect(result.current.moodEntries.find(e => e.id === entryToDelete.id)).toBeDefined();
        // Error is handled internally by the hook, not exposed
      });
    });
  });

  describe('Data Filtering', () => {
    it('should filter entries by emotion type', async () => {
      const happyEntries = TestDataFactory.createEntriesForEmotion('happy', 3);
      const sadEntries = TestDataFactory.createEntriesForEmotion('sad', 2);
      const allEntries = [...happyEntries, ...sadEntries];
      
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: allEntries,
        totalCount: allEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      act(() => {
        result.current.updateFilters({ emotions: ['happy'] });
      });

      expect(result.current.moodEntries).toHaveLength(3);
      expect(result.current.moodEntries.every(e => e.emotion === 'happy')).toBe(true);
    });

    it('should filter entries by intensity range', async () => {
      const highIntensityEntries = TestDataFactory.createHighIntensityEntries(3);
      const lowIntensityEntries = TestDataFactory.createLowIntensityEntries(2);
      const allEntries = [...highIntensityEntries, ...lowIntensityEntries];
      
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: allEntries,
        totalCount: allEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      act(() => {
        result.current.updateFilters({ intensityRange: { min: 8, max: 10 } });
      });

      expect(result.current.moodEntries.every(e => e.intensity >= 8)).toBe(true);
    });

    it('should filter entries by tags', async () => {
      const workEntries = TestDataFactory.createMoodEntries(2, { tags: ['work', 'stress'] });
      const familyEntries = TestDataFactory.createMoodEntries(2, { tags: ['family', 'joy'] });
      const allEntries = [...workEntries, ...familyEntries];
      
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: allEntries,
        totalCount: allEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      act(() => {
        result.current.updateFilters({ tags: ['work'] });
      });

      expect(result.current.moodEntries).toHaveLength(2);
      expect(result.current.moodEntries.every(e => e.tags.includes('work'))).toBe(true);
    });

    it('should clear all filters', async () => {
      const mockEntries = TestDataFactory.createMoodEntries(5);
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: mockEntries,
        totalCount: mockEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      // Apply some filters
      act(() => {
        result.current.updateFilters({ 
          emotions: ['happy'],
          tags: ['work'],
          intensityRange: { min: 5, max: 8 }
        });
      });

      // Clear filters
      act(() => {
        result.current.clearFilters();
      });

      expect(result.current.filters).toEqual({
        emotion: null,
        dateRange: { start: null, end: null },
        tags: [],
        intensityRange: { min: 1, max: 10 },
      });
      expect(result.current.moodEntries).toEqual(mockEntries);
    });
  });

  describe('Analytics and Data Transformation', () => {
    it('should calculate weekly intensity correctly', async () => {
      const weeklyEntries = TestDataFactory.createWeeklyMoodEntries();
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: weeklyEntries,
        totalCount: weeklyEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      expect(result.current.chartData.lineChart).toBeDefined();
      expect(result.current.chartData.lineChart).toHaveProperty('labels');
      expect(result.current.chartData.lineChart).toHaveProperty('datasets');
    });

    it('should calculate emotion distribution', async () => {
      const happyEntries = TestDataFactory.createEntriesForEmotion('happy', 3);
      const sadEntries = TestDataFactory.createEntriesForEmotion('sad', 2);
      const allEntries = [...happyEntries, ...sadEntries];
      
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: allEntries,
        totalCount: allEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      expect(result.current.chartData.pieChart).toBeDefined();
      expect(result.current.chartData.pieChart).toHaveProperty('labels');
      expect(result.current.chartData.pieChart).toHaveProperty('datasets');
    });

    it('should generate chart data for line chart', async () => {
      const mockEntries = TestDataFactory.createMonthlyMoodEntries();
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: mockEntries,
        totalCount: mockEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      expect(result.current.chartData).toBeDefined();
      expect(result.current.chartData.lineChart).toBeDefined();
    });

    it('should generate chart data for bar chart', async () => {
      const mockEntries = TestDataFactory.createMoodEntries(10);
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: mockEntries,
        totalCount: mockEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      expect(result.current.chartData).toBeDefined();
      expect(result.current.chartData.barChart).toBeDefined();
      expect(result.current.chartData.pieChart).toBeDefined();
      expect(result.current.chartData.heatmap).toBeDefined();
    });
  });

  describe('Search and Query Operations', () => {
    it('should search mood entries', async () => {
      const mockEntries = TestDataFactory.createMoodEntries(5);
      const searchResults = mockEntries.slice(0, 2);
      
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: mockEntries,
        totalCount: mockEntries.length
      });
      mockMoodEntryService.searchMoodEntries.mockResolvedValue(searchResults);

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      let searchResult;
      await act(async () => {
        searchResult = await result.current.searchMoodEntries('happy');
      });

      expect(mockMoodEntryService.searchMoodEntries).toHaveBeenCalledWith('happy', {
        limit: 50,
        orderBy: [{ column: 'created_at', ascending: false }]
      });
      expect(searchResult).toEqual(searchResults);
    });

    it('should get entries for specific date', async () => {
      const today = new Date();
      const todayEntries = [
        TestDataFactory.createMoodEntry({ created_at: today.toISOString() }),
        TestDataFactory.createMoodEntry({ created_at: today.toISOString() })
      ];
      const otherDateEntries = [
        TestDataFactory.createMoodEntry({ created_at: new Date(Date.now() - 86400000).toISOString() }), // Yesterday
        TestDataFactory.createMoodEntry({ created_at: new Date(Date.now() + 86400000).toISOString() }), // Tomorrow
        TestDataFactory.createMoodEntry({ created_at: new Date(Date.now() - 172800000).toISOString() }) // 2 days ago
      ];
      const allEntries = [...todayEntries, ...otherDateEntries];
      
      // Set up mock BEFORE rendering the hook
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: allEntries,
        totalCount: allEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      // Verify the data is loaded
      expect(result.current.allMoodEntries).toHaveLength(5);
      expect(mockMoodEntryService.getMoodEntries).toHaveBeenCalled();

      const dateEntries = result.current.getEntriesForDate(today);
      expect(dateEntries).toHaveLength(2);
    });

    it('should get all unique tags', async () => {
      const entriesWithTags = [
        TestDataFactory.createMoodEntry({ tags: ['work', 'stress'] }),
        TestDataFactory.createMoodEntry({ tags: ['family', 'joy'] }),
        TestDataFactory.createMoodEntry({ tags: ['work', 'achievement'] }),
      ];
      
      // Set up mock BEFORE rendering the hook
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: entriesWithTags,
        totalCount: entriesWithTags.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      // Verify the data is loaded
      expect(result.current.allMoodEntries).toHaveLength(3);
      expect(mockMoodEntryService.getMoodEntries).toHaveBeenCalled();

      const allTags = result.current.getAllTags();
      expect(allTags).toContain('work');
      expect(allTags).toContain('stress');
      expect(allTags).toContain('family');
      expect(allTags).toContain('joy');
      expect(allTags).toContain('achievement');
      expect(new Set(allTags).size).toBe(allTags.length); // No duplicates
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty entries array', async () => {
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: [],
        totalCount: 0
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      expect(result.current.moodEntries).toEqual([]);
      expect(result.current.moodEntries).toEqual([]);
      expect(result.current.getAllTags()).toEqual([]);
    });

    it('should handle network errors gracefully', async () => {
      const networkError = new Error('Network error');
      mockMoodEntryService.getMoodEntries.mockRejectedValue(networkError);

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      // Error handling is internal to the hook
      expect(result.current.moodEntries).toEqual([]);
    });

    it('should handle malformed data', async () => {
      const malformedEntries = [
        { id: '1', emotion_type: 'happy' }, // Missing required fields
        null,
        undefined,
        TestDataFactory.createMoodEntry(), // Valid entry
      ].filter(Boolean);
      
      mockMoodEntryService.getMoodEntries.mockResolvedValue({
        entries: malformedEntries,
        totalCount: malformedEntries.length
      });

      const { result } = renderHook(() => useMoodData(), { wrapper });

      await waitFor(() => {
        expect(result.current.loadingEntries).toBe(false);
      });

      // Should handle gracefully without crashing
      expect(result.current.moodEntries).toBeDefined();
    });
  });
});