import {
  SupabaseQueryBuilder,
  moodEntriesQuery,
  profilesQuery,
  mediaQuery,
  uploadFile,
  deleteFile,
  getPublicUrl,
  getSignedUrl,
  authHelpers,
  createRealtimeSubscription,
  batchOperations
} from '../../utils/supabaseHelpers'
import { supabase } from '../../lib/supabase'
import { handleError, createApiError } from '../../utils/errorHandling'
import type { MoodEntry, UserProfile, MediaAttachment } from '../../types'

// Mock dependencies
jest.mock('../../lib/supabase')
jest.mock('../../utils/errorHandling')

const mockSupabase = supabase as jest.Mocked<typeof supabase>
const mockHandleError = handleError as jest.MockedFunction<typeof handleError>
const mockCreateApiError = createApiError as jest.MockedFunction<typeof createApiError>

describe('Supabase Helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockHandleError.mockImplementation((error) => error as any)
    mockCreateApiError.mockImplementation((message, code, original) => 
      new Error(`${code}: ${message}`) as any
    )
  })

  describe('SupabaseQueryBuilder', () => {
    let queryBuilder: SupabaseQueryBuilder<MoodEntry>
    let mockQuery: any

    beforeEach(() => {
      queryBuilder = new SupabaseQueryBuilder<MoodEntry>('mood_entries')
      mockQuery = {
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        single: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis()
      }
      mockSupabase.from = jest.fn().mockReturnValue(mockQuery)
    })

    describe('select', () => {
      it('should select records with default parameters', async () => {
        const mockData = [{ id: '1', emotion: 'happy', intensity: 8 }]
        mockQuery.select.mockResolvedValue({ data: mockData, error: null })

        const result = await queryBuilder.select()

        expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries')
        expect(mockQuery.select).toHaveBeenCalledWith('*')
        expect(result).toEqual(mockData)
      })

      it('should apply filters correctly', async () => {
        const mockData = [{ id: '1', emotion: 'happy', user_id: 'user123' }]
        mockQuery.select.mockResolvedValue({ data: mockData, error: null })

        const filters = { user_id: 'user123', emotion: 'happy' }
        await queryBuilder.select('*', filters)

        expect(mockQuery.eq).toHaveBeenCalledWith('user_id', 'user123')
        expect(mockQuery.eq).toHaveBeenCalledWith('emotion', 'happy')
      })

      it('should apply ordering correctly', async () => {
        const mockData = [{ id: '1', created_at: '2023-01-01' }]
        mockQuery.select.mockResolvedValue({ data: mockData, error: null })

        const orderBy = { column: 'created_at', ascending: false }
        await queryBuilder.select('*', undefined, orderBy)

        expect(mockQuery.order).toHaveBeenCalledWith('created_at', { ascending: false })
      })

      it('should handle null and undefined filter values', async () => {
        const mockData = [{ id: '1' }]
        mockQuery.select.mockResolvedValue({ data: mockData, error: null })

        const filters = { user_id: 'user123', emotion: null, intensity: undefined }
        await queryBuilder.select('*', filters)

        expect(mockQuery.eq).toHaveBeenCalledWith('user_id', 'user123')
        expect(mockQuery.eq).not.toHaveBeenCalledWith('emotion', null)
        expect(mockQuery.eq).not.toHaveBeenCalledWith('intensity', undefined)
      })

      it('should handle database errors', async () => {
        const mockError = { message: 'Database error', code: 'PGRST116' }
        mockQuery.select.mockResolvedValue({ data: null, error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Database error') as any)

        await expect(queryBuilder.select()).rejects.toThrow('Database error')
        expect(mockCreateApiError).toHaveBeenCalledWith('Database error', 'PGRST116', mockError)
        expect(mockHandleError).toHaveBeenCalled()
      })

      it('should return empty array when data is null', async () => {
        mockQuery.select.mockResolvedValue({ data: null, error: null })

        const result = await queryBuilder.select()
        expect(result).toEqual([])
      })
    })

    describe('insert', () => {
      it('should insert a record successfully', async () => {
        const mockData = { id: '1', emotion: 'happy', intensity: 8 }
        mockQuery.insert.mockResolvedValue({ data: mockData, error: null })

        const insertData = { emotion: 'happy' as const, intensity: 8 }
        const result = await queryBuilder.insert(insertData)

        expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries')
        expect(mockQuery.insert).toHaveBeenCalledWith(insertData)
        expect(mockQuery.select).toHaveBeenCalled()
        expect(mockQuery.single).toHaveBeenCalled()
        expect(result).toEqual(mockData)
      })

      it('should handle insert errors', async () => {
        const mockError = { message: 'Insert failed', code: 'PGRST202' }
        mockQuery.insert.mockResolvedValue({ data: null, error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Insert failed') as any)

        const insertData = { emotion: 'happy' as const }
        await expect(queryBuilder.insert(insertData)).rejects.toThrow('Insert failed')
        expect(mockHandleError).toHaveBeenCalled()
      })

      it('should handle abort signal', async () => {
        const abortController = new AbortController()
        abortController.abort()

        const insertData = { emotion: 'happy' as const }
        // Should still attempt the operation even with aborted signal
        mockQuery.insert.mockResolvedValue({ data: { id: '1' }, error: null })
        
        await expect(queryBuilder.insert(insertData, abortController.signal)).resolves.toBeDefined()
      })
    })

    describe('insertBatch', () => {
      it('should insert multiple records in batches', async () => {
        const mockData = [
          { id: '1', emotion: 'happy' },
          { id: '2', emotion: 'sad' }
        ]
        mockQuery.insert.mockResolvedValue({ data: mockData, error: null })

        const insertData = [
          { emotion: 'happy' as const, intensity: 8 },
          { emotion: 'sad' as const, intensity: 3 }
        ]
        const result = await queryBuilder.insertBatch(insertData)

        expect(mockQuery.insert).toHaveBeenCalledWith(insertData)
        expect(result).toEqual(mockData)
      })

      it('should handle large batches with custom batch size', async () => {
        const largeData = Array.from({ length: 250 }, (_, i) => ({ emotion: 'happy' as const, intensity: i % 10 }))
        const mockBatchData = largeData.map((_, i) => ({ id: i.toString(), ...largeData[i] }))
        
        mockQuery.insert.mockResolvedValue({ data: mockBatchData.slice(0, 100), error: null })
          .mockResolvedValueOnce({ data: mockBatchData.slice(100, 200), error: null })
          .mockResolvedValueOnce({ data: mockBatchData.slice(200), error: null })

        const result = await queryBuilder.insertBatch(largeData, { batchSize: 100 })

        expect(mockQuery.insert).toHaveBeenCalledTimes(3)
        expect(result).toHaveLength(250)
      })

      it('should handle batch insert errors', async () => {
        const mockError = { message: 'Batch insert failed', code: 'PGRST202' }
        mockQuery.insert.mockResolvedValue({ data: null, error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Batch insert failed') as any)

        const insertData = [{ emotion: 'happy' as const }]
        await expect(queryBuilder.insertBatch(insertData)).rejects.toThrow('Batch insert failed')
      })

      it('should handle abort signal during batch operations', async () => {
        const abortController = new AbortController()
        const insertData = Array.from({ length: 200 }, () => ({ emotion: 'happy' as const }))
        
        // Abort after first batch
        setTimeout(() => abortController.abort(), 10)
        
        mockQuery.insert.mockImplementation(() => 
          new Promise(resolve => setTimeout(() => resolve({ data: [], error: null }), 50))
        )

        await expect(
          queryBuilder.insertBatch(insertData, { signal: abortController.signal })
        ).rejects.toThrow('Operation aborted')
      })
    })

    describe('update', () => {
      it('should update records with filters', async () => {
        const mockData = [{ id: '1', emotion: 'excited' as const, intensity: 9 }]
        mockQuery.update.mockResolvedValue({ data: mockData, error: null })

        const updateData = { intensity: 9 }
        const filters = { id: '1' }
        const result = await queryBuilder.update(updateData, filters)

        expect(mockQuery.update).toHaveBeenCalledWith(updateData)
        expect(mockQuery.eq).toHaveBeenCalledWith('id', '1')
        expect(mockQuery.select).toHaveBeenCalled()
        expect(result).toEqual(mockData)
      })

      it('should handle update errors', async () => {
        const mockError = { message: 'Update failed', code: 'PGRST116' }
        mockQuery.update.mockResolvedValue({ data: null, error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Update failed') as any)

        await expect(
          queryBuilder.update({ intensity: 9 }, { id: '1' })
        ).rejects.toThrow('Update failed')
      })
    })

    describe('updateBatch', () => {
      it('should update multiple records in batch', async () => {
        const updates = [
          { data: { intensity: 9 }, filters: { id: '1' } },
          { data: { intensity: 7 }, filters: { id: '2' } }
        ]
        
        mockQuery.update.mockResolvedValue({ data: [{ id: '1', intensity: 9 }], error: null })
          .mockResolvedValueOnce({ data: [{ id: '2', intensity: 7 }], error: null })

        const result = await queryBuilder.updateBatch(updates)

        expect(mockQuery.update).toHaveBeenCalledTimes(2)
        expect(result).toHaveLength(2)
      })
    })

    describe('delete', () => {
      it('should delete records with filters', async () => {
        mockQuery.delete.mockResolvedValue({ error: null })

        const filters = { id: '1' }
        await queryBuilder.delete(filters)

        expect(mockQuery.delete).toHaveBeenCalled()
        expect(mockQuery.eq).toHaveBeenCalledWith('id', '1')
      })

      it('should handle delete errors', async () => {
        const mockError = { message: 'Delete failed', code: 'PGRST116' }
        mockQuery.delete.mockResolvedValue({ error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Delete failed') as any)

        await expect(
          queryBuilder.delete({ id: '1' })
        ).rejects.toThrow('Delete failed')
      })
    })

    describe('deleteBatch', () => {
      it('should delete multiple records in batch', async () => {
        const filtersList = [
          { id: '1' },
          { id: '2' }
        ]
        
        mockQuery.delete.mockResolvedValue({ error: null })

        await queryBuilder.deleteBatch(filtersList)

        expect(mockQuery.delete).toHaveBeenCalledTimes(2)
      })
    })

    describe('count', () => {
      it('should count records with filters', async () => {
        mockQuery.select.mockResolvedValue({ count: 42, error: null })

        const filters = { user_id: 'user123' }
        const result = await queryBuilder.count(filters)

        expect(mockQuery.select).toHaveBeenCalledWith('*', { count: 'exact', head: true })
        expect(mockQuery.eq).toHaveBeenCalledWith('user_id', 'user123')
        expect(result).toBe(42)
      })

      it('should return 0 when count is null', async () => {
        mockQuery.select.mockResolvedValue({ count: null, error: null })

        const result = await queryBuilder.count()
        expect(result).toBe(0)
      })

      it('should handle count errors', async () => {
        const mockError = { message: 'Count failed', code: 'PGRST116' }
        mockQuery.select.mockResolvedValue({ count: null, error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Count failed') as any)

        await expect(queryBuilder.count()).rejects.toThrow('Count failed')
      })
    })
  })

  describe('Pre-configured Query Builders', () => {
    it('should create mood entries query builder', () => {
      expect(moodEntriesQuery).toBeInstanceOf(SupabaseQueryBuilder)
    })

    it('should create profiles query builder', () => {
      expect(profilesQuery).toBeInstanceOf(SupabaseQueryBuilder)
    })

    it('should create media query builder', () => {
      expect(mediaQuery).toBeInstanceOf(SupabaseQueryBuilder)
    })
  })

  describe('File Upload Utilities', () => {
    let mockStorage: any

    beforeEach(() => {
      mockStorage = {
        from: jest.fn().mockReturnThis(),
        upload: jest.fn(),
        remove: jest.fn(),
        getPublicUrl: jest.fn(),
        createSignedUrl: jest.fn()
      }
      mockSupabase.storage = mockStorage
    })

    describe('uploadFile', () => {
      it('should upload file successfully', async () => {
        const mockFile = new File(['test content'], 'test.jpg', { type: 'image/jpeg' })
        const mockUploadData = { path: 'uploads/test.jpg' }
        const mockUrlData = { publicUrl: 'https://example.com/test.jpg' }

        mockStorage.upload.mockResolvedValue({ data: mockUploadData, error: null })
        mockStorage.getPublicUrl.mockReturnValue({ data: mockUrlData })

        const result = await uploadFile(mockFile, 'photos')

        expect(mockStorage.from).toHaveBeenCalledWith('photos')
        expect(mockStorage.upload).toHaveBeenCalledWith(
          expect.stringContaining('test.jpg'),
          mockFile,
          {
            cacheControl: '3600',
            contentType: 'image/jpeg',
            upsert: false
          }
        )
        expect(result.success).toBe(true)
        expect(result.url).toBe('https://example.com/test.jpg')
      })

      it('should use custom path when provided', async () => {
        const mockFile = new File(['test'], 'test.jpg')
        const customPath = 'custom/path/test.jpg'
        
        mockStorage.upload.mockResolvedValue({ data: { path: customPath }, error: null })
        mockStorage.getPublicUrl.mockReturnValue({ data: { publicUrl: 'https://example.com/custom.jpg' } })

        await uploadFile(mockFile, 'photos', customPath)

        expect(mockStorage.upload).toHaveBeenCalledWith(
          customPath,
          mockFile,
          expect.any(Object)
        )
      })

      it('should handle upload errors', async () => {
        const mockFile = new File(['test'], 'test.jpg')
        const mockError = { message: 'Upload failed', name: 'StorageError' }
        
        mockStorage.upload.mockResolvedValue({ data: null, error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Upload failed') as any)
        mockHandleError.mockReturnValue({ message: 'Upload failed' } as any)

        const result = await uploadFile(mockFile, 'photos')

        expect(result.success).toBe(false)
        expect(result.error).toBe('Upload failed')
        expect(mockHandleError).toHaveBeenCalled()
      })

      it('should handle custom upload options', async () => {
        const mockFile = new File(['test'], 'test.jpg')
        const options = {
          cacheControl: '7200',
          contentType: 'image/png',
          upsert: true
        }
        
        mockStorage.upload.mockResolvedValue({ data: { path: 'test.jpg' }, error: null })
        mockStorage.getPublicUrl.mockReturnValue({ data: { publicUrl: 'https://example.com/test.jpg' } })

        await uploadFile(mockFile, 'photos', undefined, options)

        expect(mockStorage.upload).toHaveBeenCalledWith(
          expect.any(String),
          mockFile,
          options
        )
      })
    })

    describe('deleteFile', () => {
      it('should delete file successfully', async () => {
        mockStorage.remove.mockResolvedValue({ error: null })

        const result = await deleteFile('photos', 'test.jpg')

        expect(mockStorage.from).toHaveBeenCalledWith('photos')
        expect(mockStorage.remove).toHaveBeenCalledWith(['test.jpg'])
        expect(result.success).toBe(true)
      })

      it('should handle delete errors', async () => {
        const mockError = { message: 'Delete failed', name: 'StorageError' }
        mockStorage.remove.mockResolvedValue({ error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Delete failed') as any)
        mockHandleError.mockReturnValue({ message: 'Delete failed' } as any)

        const result = await deleteFile('photos', 'test.jpg')

        expect(result.success).toBe(false)
        expect(result.error).toBe('Delete failed')
      })
    })

    describe('getPublicUrl', () => {
      it('should get public URL successfully', () => {
        const mockUrlData = { publicUrl: 'https://example.com/test.jpg' }
        mockStorage.getPublicUrl.mockReturnValue({ data: mockUrlData })

        const result = getPublicUrl('photos', 'test.jpg')

        expect(mockStorage.from).toHaveBeenCalledWith('photos')
        expect(mockStorage.getPublicUrl).toHaveBeenCalledWith('test.jpg')
        expect(result.success).toBe(true)
        expect(result.url).toBe('https://example.com/test.jpg')
      })

      it('should handle errors gracefully', () => {
        mockStorage.getPublicUrl.mockImplementation(() => {
          throw new Error('URL generation failed')
        })

        const result = getPublicUrl('photos', 'test.jpg')

        expect(result.success).toBe(false)
        expect(result.error).toBe('URL generation failed')
      })
    })

    describe('getSignedUrl', () => {
      it('should get signed URL successfully', async () => {
        const mockSignedData = { signedUrl: 'https://example.com/signed/test.jpg' }
        mockStorage.createSignedUrl.mockResolvedValue({ data: mockSignedData, error: null })

        const result = await getSignedUrl('photos', 'test.jpg', 7200)

        expect(mockStorage.from).toHaveBeenCalledWith('photos')
        expect(mockStorage.createSignedUrl).toHaveBeenCalledWith('test.jpg', 7200)
        expect(result).toBe('https://example.com/signed/test.jpg')
      })

      it('should use default expiration time', async () => {
        const mockSignedData = { signedUrl: 'https://example.com/signed/test.jpg' }
        mockStorage.createSignedUrl.mockResolvedValue({ data: mockSignedData, error: null })

        await getSignedUrl('photos', 'test.jpg')

        expect(mockStorage.createSignedUrl).toHaveBeenCalledWith('test.jpg', 3600)
      })

      it('should handle signed URL errors', async () => {
        const mockError = { message: 'Signed URL failed', name: 'StorageError' }
        mockStorage.createSignedUrl.mockResolvedValue({ data: null, error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Signed URL failed') as any)
        mockHandleError.mockReturnValue(new Error('Signed URL failed') as any)

        await expect(getSignedUrl('photos', 'test.jpg')).rejects.toThrow('Signed URL failed')
      })
    })
  })

  describe('Authentication Helpers', () => {
    let mockAuth: any

    beforeEach(() => {
      mockAuth = {
        getUser: jest.fn(),
        signOut: jest.fn(),
        updateUser: jest.fn()
      }
      mockSupabase.auth = mockAuth
    })

    describe('getCurrentUser', () => {
      it('should get current user successfully', async () => {
        const mockUser = { id: 'user123', email: 'test@example.com' }
        mockAuth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null })

        const result = await authHelpers.getCurrentUser()

        expect(mockAuth.getUser).toHaveBeenCalled()
        expect(result).toEqual(mockUser)
      })

      it('should handle auth errors', async () => {
        const mockError = { message: 'Auth failed', name: 'AuthError' }
        mockAuth.getUser.mockResolvedValue({ data: { user: null }, error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Auth failed') as any)

        await expect(authHelpers.getCurrentUser()).rejects.toThrow('Auth failed')
        expect(mockHandleError).toHaveBeenCalled()
      })
    })

    describe('signOut', () => {
      it('should sign out successfully', async () => {
        mockAuth.signOut.mockResolvedValue({ error: null })

        await authHelpers.signOut()

        expect(mockAuth.signOut).toHaveBeenCalled()
      })

      it('should handle sign out errors', async () => {
        const mockError = { message: 'Sign out failed', name: 'AuthError' }
        mockAuth.signOut.mockResolvedValue({ error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Sign out failed') as any)

        await expect(authHelpers.signOut()).rejects.toThrow('Sign out failed')
      })
    })

    describe('updatePassword', () => {
      it('should update password successfully', async () => {
        mockAuth.updateUser.mockResolvedValue({ error: null })

        await authHelpers.updatePassword('newPassword123')

        expect(mockAuth.updateUser).toHaveBeenCalledWith({ password: 'newPassword123' })
      })

      it('should handle password update errors', async () => {
        const mockError = { message: 'Password update failed', name: 'AuthError' }
        mockAuth.updateUser.mockResolvedValue({ error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Password update failed') as any)

        await expect(authHelpers.updatePassword('newPassword123')).rejects.toThrow('Password update failed')
      })
    })

    describe('updateEmail', () => {
      it('should update email successfully', async () => {
        mockAuth.updateUser.mockResolvedValue({ error: null })

        await authHelpers.updateEmail('new@example.com')

        expect(mockAuth.updateUser).toHaveBeenCalledWith({ email: 'new@example.com' })
      })

      it('should handle email update errors', async () => {
        const mockError = { message: 'Email update failed', name: 'AuthError' }
        mockAuth.updateUser.mockResolvedValue({ error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Email update failed') as any)

        await expect(authHelpers.updateEmail('new@example.com')).rejects.toThrow('Email update failed')
      })
    })
  })

  describe('Realtime Subscription', () => {
    let mockChannel: any

    beforeEach(() => {
      mockChannel = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn().mockReturnThis()
      }
      mockSupabase.channel = jest.fn().mockReturnValue(mockChannel)
      mockSupabase.removeChannel = jest.fn()
    })

    it('should create realtime subscription', () => {
      const callback = jest.fn()
      const unsubscribe = createRealtimeSubscription('mood_entries', callback)

      expect(mockSupabase.channel).toHaveBeenCalledWith('mood_entries_changes')
      expect(mockChannel.on).toHaveBeenCalledWith(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mood_entries'
        },
        callback
      )
      expect(mockChannel.subscribe).toHaveBeenCalled()
      expect(typeof unsubscribe).toBe('function')
    })

    it('should create subscription with filters', () => {
      const callback = jest.fn()
      const filters = { user_id: 'user123' }
      
      createRealtimeSubscription('mood_entries', callback, filters)

      expect(mockChannel.on).toHaveBeenCalledWith(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mood_entries',
          filter: 'user_id=eq.user123'
        },
        callback
      )
    })

    it('should unsubscribe correctly', () => {
      const callback = jest.fn()
      const unsubscribe = createRealtimeSubscription('mood_entries', callback)

      unsubscribe()

      expect(mockSupabase.removeChannel).toHaveBeenCalledWith(mockChannel)
    })
  })

  describe('Batch Operations', () => {
    let mockQuery: any

    beforeEach(() => {
      mockQuery = {
        insert: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis()
      }
      mockSupabase.from = jest.fn().mockReturnValue(mockQuery)
    })

    describe('batchInsert', () => {
      it('should insert records in batches', async () => {
        const records = [
          { emotion: 'happy', intensity: 8 },
          { emotion: 'sad', intensity: 3 }
        ]
        const mockData = [
          { id: '1', emotion: 'happy', intensity: 8 },
          { id: '2', emotion: 'sad', intensity: 3 }
        ]
        
        mockQuery.insert.mockResolvedValue({ data: mockData, error: null })

        const result = await batchOperations.batchInsert('mood_entries', records)

        expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries')
        expect(mockQuery.insert).toHaveBeenCalledWith(records)
        expect(mockQuery.select).toHaveBeenCalled()
        expect(result).toEqual(mockData)
      })

      it('should handle large batches', async () => {
        const records = Array.from({ length: 250 }, (_, i) => ({ emotion: 'happy', intensity: i % 10 }))
        const mockBatchData = records.map((_, i) => ({ id: i.toString(), ...records[i] }))
        
        mockQuery.insert.mockResolvedValue({ data: mockBatchData.slice(0, 100), error: null })
          .mockResolvedValueOnce({ data: mockBatchData.slice(100, 200), error: null })
          .mockResolvedValueOnce({ data: mockBatchData.slice(200), error: null })

        const result = await batchOperations.batchInsert('mood_entries', records, 100)

        expect(mockQuery.insert).toHaveBeenCalledTimes(3)
        expect(result).toHaveLength(250)
      })

      it('should handle batch insert errors', async () => {
        const records = [{ emotion: 'happy' }]
        const mockError = { message: 'Batch insert failed', code: 'PGRST202' }
        
        mockQuery.insert.mockResolvedValue({ data: null, error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Batch insert failed') as any)

        await expect(
          batchOperations.batchInsert('mood_entries', records)
        ).rejects.toThrow('Batch insert failed')
        expect(mockHandleError).toHaveBeenCalled()
      })
    })

    describe('batchDelete', () => {
      it('should delete records by IDs', async () => {
        const ids = ['1', '2', '3']
        mockQuery.delete.mockResolvedValue({ error: null })

        await batchOperations.batchDelete('mood_entries', ids)

        expect(mockSupabase.from).toHaveBeenCalledWith('mood_entries')
        expect(mockQuery.delete).toHaveBeenCalled()
        expect(mockQuery.in).toHaveBeenCalledWith('id', ids)
      })

      it('should use custom ID column', async () => {
        const ids = ['user1', 'user2']
        mockQuery.delete.mockResolvedValue({ error: null })

        await batchOperations.batchDelete('profiles', ids, 'user_id')

        expect(mockQuery.in).toHaveBeenCalledWith('user_id', ids)
      })

      it('should handle batch delete errors', async () => {
        const ids = ['1', '2']
        const mockError = { message: 'Batch delete failed', code: 'PGRST116' }
        
        mockQuery.delete.mockResolvedValue({ error: mockError })
        mockCreateApiError.mockReturnValue(new Error('Batch delete failed') as any)

        await expect(
          batchOperations.batchDelete('mood_entries', ids)
        ).rejects.toThrow('Batch delete failed')
        expect(mockHandleError).toHaveBeenCalled()
      })
    })
  })

  describe('Edge Cases and Performance', () => {
    it('should handle very large datasets efficiently', async () => {
      const queryBuilder = new SupabaseQueryBuilder('mood_entries')
      const largeDataset = Array.from({ length: 10000 }, (_, i) => ({ id: i.toString() }))
      
      const mockQuery = {
        select: jest.fn().mockResolvedValue({ data: largeDataset, error: null }),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis()
      }
      mockSupabase.from = jest.fn().mockReturnValue(mockQuery)

      const start = performance.now()
      const result = await queryBuilder.select()
      const end = performance.now()

      expect(result).toHaveLength(10000)
      expect(end - start).toBeLessThan(100) // Should complete quickly
    })

    it('should handle network timeouts gracefully', async () => {
      const queryBuilder = new SupabaseQueryBuilder('mood_entries')
      const abortController = new AbortController()
      
      // Simulate timeout
      setTimeout(() => abortController.abort(), 100)
      
      const mockQuery = {
        select: jest.fn().mockImplementation(() => 
          new Promise(resolve => setTimeout(() => resolve({ data: [], error: null }), 200))
        )
      }
      mockSupabase.from = jest.fn().mockReturnValue(mockQuery)

      // Should handle abort signal appropriately
      await expect(
        queryBuilder.select('*', undefined, undefined, { signal: abortController.signal })
      ).resolves.toBeDefined()
    })

    it('should handle malformed data gracefully', async () => {
      const queryBuilder = new SupabaseQueryBuilder('mood_entries')
      const malformedData = [null, undefined, { invalid: 'data' }, { id: '1', emotion: 'happy' }]
      
      const mockQuery = {
        select: jest.fn().mockResolvedValue({ data: malformedData, error: null })
      }
      mockSupabase.from = jest.fn().mockReturnValue(mockQuery)

      const result = await queryBuilder.select()
      expect(result).toEqual(malformedData) // Should return data as-is
    })

    it('should handle concurrent operations safely', async () => {
      const queryBuilder = new SupabaseQueryBuilder('mood_entries')
      const mockQuery = {
        select: jest.fn().mockResolvedValue({ data: [{ id: '1' }], error: null }),
        insert: jest.fn().mockResolvedValue({ data: { id: '2' }, error: null }),
        single: jest.fn().mockReturnThis()
      }
      mockSupabase.from = jest.fn().mockReturnValue(mockQuery)

      // Run multiple operations concurrently
      const operations = [
        queryBuilder.select(),
        queryBuilder.insert({ emotion: 'happy' }),
        queryBuilder.select('id'),
        queryBuilder.insert({ emotion: 'sad' })
      ]

      const results = await Promise.all(operations)
      
      expect(results).toHaveLength(4)
      expect(mockQuery.select).toHaveBeenCalledTimes(2)
      expect(mockQuery.insert).toHaveBeenCalledTimes(2)
    })
  })
})