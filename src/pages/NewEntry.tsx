import React, { useState, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Camera, Mic, MicOff, Upload, X } from 'lucide-react'

import { useAuth } from '../contexts/AuthContext'
import { useMoodEntries } from '../hooks/useMoodEntries'
import { EmotionType, NewMoodEntryForm } from '../types'
import { EMOTION_LIST, getEmotionConfig } from '../constants/emotions'
import { FILE_LIMITS, NAVIGATION, BUTTONS, FORM_LABELS } from '../constants'
import { supabase } from '../lib/supabase'

const NewEntry = React.memo(() => {
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const { createEntry, loading } = useMoodEntries()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null)
  
  const [formData, setFormData] = useState<NewMoodEntryForm>({
    emotion: 'happy',
    intensity: 5,
    notes: '',
    photo_url: '',
    voice_note_url: '',
    photos: []
  })
  
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string>('')
  const [errors, setErrors] = useState<string>('')

  // Memoized values for performance
  const currentEmotionConfig = useMemo(() => getEmotionConfig(formData.emotion), [formData.emotion])
  
  const sliderStyle = useMemo(() => ({
    background: `linear-gradient(to right, ${currentEmotionConfig.color} 0%, ${currentEmotionConfig.color} ${(formData.intensity - 1) * 11.11}%, #e5e7eb ${(formData.intensity - 1) * 11.11}%, #e5e7eb 100%)`
    }), [currentEmotionConfig.color, formData.intensity])

  // Memoized event handlers for performance
  const handleEmotionSelect = useCallback((emotion: EmotionType) => {
    setFormData(prev => ({ ...prev, emotion }))
  }, [])

  const handleIntensityChange = useCallback((intensity: number) => {
    setFormData(prev => ({ ...prev, intensity: intensity }))
  }, [])

  const handleTextChange = useCallback((text: string) => {
    setFormData(prev => ({ ...prev, notes: text }))
  }, [])

  const handlePhotoSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setErrors('Photo size must be less than 5MB')
        return
      }
      setSelectedPhoto(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        setPhotoPreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
      setErrors('')
    }
  }, [])

  const removePhoto = useCallback(() => {
    setSelectedPhoto(null)
    setPhotoPreview('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])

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
      setErrors('Unable to access microphone. Please check permissions.')
    }
  }, [])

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

  const uploadFile = useCallback(async (file: File, bucket: string): Promise<string> => {
    const fileExt = file.name.split('.').pop()
    const fileName = `${user?.id}/${Date.now()}.${fileExt}`
    
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file)

    if (error) {
      throw new Error(`Upload failed: ${error.message}`)
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName)

    return publicUrl
  }, [user?.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user) {
      setErrors('You must be logged in to create an entry')
      return
    }

    if (!formData.notes.trim() && !selectedPhoto && !recordedAudio) {
      setErrors('Please add some content to your entry')
      return
    }

    try {
      setErrors('')
      
      let photoUrl = ''
      let voiceUrl = ''

      // Upload photo if selected
      if (selectedPhoto) {
        photoUrl = await uploadFile(selectedPhoto, 'photos')
      }

      // Upload audio if recorded
      if (recordedAudio) {
        const audioFile = new File([recordedAudio], `voice-${Date.now()}.webm`, {
          type: 'audio/webm'
        })
        voiceUrl = await uploadFile(audioFile, 'voice-notes')
      }

      // Create the mood entry
      const newEntry = await createEntry({
        emotion_type: formData.emotion,
        emotion_intensity: formData.intensity,
        notes: formData.notes
      })

      // Create media attachments if any
      if (photoUrl && newEntry) {
        await supabase.from('media_attachments').insert({
          mood_entry_id: newEntry.id,
          file_type: 'photo',
          file_url: photoUrl
        })
      }

      if (voiceUrl && newEntry) {
        await supabase.from('media_attachments').insert({
          mood_entry_id: newEntry.id,
          file_type: 'voice',
          file_url: voiceUrl
        })
      }

      // Navigate back to home
      navigate('/')
    } catch (error) {
      setErrors(error instanceof Error ? error.message : 'Failed to create entry')
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] dark:from-dark-bg-primary dark:via-dark-bg-secondary dark:to-dark-bg-tertiary flex items-center justify-center p-4 transition-colors duration-300">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#E9C46A] dark:border-dark-accent-primary mx-auto mb-4"></div>
          <p className="text-lg text-gray-600 dark:text-dark-text-secondary transition-colors duration-300">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Please log in to create an entry</h2>
          <button
            onClick={() => navigate('/auth')}
            className="bg-[#E9C46A] hover:bg-[#E9C46A]/90 text-gray-800 font-semibold py-2 px-4 rounded-lg transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#F1FAEE] via-[#A8DADC] to-[#E9C46A] dark:from-dark-bg-primary dark:via-dark-bg-secondary dark:to-dark-bg-tertiary p-4 transition-colors duration-300">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-white/20 dark:hover:bg-dark-bg-secondary/20 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-dark-text-primary transition-colors duration-300" />
          </button>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">New Entry</h1>
          <div className="w-10" /> {/* Spacer */}
        </div>

        {/* Main Form */}
        <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border space-y-6 transition-colors duration-300">
          {/* Emotion Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-primary mb-3 transition-colors duration-300">
              How are you feeling?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-w-6xl mx-auto">
              {EMOTION_LIST.map((emotion) => {
                const config = getEmotionConfig(emotion)
                const isSelected = formData.emotion === emotion
                return (
                  <div key={emotion} className="relative group">
                    <button
                      type="button"
                      title={config.label}
                      onClick={() => handleEmotionSelect(emotion)}
                      className={`w-full p-3 sm:p-4 rounded-xl border-2 transition-all transform hover:scale-105 min-h-[80px] flex flex-col items-center justify-center ${
                        formData.emotion === emotion
                          ? 'border-[#E9C46A] dark:border-dark-accent-primary bg-[#E9C46A]/10 dark:bg-dark-accent-primary/10 shadow-lg'
                          : 'border-gray-200 dark:border-dark-border bg-white/50 dark:bg-dark-bg-tertiary/50 hover:border-gray-300 dark:hover:border-dark-border-focus'
                      }`}
                    >
                      <span className="text-2xl sm:text-3xl block">{config.icon}</span>
                    </button>
                    {/* Custom Tooltip */}
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-sm font-medium rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10">
                      {config.label}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900 dark:border-t-gray-100"></div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Intensity Slider */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-primary mb-3 transition-colors duration-300">
              Intensity: {formData.intensity}/10
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={formData.intensity}
                    onChange={(e) => setFormData({ ...formData, intensity: parseInt(e.target.value) })}
              className="w-full h-2 bg-gray-200 dark:bg-dark-bg-tertiary rounded-lg appearance-none cursor-pointer slider transition-colors duration-300"
              style={sliderStyle}
              />
            <div className="flex justify-between text-sm text-gray-600 dark:text-dark-text-tertiary mt-2 transition-colors duration-300">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-dark-text-primary mb-3 transition-colors duration-300">
              Notes (optional)
            </label>
            <textarea
              value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="What's on your mind?"
              rows={4}
              className="w-full px-4 py-3 border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-dark-text-primary placeholder-gray-500 dark:placeholder-dark-text-tertiary rounded-lg focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent outline-none resize-none transition-colors duration-300"
            />
          </div>

          {/* Media Attachments */}
          <div className="bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm rounded-xl p-6 shadow-lg dark:shadow-dark-border transition-colors duration-300">
            <h2 className="font-sans text-lg font-semibold text-gray-800 dark:text-dark-text-primary mb-4 transition-colors duration-300">Add Media</h2>
            
            <div className="space-y-4">
              {/* Photo Upload */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                
                {photoPreview ? (
                  <div className="relative">
                    <img
                      src={photoPreview}
                      alt="Preview"
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-sans w-full p-4 border-2 border-dashed border-gray-300 dark:border-dark-border rounded-lg hover:border-[#E9C46A] dark:hover:border-dark-accent-primary transition-colors duration-300 flex items-center justify-center space-x-2 text-gray-600 dark:text-dark-text-secondary hover:text-gray-800 dark:hover:text-dark-text-primary"
                  >
                    <Camera className="w-5 h-5" />
                    <span>Add Photo</span>
                  </button>
                )}
              </div>

              {/* Voice Recording */}
              <div>
                {recordedAudio ? (
                  <div className="flex items-center space-x-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg transition-colors duration-300">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-green-800 dark:text-green-400 transition-colors duration-300">Voice note recorded</p>
                      <audio controls className="mt-2 w-full">
                        <source src={URL.createObjectURL(recordedAudio)} type="audio/webm" />
                      </audio>
                    </div>
                    <button
                      type="button"
                      onClick={removeAudio}
                      className="p-1 bg-red-500 dark:bg-red-600 text-white rounded-full hover:bg-red-600 dark:hover:bg-red-700 transition-colors duration-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`font-sans w-full p-4 rounded-lg transition-colors duration-300 flex items-center justify-center space-x-2 ${
                      isRecording
                        ? 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/30'
                        : 'bg-gray-100 dark:bg-dark-bg-tertiary text-gray-600 dark:text-dark-text-secondary hover:bg-gray-200 dark:hover:bg-dark-bg-secondary'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="w-5 h-5" />
                        <span>Stop Recording</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-5 h-5" />
                        <span>Record Voice Note</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Error Message */}
          {errors && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-700 text-sm">{errors}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            onClick={handleSubmit}
            className="w-full bg-[#E9C46A] dark:bg-dark-accent-primary hover:bg-[#E9C46A]/90 dark:hover:bg-dark-accent-primary/90 disabled:bg-gray-300 dark:disabled:bg-dark-bg-tertiary disabled:cursor-not-allowed text-gray-800 dark:text-dark-text-primary font-semibold py-4 px-6 rounded-xl transition-colors duration-300"
          >
            {loading ? 'Saving...' : 'Save Entry'}
          </button>
        </div>
      </div>
    </main>
  )
})

export default NewEntry