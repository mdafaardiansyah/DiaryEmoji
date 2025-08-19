/**
 * Service layer for media operations
 * Handles file uploads, storage management, and media attachments
 */

import { supabase } from '../lib/supabase'
import { AppError, ErrorType, handleAsyncError } from '../utils/errorHandling'
import type { MediaAttachment, MediaType } from '../types/media'
import { BaseService } from './BaseService'


export interface UploadMediaOptions {
  file: File
  userId: string
  moodEntryId?: string
  mediaType: MediaType
  signal?: AbortSignal
}

export interface MediaUploadResult {
  attachment: MediaAttachment
  publicUrl: string
}

export interface MediaValidationOptions {
  maxSizeBytes?: number
  allowedTypes?: string[]
  maxDurationSeconds?: number // For audio/video
}

/**
 * Service for handling media attachments and file operations
 */
class MediaService extends BaseService {
  private static instance: MediaService

  private constructor() {
    super()
  }

  static getInstance(): MediaService {
    if (!MediaService.instance) {
      MediaService.instance = new MediaService()
    }
    return MediaService.instance
  }
  // Default validation settings
  private static readonly DEFAULT_VALIDATION: MediaValidationOptions = {
    maxSizeBytes: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/mp3', 'audio/wav'],
    maxDurationSeconds: 300 // 5 minutes for audio
  }

  /**
   * Validate media file before upload
   */
  validateMediaFile(
    file: File,
    options: MediaValidationOptions = {}
  ): { isValid: boolean; error?: string } {
    const validation = { ...this.DEFAULT_VALIDATION, ...options }

    // Check file size
    if (validation.maxSizeBytes && file.size > validation.maxSizeBytes) {
      return {
        isValid: false,
        error: `File size exceeds ${Math.round(validation.maxSizeBytes / (1024 * 1024))}MB limit`
      }
    }

    // Check file type
    if (validation.allowedTypes && !validation.allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `File type ${file.type} is not supported`
      }
    }

    return { isValid: true }
  }

  /**
   * Upload media file to Supabase storage
   */
  async uploadMedia(
    options: UploadMediaOptions,
    validationOptions?: MediaValidationOptions
  ): Promise<MediaUploadResult> {
    const { file, userId, moodEntryId, mediaType, signal } = options

    this.validateRequired({ file, userId })

    // Validate file
    const validation = this.validateMediaFile(file, validationOptions)
    if (!validation.isValid) {
      throw new AppError(
        validation.error || 'Invalid file',
        ErrorType.VALIDATION_ERROR,
        undefined,
        400,
        { fileName: file.name, fileType: file.type, fileSize: file.size }
      )
    }

    return await this.executeQuery(
      `upload_media_${userId}_${Date.now()}`,
      async () => {
          // Generate unique file path
          const timestamp = Date.now()
          const randomString = Math.random().toString(36).substring(2, 15)
          const fileExtension = file.name.split('.').pop() || ''
          const fileName = `${timestamp}_${randomString}.${fileExtension}`
          const filePath = `${userId}/${mediaType}/${fileName}`

          // Upload file to storage
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('mood-media')
            .upload(filePath, file, {
              cacheControl: '3600',
              upsert: false
            })

          if (uploadError) {
            throw new AppError(
              `Failed to upload file: ${uploadError.message}`,
              ErrorType.STORAGE_ERROR,
              uploadError.name,
              undefined,
              { originalError: uploadError, filePath, fileName }
            )
          }

          // Get public URL
          const { data: urlData } = supabase.storage
            .from('mood-media')
            .getPublicUrl(filePath)

          // Create media attachment record
          const attachmentData = {
            user_id: userId,
            mood_entry_id: moodEntryId || null,
            file_path: uploadData.path,
            file_name: file.name,
            file_size: file.size,
            mime_type: file.type,
            media_type: mediaType,
            public_url: urlData.publicUrl
          }

          const { data: attachment, error: dbError } = await supabase
            .from('media_attachments')
            .insert(attachmentData)
            .select()
            .single()

          if (dbError) {
            // Clean up uploaded file if database insert fails
            await supabase.storage
              .from('mood-media')
              .remove([uploadData.path])
              .catch(() => {}) // Ignore cleanup errors

            throw new AppError(
              `Failed to create media attachment record: ${dbError.message}`,
              ErrorType.DATABASE_ERROR,
              dbError.code,
              undefined,
              { originalError: dbError, attachmentData }
            )
          }

          return {
            attachment,
            publicUrl: urlData.publicUrl
          }
        },
      { cache: false, signal }
    )
  }

  /**
   * Delete media attachment and associated file
   */
  async deleteMedia(
    attachmentId: string,
    userId: string,
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<void> {
    const { signal } = options

    this.validateRequired({ attachmentId, userId })

    return await this.executeQuery(
      `delete_media_${attachmentId}`,
      async () => {
          // First, get the attachment to find the file path
          const { data: attachment, error: fetchError } = await supabase
            .from('media_attachments')
            .select('file_path')
            .eq('id', attachmentId)
            .eq('user_id', userId)
            .single()

          if (fetchError) {
            throw new AppError(
              `Failed to fetch media attachment: ${fetchError.message}`,
              ErrorType.DATABASE_ERROR,
              fetchError.code,
              undefined,
              { originalError: fetchError, attachmentId, userId }
            )
          }

          // Delete from storage
          const { error: storageError } = await supabase.storage
            .from('mood-media')
            .remove([attachment.file_path])

          if (storageError) {
            console.warn('Failed to delete file from storage:', storageError)
            // Continue with database deletion even if storage deletion fails
          }

          // Delete from database
          const { error: dbError } = await supabase
            .from('media_attachments')
            .delete()
            .eq('id', attachmentId)
            .eq('user_id', userId)

          if (dbError) {
            throw new AppError(
              `Failed to delete media attachment record: ${dbError.message}`,
              ErrorType.DATABASE_ERROR,
              dbError.code,
              undefined,
              { originalError: dbError, attachmentId, userId }
            )
          }

          return true
        },
      { cache: false, signal }
    )
  }

  /**
   * Get signed URL for private media access
   */
  async getSignedUrl(
    filePath: string,
    expiresIn: number = 3600,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<string> {
    const { cache = true, cacheTTL = Math.min(expiresIn * 1000, 3600000), signal } = options

    this.validateRequired({ filePath })

    const cacheKey = `signed_url_${filePath}_${expiresIn}`
    
    return await this.executeQuery(
      cacheKey,
      async () => {
          const { data, error } = await supabase.storage
            .from('mood-media')
            .createSignedUrl(filePath, expiresIn)

          if (error) {
            throw new AppError(
              `Failed to create signed URL: ${error.message}`,
              ErrorType.STORAGE_ERROR,
              error.name,
              undefined,
              { originalError: error, filePath, expiresIn }
            )
          }

          return data.signedUrl
        },
      { cache, cacheTTL, signal }
    )
  }

  /**
   * Get media attachments for a mood entry
   */
  async getMediaAttachments(
    moodEntryId: string,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<MediaAttachment[]> {
    const { cache = true, cacheTTL = 300000, signal } = options // 5 min cache

    this.validateRequired({ moodEntryId })

    const cacheKey = `media_attachments_${moodEntryId}`
    
    return await this.executeQuery(
      cacheKey,
      async () => {
          const { data, error } = await supabase
            .from('media_attachments')
            .select('*')
            .eq('mood_entry_id', moodEntryId)
            .order('created_at', { ascending: true })

          if (error) {
            throw new AppError(
              `Failed to fetch media attachments: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, moodEntryId }
            )
          }

          return data || []
        },
      { cache, cacheTTL, signal }
    )
  }

  /**
   * Update media attachment metadata
   */
  async updateMediaAttachment(
    attachmentId: string,
    userId: string,
    updates: {
      file_name?: string
      description?: string
    },
    options: {
      signal?: AbortSignal
    } = {}
  ): Promise<MediaAttachment> {
    const { signal } = options

    this.validateRequired({ attachmentId, userId, updates })

    return await this.executeQuery(
      `update_media_${attachmentId}`,
      async () => {
          const { data, error } = await supabase
            .from('media_attachments')
            .update(updates)
            .eq('id', attachmentId)
            .eq('user_id', userId)
            .select()
            .single()

          if (error) {
            throw new AppError(
              `Failed to update media attachment: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, attachmentId, userId, updates }
            )
          }

          return data
        },
      { cache: false, signal }
    )
  }

  /**
   * Get storage usage statistics for a user
   */
  async getStorageStats(
    userId: string,
    options: {
      cache?: boolean
      cacheTTL?: number
      signal?: AbortSignal
    } = {}
  ): Promise<{
    totalFiles: number
    totalSizeBytes: number
    mediaTypeBreakdown: Record<MediaType, { count: number; sizeBytes: number }>
  }> {
    const { cache = true, cacheTTL = 600000, signal } = options // 10 min cache

    this.validateRequired({ userId })

    const cacheKey = `storage_stats_${userId}`
    
    return await this.executeQuery(
      cacheKey,
      async () => {
          const { data, error } = await supabase
            .from('media_attachments')
            .select('media_type, file_size')
            .eq('user_id', userId)

          if (error) {
            throw new AppError(
              `Failed to fetch storage statistics: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, userId }
            )
          }

          const stats = {
            totalFiles: data?.length || 0,
            totalSizeBytes: 0,
            mediaTypeBreakdown: {} as Record<MediaType, { count: number; sizeBytes: number }>
          }

          if (data) {
            for (const attachment of data) {
              stats.totalSizeBytes += attachment.file_size || 0
              
              if (!stats.mediaTypeBreakdown[attachment.media_type]) {
                stats.mediaTypeBreakdown[attachment.media_type] = {
                  count: 0,
                  sizeBytes: 0
                }
              }
              
              stats.mediaTypeBreakdown[attachment.media_type].count++
              stats.mediaTypeBreakdown[attachment.media_type].sizeBytes += attachment.file_size || 0
            }
          }

          return stats
        },
      { cache, cacheTTL, signal }
    )
  }

  /**
   * Clean up orphaned media files (files without associated mood entries)
   */
  async cleanupOrphanedMedia(
    userId: string,
    options: {
      dryRun?: boolean
      signal?: AbortSignal
    } = {}
  ): Promise<{ deletedCount: number; freedBytes: number; errors: string[] }> {
    const { dryRun = false, signal } = options

    this.validateRequired({ userId })

    return await this.executeQuery(
      `cleanup_orphaned_${userId}_${Date.now()}`,
      async () => {
          // Find orphaned media attachments
          const { data: orphanedMedia, error } = await supabase
            .from('media_attachments')
            .select('id, file_path, file_size')
            .eq('user_id', userId)
            .is('mood_entry_id', null)
            .lt('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Older than 24 hours

          if (error) {
            throw new AppError(
              `Failed to find orphaned media: ${error.message}`,
              ErrorType.DATABASE_ERROR,
              error.code,
              undefined,
              { originalError: error, userId }
            )
          }

          const result = {
            deletedCount: 0,
            freedBytes: 0,
            errors: [] as string[]
          }

          if (!orphanedMedia || orphanedMedia.length === 0) {
            return result
          }

          if (dryRun) {
            result.deletedCount = orphanedMedia.length
            result.freedBytes = orphanedMedia.reduce((sum, media) => sum + (media.file_size || 0), 0)
            return result
          }

          // Delete orphaned media
          for (const media of orphanedMedia) {
            try {
              await MediaService.getInstance().deleteMedia(media.id, userId, { signal })
              result.deletedCount++
              result.freedBytes += media.file_size || 0
            } catch (error) {
              result.errors.push(`Failed to delete ${media.file_path}: ${error instanceof Error ? error.message : 'Unknown error'}`)
            }
          }

          return result
        },
      { cache: false, signal }
    )
  }
}

export default MediaService