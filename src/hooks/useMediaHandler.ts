/**
 * Custom hook for handling media operations (file uploads, audio recording, media playback)
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { handleError, useLoadingState } from '../lib/utils'
import { handleAsyncError, AppError, ErrorType } from '../utils/errorHandling'

interface MediaFile {
  id: string
  name: string
  url: string
  type: 'photo' | 'voice'
  size?: number
  duration?: number
}

interface UseMediaHandlerOptions {
  maxFileSize?: number // in bytes
  allowedImageTypes?: string[]
  allowedAudioTypes?: string[]
  maxFiles?: number
}

interface AudioRecordingState {
  isRecording: boolean
  isPaused: boolean
  duration: number
  audioBlob: Blob | null
}

interface AudioPlaybackState {
  isPlaying: boolean
  currentTime: number
  duration: number
  volume: number
}

/**
 * Custom hook for handling media operations including file uploads, audio recording,
 * and media file management with validation and error handling.
 * 
 * @returns Object containing media handling state and operations
 * 
 * @example
 * ```typescript
 * const {
 *   uploadFile,
 *   startRecording,
 *   stopRecording,
 *   isRecording,
 *   uploadProgress
 * } = useMediaHandler()
 * 
 * // Upload a file
 * const result = await uploadFile(file, 'photos')
 * if (result.success) {
 *   console.log('File uploaded:', result.url)
 * }
 * ```
 */
export const useMediaHandler = (options: UseMediaHandlerOptions = {}) => {
  const {
    maxFileSize = 10 * 1024 * 1024, // 10MB default
    allowedImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    allowedAudioTypes = ['audio/mp3', 'audio/wav', 'audio/m4a', 'audio/webm'],
    maxFiles = 10
  } = options

  const { user } = useAuth()
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([])
  const { loading: uploading, setLoading: setUploading } = useLoadingState()
  const { loading: fetchingMedia, setLoading: setFetchingMedia } = useLoadingState()
  
  // Audio recording state
  const [audioRecording, setAudioRecording] = useState<AudioRecordingState>({
    isRecording: false,
    isPaused: false,
    duration: 0,
    audioBlob: null
  })
  
  // Audio playback state
  const [audioPlayback, setAudioPlayback] = useState<AudioPlaybackState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 1
  })

  // Refs for media handling
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const audioElementRef = useRef<HTMLAudioElement | null>(null)
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null)
  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null)

  /**
   * Validates a file based on type, size, and format constraints.
   * 
   * @param file - The file to validate
   * @param type - The expected file type ('image' or 'audio')
   * @returns Object with validation result and error message if invalid
   */
  const validateFile = useCallback((file: File, type: 'image' | 'audio'): string | null => {
    if (file.size > maxFileSize) {
      return `File size must be less than ${Math.round(maxFileSize / 1024 / 1024)}MB`
    }

    const allowedTypes = type === 'image' ? allowedImageTypes : allowedAudioTypes
    if (!allowedTypes.includes(file.type)) {
      return `File type ${file.type} is not supported`
    }

    if (mediaFiles.length >= maxFiles) {
      return `Maximum ${maxFiles} files allowed`
    }

    return null
  }, [maxFileSize, allowedImageTypes, allowedAudioTypes, maxFiles, mediaFiles.length])

  /**
   * Uploads a file to the specified Supabase storage bucket with progress tracking.
   * 
   * @param file - The file to upload
   * @param bucket - The storage bucket name
   * @param onProgress - Optional callback for upload progress updates
   * @returns Object with success status, file URL, and error message if any
   */
  const uploadFile = useCallback(async (file: File, bucket: string): Promise<MediaFile | null> => {
    if (!user) {
      throw new Error('User not authenticated')
    }

    try {
      setUploading(true)
      
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}/${Date.now()}.${fileExt}`
      
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file)

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(fileName)

      const mediaFile: MediaFile = {
        id: data.path,
        name: file.name,
        url: publicUrl,
        type: bucket === 'photos' ? 'photo' : 'voice',
        size: file.size
      }

      setMediaFiles(prev => [...prev, mediaFile])
      return mediaFile
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to upload file',
        showToast: true,
        logError: true
      })
      return null
    } finally {
      setUploading(false)
    }
  }, [user, setUploading])

  // Handle file selection
  const handleFileSelect = useCallback(async (files: FileList, type: 'image' | 'audio') => {
    const bucket = type === 'image' ? 'photos' : 'voice-notes'
    const uploadPromises: Promise<MediaFile | null>[] = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const validationError = validateFile(file, type)
      
      if (validationError) {
        handleError(new Error(validationError), {
          customMessage: 'File validation failed',
          showToast: true,
          logError: false
        })
        continue
      }

      uploadPromises.push(uploadFile(file, bucket))
    }

    const results = await Promise.all(uploadPromises)
    return results.filter(Boolean) as MediaFile[]
  }, [validateFile, uploadFile])

  /**
   * Removes a media file from storage and updates the local state.
   * 
   * @param mediaFile - The media file to remove
   */
  const removeMediaFile = useCallback(async (mediaFile: MediaFile) => {
    try {
      const bucket = mediaFile.type === 'photo' ? 'photos' : 'voice-notes'
      const { error } = await supabase.storage
        .from(bucket)
        .remove([mediaFile.id])

      if (error) throw error

      setMediaFiles(prev => prev.filter(file => file.id !== mediaFile.id))
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to remove file',
        showToast: true,
        logError: true
      })
    }
  }, [])

  /**
   * Fetches all media files (photos and voice notes) for a specific mood entry.
   * 
   * @param entryId - The ID of the mood entry to fetch media for
   */
  const fetchMediaFiles = useCallback(async (entryId: string) => {
    if (!user) return

    try {
      setFetchingMedia(true)
      
      const { data: photos, error: photosError } = await supabase.storage
        .from('photos')
        .list(`${user.id}/${entryId}`)

      const { data: voiceNotes, error: voiceError } = await supabase.storage
        .from('voice-notes')
        .list(`${user.id}/${entryId}`)

      if (photosError) throw photosError
      if (voiceError) throw voiceError

      const mediaFiles: MediaFile[] = []

      // Process photos
      if (photos) {
        for (const photo of photos) {
          const { data: { publicUrl } } = supabase.storage
            .from('photos')
            .getPublicUrl(`${user.id}/${entryId}/${photo.name}`)

          mediaFiles.push({
            id: `${user.id}/${entryId}/${photo.name}`,
            name: photo.name,
            url: publicUrl,
            type: 'photo',
            size: photo.metadata?.size
          })
        }
      }

      // Process voice notes
      if (voiceNotes) {
        for (const voiceNote of voiceNotes) {
          const { data: { publicUrl } } = supabase.storage
            .from('voice-notes')
            .getPublicUrl(`${user.id}/${entryId}/${voiceNote.name}`)

          mediaFiles.push({
            id: `${user.id}/${entryId}/${voiceNote.name}`,
            name: voiceNote.name,
            url: publicUrl,
            type: 'voice',
            size: voiceNote.metadata?.size
          })
        }
      }

      setMediaFiles(mediaFiles)
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to fetch media files',
        showToast: true,
        logError: true
      })
    } finally {
      setFetchingMedia(false)
    }
  }, [user, setFetchingMedia])

  /**
   * Starts audio recording using the Web Audio API.
   * Requests microphone permission and initializes recording state.
   * 
   * @returns Object with success status and error message if any
   */
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        setAudioRecording(prev => ({ ...prev, audioBlob, isRecording: false }))
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start()
      setAudioRecording(prev => ({ ...prev, isRecording: true, duration: 0 }))

      // Start timer
      recordingTimerRef.current = setInterval(() => {
        setAudioRecording(prev => ({ ...prev, duration: prev.duration + 1 }))
      }, 1000)
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to start recording',
        showToast: true,
        logError: true
      })
    }
  }, [])

  /**
   * Stops the current audio recording and returns the recorded audio as a Blob.
   * 
   * @returns Promise resolving to object with success status, audio blob, and error message if any
   */
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && audioRecording.isRecording) {
      mediaRecorderRef.current.stop()
      
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current)
        recordingTimerRef.current = null
      }
    }
  }, [audioRecording.isRecording])

  /**
   * Saves the currently recorded audio to storage.
   * 
   * @returns Promise resolving to the saved media file or null if failed
   */
  const saveRecording = useCallback(async (): Promise<MediaFile | null> => {
    if (!audioRecording.audioBlob || !user) return null

    try {
      const fileName = `recording_${Date.now()}.webm`
      const file = new File([audioRecording.audioBlob], fileName, { type: 'audio/webm' })
      
      const mediaFile = await uploadFile(file, 'voice-notes')
      
      // Clear recording state
      setAudioRecording({
        isRecording: false,
        isPaused: false,
        duration: 0,
        audioBlob: null
      })
      
      return mediaFile
    } catch (error) {
      handleError(error, {
        customMessage: 'Failed to save recording',
        showToast: true,
        logError: true
      })
      return null
    }
  }, [audioRecording.audioBlob, user, uploadFile])

  /**
   * Plays an audio file from the given URL with playback state tracking.
   * 
   * @param url - The URL of the audio file to play
   */
  const playAudio = useCallback((url: string) => {
    if (audioElementRef.current) {
      audioElementRef.current.pause()
    }

    const audio = new Audio(url)
    audioElementRef.current = audio

    audio.onloadedmetadata = () => {
      setAudioPlayback(prev => ({ ...prev, duration: audio.duration }))
    }

    audio.onplay = () => {
      setAudioPlayback(prev => ({ ...prev, isPlaying: true }))
      
      // Start playback timer
      playbackTimerRef.current = setInterval(() => {
        if (audio.currentTime >= audio.duration) {
          setAudioPlayback(prev => ({ ...prev, isPlaying: false, currentTime: 0 }))
          if (playbackTimerRef.current) {
            clearInterval(playbackTimerRef.current)
            playbackTimerRef.current = null
          }
        } else {
          setAudioPlayback(prev => ({ ...prev, currentTime: audio.currentTime }))
        }
      }, 100)
    }

    audio.onpause = () => {
      setAudioPlayback(prev => ({ ...prev, isPlaying: false }))
      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current)
        playbackTimerRef.current = null
      }
    }

    audio.onended = () => {
      setAudioPlayback(prev => ({ ...prev, isPlaying: false, currentTime: 0 }))
      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current)
        playbackTimerRef.current = null
      }
    }

    audio.play().catch(error => {
      handleError(error, {
        customMessage: 'Failed to play audio',
        showToast: true,
        logError: true
      })
    })
  }, [])

  /**
   * Pauses the currently playing audio.
   */
  const pauseAudio = useCallback(() => {
    if (audioElementRef.current) {
      audioElementRef.current.pause()
    }
  }, [])

  /**
   * Sets the volume level for audio playback.
   * 
   * @param volume - Volume level between 0 (muted) and 1 (maximum)
   */
  const setVolume = useCallback((volume: number) => {
    if (audioElementRef.current) {
      audioElementRef.current.volume = Math.max(0, Math.min(1, volume))
      setAudioPlayback(prev => ({ ...prev, volume }))
    }
  }, [])

  /**
   * Seeks to a specific position in the currently playing audio.
   * 
   * @param time - The time position in seconds to seek to
   */
  const seekAudio = useCallback((time: number) => {
    if (audioElementRef.current) {
      audioElementRef.current.currentTime = Math.max(0, Math.min(audioElementRef.current.duration, time))
      setAudioPlayback(prev => ({ ...prev, currentTime: time }))
    }
  }, [])

  /**
   * Clears all media files from the local state without removing them from storage.
   */
  const clearMediaFiles = useCallback(() => {
    setMediaFiles([])
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current)
      }
      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current)
      }
      if (audioElementRef.current) {
        audioElementRef.current.pause()
      }
    }
  }, [])

  return {
    // Media files state
    mediaFiles,
    uploading,
    fetchingMedia,
    
    // Audio recording state
    audioRecording,
    
    // Audio playback state
    audioPlayback,
    
    // File operations
    handleFileSelect,
    removeMediaFile,
    fetchMediaFiles,
    clearMediaFiles,
    
    // Audio recording operations
    startRecording,
    stopRecording,
    saveRecording,
    
    // Audio playback operations
    playAudio,
    pauseAudio,
    setVolume,
    seekAudio
  }
}