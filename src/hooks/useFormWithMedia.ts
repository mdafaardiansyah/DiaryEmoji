/**
 * Custom hook for handling forms with media attachments (photos and audio)
 * Provides form state management, validation, file handling, and media recording
 */

import { useState, useRef, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { handleAsyncError, AppError, ErrorType } from '../lib/utils'
import { EmotionType, NewMoodEntryForm } from '../types'
import { getEmotionConfig } from '../constants/emotions'

interface UseFormWithMediaOptions {
  initialValues: NewMoodEntryForm
  maxPhotoSize?: number // in bytes
  allowedPhotoTypes?: string[]
  onSuccess?: () => void
  onError?: (error: string) => void
}

interface UseFormWithMediaReturn {
  // Form state
  formData: NewMoodEntryForm
  errors: string
  
  // Photo handling
  selectedPhoto: File | null
  photoPreview: string
  fileInputRef: React.RefObject<HTMLInputElement>
  
  // Audio handling
  isRecording: boolean
  recordedAudio: Blob | null
  
  // Computed values
  currentEmotionConfig: ReturnType<typeof getEmotionConfig>
  sliderStyle: React.CSSProperties
  
  // Form handlers
  handleEmotionSelect: (emotion: EmotionType) => void
  handleIntensityChange: (intensity: number) => void
  handleTextChange: (text: string) => void
  
  // Media handlers
  handlePhotoSelect: (event: React.ChangeEvent<HTMLInputElement>) => void
  removePhoto: () => void
  startRecording: () => Promise<void>
  stopRecording: () => void
  removeAudio: () => void
  
  // Utility functions
  uploadFile: (file: File, bucket: string) => Promise<string>
  validateForm: () => boolean
  resetForm: () => void
  setError: (error: string) => void
  clearErrors: () => void
}

/**
 * Custom hook for managing forms with media attachments.
 * Handles form state, validation, photo uploads, and audio recording.
 * 
 * @param options - Configuration options for the form
 * @returns Object containing form state and handlers
 * 
 * @example
 * ```typescript
 * const {
 *   formData,
 *   errors,
 *   selectedPhoto,
 *   photoPreview,
 *   isRecording,
 *   recordedAudio,
 *   handleEmotionSelect,
 *   handlePhotoSelect,
 *   startRecording,
 *   uploadFile,
 *   validateForm
 * } = useFormWithMedia({
 *   initialValues: {
 *     emotion: 'happy',
 *     intensity: 5,
   *     notes: '',
 *     photo_url: '',
 *     voice_note_url: '',
 *     photos: []
 *   },
 *   maxPhotoSize: 5 * 1024 * 1024, // 5MB
 *   onSuccess: () => navigate('/'),
 *   onError: (error) => console.error(error)
 * })
 * ```
 */
export const useFormWithMedia = ({
  initialValues,
  maxPhotoSize = 5 * 1024 * 1024, // 5MB default
  allowedPhotoTypes = ['image/jpeg', 'image/png', 'image/webp'],
  onSuccess,
  onError
}: UseFormWithMediaOptions): UseFormWithMediaReturn => {
  const { user } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // Form state
  const [formData, setFormData] = useState<NewMoodEntryForm>(initialValues)
  const [errors, setErrors] = useState<string>('')
  
  // Media state
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string>('')
  const [isRecording, setIsRecording] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null)
  
  // Computed values
  const currentEmotionConfig = useMemo(() => 
    getEmotionConfig(formData.emotion), 
    [formData.emotion]
  )
  
  const sliderStyle = useMemo(() => ({
    background: `linear-gradient(to right, ${currentEmotionConfig.color} 0%, ${currentEmotionConfig.color} ${(formData.intensity - 1) * 11.11}%, #e5e7eb ${(formData.intensity - 1) * 11.11}%, #e5e7eb 100%)`
    }), [currentEmotionConfig.color, formData.intensity])
  
  // Form handlers
  const handleEmotionSelect = useCallback((emotion: EmotionType) => {
    setFormData(prev => ({ ...prev, emotion }))
  }, [])
  
  const handleIntensityChange = useCallback((intensity: number) => {
    setFormData(prev => ({ ...prev, intensity: intensity }))
  }, [])
  
  const handleTextChange = useCallback((text: string) => {
    setFormData(prev => ({ ...prev, notes: text }))
  }, [])
  
  // Photo handling
  const handlePhotoSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    
    // Validate file size
    if (file.size > maxPhotoSize) {
      const errorMsg = `Photo size must be less than ${Math.round(maxPhotoSize / (1024 * 1024))}MB`
      setErrors(errorMsg)
      onError?.(errorMsg)
      return
    }
    
    // Validate file type
    if (!allowedPhotoTypes.includes(file.type)) {
      const errorMsg = 'Please select a valid image file (JPEG, PNG, or WebP)'
      setErrors(errorMsg)
      onError?.(errorMsg)
      return
    }
    
    setSelectedPhoto(file)
    const reader = new FileReader()
    reader.onload = (e) => {
      setPhotoPreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)
    setErrors('')
  }, [maxPhotoSize, allowedPhotoTypes, onError])
  
  const removePhoto = useCallback(() => {
    setSelectedPhoto(null)
    setPhotoPreview('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])
  
  // Audio recording
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      const chunks: BlobPart[] = []
      
      recorder.ondataavailable = (event) => {
        chunks.push(event.data)
      }
      
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' })
        setRecordedAudio(blob)
        stream.getTracks().forEach(track => track.stop())
      }
      
      recorder.start()
      setMediaRecorder(recorder)
      setIsRecording(true)
    } catch (error) {
      const errorMsg = 'Unable to access microphone. Please check permissions.'
      setErrors(errorMsg)
      onError?.(errorMsg)
      handleAsyncError(error, 'Failed to start recording')
    }
  }, [onError])
  
  const stopRecording = useCallback(() => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop()
      setIsRecording(false)
      setMediaRecorder(null)
    }
  }, [mediaRecorder, isRecording])
  
  const removeAudio = useCallback(() => {
    setRecordedAudio(null)
  }, [])
  
  // File upload utility
  const uploadFile = useCallback(async (file: File, bucket: string): Promise<string> => {
    if (!user?.id) {
      throw new AppError('User not authenticated', ErrorType.AUTHENTICATION)
    }
    
    const fileExt = file.name.split('.').pop()
    const fileName = `${user.id}/${Date.now()}.${fileExt}`
    
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file)
    
    if (error) {
      throw new AppError(`Upload failed: ${error.message}`, ErrorType.STORAGE_ERROR)
    }
    
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName)
    
    return publicUrl
  }, [user?.id])
  
  // Form validation
  const validateForm = useCallback((): boolean => {
    if (!user) {
      setErrors('You must be logged in to create an entry')
      return false
    }
    
    if (!formData.notes.trim() && !selectedPhoto && !recordedAudio) {
      setErrors('Please add some content to your entry')
      return false
    }
    
    return true
  }, [user, formData.notes, selectedPhoto, recordedAudio])
  
  // Utility functions
  const resetForm = useCallback(() => {
    setFormData(initialValues)
    setSelectedPhoto(null)
    setPhotoPreview('')
    setRecordedAudio(null)
    setErrors('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [initialValues])
  
  const setError = useCallback((error: string) => {
    setErrors(error)
    onError?.(error)
  }, [onError])
  
  const clearErrors = useCallback(() => {
    setErrors('')
  }, [])
  
  return {
    // Form state
    formData,
    errors,
    
    // Photo handling
    selectedPhoto,
    photoPreview,
    fileInputRef,
    
    // Audio handling
    isRecording,
    recordedAudio,
    
    // Computed values
    currentEmotionConfig,
    sliderStyle,
    
    // Form handlers
    handleEmotionSelect,
    handleIntensityChange,
    handleTextChange,
    
    // Media handlers
    handlePhotoSelect,
    removePhoto,
    startRecording,
    stopRecording,
    removeAudio,
    
    // Utility functions
    uploadFile,
    validateForm,
    resetForm,
    setError,
    clearErrors
  }
}