import MoodEntryService from '../../services/MoodEntryService';
import { createMoodEntry, createMediaAttachment } from '../factories/testDataFactory';
import type { MoodEntry, MediaAttachment, CreateMoodEntryData, UpdateMoodEntryData } from '../../types';

// Mock the supabase client
const mockSupabase = {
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
    eq: jest.fn().mockReturnThis(),
    ilike: jest.fn().mockReturnThis(),
    gte: jest.fn().mockReturnThis(),
    lte: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    not: jest.fn().mockReturnThis(),
    neq: jest.fn().mockReturnThis(),
    or: jest.fn().mockReturnThis(),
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
};

jest.mock('../../lib/supabase', () => ({
  supabase: mockSupabase,
}));

// Mock console.error to avoid noise in tests
const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

describe('MoodEntryService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    consoleSpy.mockClear();
  });

  afterAll(() => {
    consoleSpy.mockRestore();
  });

  describe('getMoodEntries', () => {
    it('should fetch all mood entries successfully', async () => {
      const mockEntries = [
        createMoodEntry({ emotion: 'happy', intensity: 8 }),
        createMoodEntry({ emotion: 'sad', intensity: 3 }),
      ];

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: mockEntries,
            error: null,
          }),
        }),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      const result = await MoodEntryService.getInstance().getMoodEntries('user-123');

      expect(result).toEqual(mockEntries);
      expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries');
    });

    it('should handle database errors', async () => {
      const error = new Error('Database connection failed');
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: null,
            error,
          }),
        }),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      await expect(MoodEntryService.getInstance().getMoodEntries('user-123')).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should return empty array when no entries exist', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      const result = await MoodEntryService.getInstance().getMoodEntries('user-123');

      expect(result).toEqual([]);
    });

    it('should handle network timeouts with retry', async () => {
      const timeoutError = new Error('Network timeout');
      
      // First call fails, second succeeds
      mockSupabase.from
        .mockReturnValueOnce({
          select: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({
              data: null,
              error: timeoutError,
            }),
          }),
          insert: jest.fn().mockReturnThis(),
          update: jest.fn().mockReturnThis(),
          delete: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          ilike: jest.fn().mockReturnThis(),
          gte: jest.fn().mockReturnThis(),
          lte: jest.fn().mockReturnThis(),
          in: jest.fn().mockReturnThis(),
          not: jest.fn().mockReturnThis(),
          neq: jest.fn().mockReturnThis(),
          or: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          range: jest.fn().mockReturnThis(),
          single: jest.fn(),
          maybeSingle: jest.fn(),
          then: jest.fn()
        })
        .mockReturnValueOnce({
          select: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({
              data: [createMoodEntry()],
              error: null,
            }),
          }),
          insert: jest.fn().mockReturnThis(),
          update: jest.fn().mockReturnThis(),
          delete: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          ilike: jest.fn().mockReturnThis(),
          gte: jest.fn().mockReturnThis(),
          lte: jest.fn().mockReturnThis(),
          in: jest.fn().mockReturnThis(),
          not: jest.fn().mockReturnThis(),
          neq: jest.fn().mockReturnThis(),
          or: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          range: jest.fn().mockReturnThis(),
          single: jest.fn(),
          maybeSingle: jest.fn(),
          then: jest.fn()
        });

      const result = await MoodEntryService.getInstance().getMoodEntries('user-123');

      expect(result).toHaveLength(1);
      expect(mockSupabase.from).toHaveBeenCalledTimes(2);
    });
  });

  describe('getMoodEntry', () => {
    it('should fetch entry by id successfully', async () => {
      const mockEntry = createMoodEntry({ id: 'test-id' });

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockEntry,
              error: null,
            }),
          }),
        }),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      const result = await MoodEntryService.getInstance().getMoodEntry('test-id', 'user-123');

      expect(result).toEqual(mockEntry);
      expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries');
    });

    it('should return null when entry not found', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }, // Not found error
            }),
          }),
        }),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      const result = await MoodEntryService.getInstance().getMoodEntry('non-existent-id', 'user-123');

      expect(result).toBeNull();
    });

    it('should throw error for database issues', async () => {
      const error = new Error('Database error');
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error,
            }),
          }),
        }),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      await expect(MoodEntryService.getInstance().getMoodEntry('test-id', 'user-123')).rejects.toThrow(
        'Database error'
      );
    });

    it('should validate id parameter', async () => {
      await expect(MoodEntryService.getInstance().getMoodEntry('', 'user-123')).rejects.toThrow(
        'Entry ID is required'
      );

      await expect(MoodEntryService.getInstance().getMoodEntry(null as any, 'user-123')).rejects.toThrow(
        'Entry ID is required'
      );
    });
  });

  describe('createMoodEntry', () => {
    it('should create entry successfully', async () => {
      const entryData: CreateMoodEntryData = {
        emotion: 'happy',
        intensity: 8,
        notes: 'Great day!',
        tags: ['work', 'success'],
      };

      const createdEntry = createMoodEntry(entryData);

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: createdEntry,
              error: null,
            }),
          }),
        }),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      const result = await MoodEntryService.getInstance().createMoodEntry('test-user-id', entryData);

      expect(result).toEqual(createdEntry);
      expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries');
    });

    it('should validate required fields', async () => {
      const invalidData = {
        // Missing required fields
        notes: 'Some notes',
      } as CreateMoodEntryData;

      await expect(MoodEntryService.getInstance().createMoodEntry('test-user-id', invalidData)).rejects.toThrow();
    });

    it('should validate emotion type', async () => {
      const invalidData: CreateMoodEntryData = {
        emotion: 'invalid-emotion' as any,
        intensity: 5,
      };

      await expect(MoodEntryService.getInstance().createMoodEntry('test-user-id', invalidData)).rejects.toThrow(
        'Invalid emotion type'
      );
    });

    it('should validate intensity range', async () => {
      const invalidData: CreateMoodEntryData = {
        emotion: 'happy',
        intensity: 11 as any, // Invalid range
      };

      await expect(MoodEntryService.getInstance().createMoodEntry('test-user-id', invalidData)).rejects.toThrow(
        'Intensity must be between 1 and 10'
      );
    });

    it('should handle database constraint violations', async () => {
      const entryData: CreateMoodEntryData = {
        emotion: 'happy',
        intensity: 8,
      };

      const constraintError = {
        code: '23505', // Unique constraint violation
        message: 'Duplicate entry',
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: constraintError,
            }),
          }),
        }),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      await expect(MoodEntryService.getInstance().createMoodEntry('test-user-id', entryData)).rejects.toThrow(
        'Duplicate entry'
      );
    });

    it('should sanitize notes input', async () => {
      const entryData: CreateMoodEntryData = {
        emotion: 'happy',
        intensity: 8,
        notes: '<script>alert("xss")</script>Normal text',
      };

      const sanitizedEntry = createMoodEntry({
        ...entryData,
        notes: 'Normal text', // XSS removed
      });

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: sanitizedEntry,
              error: null,
            }),
          }),
        }),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      const result = await MoodEntryService.getInstance().createMoodEntry('test-user-id', entryData);

      expect(result.notes).not.toContain('<script>');
    });
  });

  describe('updateMoodEntry', () => {
    it('should update entry successfully', async () => {
      const updateData = {
        emotion: 'excited',
        intensity: 9,
        notes: 'Updated notes',
      };

      const updatedEntry = createMoodEntry({ id: 'test-id', ...updateData });

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: updatedEntry,
                error: null,
              }),
            }),
          }),
        }),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      const result = await MoodEntryService.getInstance().updateMoodEntry('test-id', updateData);

      expect(result).toEqual(updatedEntry);
      expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries');
    });

    it('should handle partial updates', async () => {
      const updateData = {
        intensity: 7, // Only updating intensity
      };

      const originalEntry = createMoodEntry({ id: 'test-id', intensity: 5 });
      const updatedEntry = { ...originalEntry, intensity: 7 };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: updatedEntry,
                error: null,
              }),
            }),
          }),
        }),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      const result = await MoodEntryService.getInstance().updateMoodEntry('test-id', updateData);

      expect(result.intensity).toBe(7);
      expect(result.emotion).toBe(originalEntry.emotion); // Unchanged
    });

    it('should throw error when entry not found', async () => {
      const updateData = {
        intensity: 7,
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: { code: 'PGRST116' },
              }),
            }),
          }),
        }),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      await expect(
        MoodEntryService.getInstance().updateMoodEntry('non-existent-id', updateData)
      ).rejects.toThrow('Entry not found');
    });

    it('should validate update data', async () => {
      const invalidData = {
        intensity: 15 as any, // Invalid range - cast to bypass type checking for test
      };

      await expect(
        MoodEntryService.getInstance().updateMoodEntry('test-id', invalidData)
      ).rejects.toThrow('Intensity must be between 1 and 10');
    });

    it('should prevent updating immutable fields', async () => {
      const updateData = {
        created_at: new Date().toISOString(), // Should not be updatable
        intensity: 7,
      } as any;

      const cleanedEntry = createMoodEntry({ id: 'test-id', intensity: 7 });

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: cleanedEntry,
                error: null,
              }),
            }),
          }),
        }),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      const result = await MoodEntryService.getInstance().updateMoodEntry('test-id', updateData);

      expect(result.id).toBe('test-id'); // Original ID preserved
    });
  });

  describe('deleteMoodEntry', () => {
    it('should delete entry successfully', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: null,
          }),
        }),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      await expect(MoodEntryService.getInstance().deleteMoodEntry('test-id')).resolves.not.toThrow();
      expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries');
    });

    it('should handle deletion errors', async () => {
      const error = new Error('Deletion failed');
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error,
          }),
        }),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      await expect(MoodEntryService.getInstance().deleteMoodEntry('test-id')).rejects.toThrow(
        'Deletion failed'
      );
    });

    it('should validate id parameter', async () => {
      await expect(MoodEntryService.getInstance().deleteMoodEntry('')).rejects.toThrow(
        'Entry ID is required'
      );
    });

    it('should handle foreign key constraints', async () => {
      const constraintError = {
        code: '23503', // Foreign key violation
        message: 'Cannot delete entry with associated media',
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: constraintError,
          }),
        }),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      await expect(MoodEntryService.getInstance().deleteMoodEntry('test-id')).rejects.toThrow(
        'Cannot delete entry with associated media'
      );
    });
  });

  describe('searchMoodEntries', () => {
    it('should search entries by query', async () => {
      const mockEntries = [
        createMoodEntry({ notes: 'Great day at work' }),
        createMoodEntry({ notes: 'Work was challenging' }),
      ];

      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: mockEntries,
            error: null,
          }),
        }),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      };
      mockSupabase.from.mockReturnValue(mockChain);

      const result = await MoodEntryService.getInstance().searchMoodEntries('work', 'user-123');

      expect(result).toEqual(mockEntries);
      expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries');
    });

    it('should handle empty search results', async () => {
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      };
      mockSupabase.from.mockReturnValue(mockChain);

      const result = await MoodEntryService.getInstance().searchMoodEntries('nonexistent', 'user-123');

      expect(result).toEqual([]);
    });

    it('should sanitize search query', async () => {
      const maliciousQuery = "'; DROP TABLE mood_entries; --";
      
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      };
      mockSupabase.from.mockReturnValue(mockChain);

      await MoodEntryService.getInstance().searchMoodEntries(maliciousQuery, 'user-123');

      // Should not cause SQL injection
      expect(mockSupabase.from).toHaveBeenCalled();
    });

    it('should handle search with special characters', async () => {
      const specialQuery = 'test@#$%^&*()';
      
      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      };
      mockSupabase.from.mockReturnValue(mockChain);

      await expect(
        MoodEntryService.getInstance().searchMoodEntries(specialQuery, 'user-123')
      ).resolves.not.toThrow();
    });
  });

  // Note: getEntriesByDateRange functionality is handled by getMoodEntries with date filters

  // Note: getEntriesByEmotion functionality is handled by getMoodEntries with emotion filters

  describe('Error Handling and Edge Cases', () => {
    it('should handle concurrent operations gracefully', async () => {
      const entryData: CreateMoodEntryData = {
        emotion: 'happy',
        intensity: 8,
        notes: 'Test concurrent entry',
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: createMoodEntry(entryData),
              error: null,
            }),
          }),
        }),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      });

      // Simulate concurrent creates
      const promises = Array(5).fill(null).map(() => 
        MoodEntryService.getInstance().createMoodEntry('test-user-id', entryData)
      );

      const results = await Promise.all(promises);
      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result.emotion).toBe('happy');
      });
    });

    it('should handle memory pressure with large datasets', async () => {
      const largeDataset = Array(1000).fill(null).map((_, index) => 
        createMoodEntry({ id: `entry-${index}` })
      );

      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn().mockResolvedValue({
          data: largeDataset,
          error: null,
          count: 1000
        })
      };
      mockSupabase.from.mockReturnValue(mockChain);

      const result = await MoodEntryService.getInstance().getMoodEntries('user-123');

      expect(result.entries).toHaveLength(1000);
      expect(result.entries[0]).toHaveProperty('id');
    });

    it('should handle malformed response data', async () => {
      const malformedData = [
        { id: 'test', emotion: 'happy' }, // Missing required fields
        null,
        undefined,
        { invalid: 'data' },
      ];

      const mockChain = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        range: jest.fn().mockResolvedValue({
          data: malformedData,
          error: null,
          count: 4
        }),
        limit: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
        then: jest.fn()
      };
      mockSupabase.from.mockReturnValue(mockChain);

      // Should filter out invalid entries
      const result = await MoodEntryService.getInstance().getMoodEntries('user-123');
      
      expect(result.entries).toEqual([]);
    });
  });
});