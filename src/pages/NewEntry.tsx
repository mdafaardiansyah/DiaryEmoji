import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Camera, Mic, MicOff, Upload, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useMoodEntries } from '../hooks/useMoodEntries'
import { EmotionType, NewMoodEntryForm } from '../types'
import { EMOTION_LIST, getEmotionConfig } from '../constants/emotions'
import { supabase } from '../lib/supabase'

const NewEntry: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { createEntry, loading } = useMoodEntries()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null)
  
  const [formData, setFormData] = useState<NewMoodEntryForm>({
    emotion: 'happy',
    mood_intensity: 5,
    text_content: '',
    photo_url: '',
    voice_note_url: '',
    photos: []
  })
  
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string>('')
  const [errors, setErrors] = useState<string>('')

  const handleEmotionSelect = (emotion: EmotionType) => {
    setFormData(prev => ({ ...prev, emotion }))
  }

  const handleIntensityChange = (intensity: number) => {
    setFormData(prev => ({ ...prev, mood_intensity: intensity }))
  }

  const handleTextChange = (text: string) => {
    setFormData(prev => ({ ...prev, text_content: text }))
  }

  const handlePhotoSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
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
  }

  const removePhoto = () => {
    setSelectedPhoto(null)
    setPhotoPreview('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const startRecording = async () => {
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
  }

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop()
      setIsRecording(false)
      setMediaRecorder(null)
    }
  }

  const removeAudio = () => {
    setRecordedAudio(null)
  }

  const uploadFile = async (file: File, bucket: string): Promise<string> => {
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
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user) {
      setErrors('You must be logged in to create an entry')
      return
    }

    if (!formData.text_content.trim() && !selectedPhoto && !recordedAudio) {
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
        emotion: formData.emotion,
        text_content: formData.text_content,
        mood_intensity: formData.mood_intensity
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
    <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-6">
          <button
            onClick={() => navigate('/')}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors mr-3"
          >
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="font-display text-2xl font-bold text-gray-800">New Entry</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Emotion Selection */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
            <h2 className="font-display text-lg font-semibold text-gray-800 mb-4">How are you feeling?</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {EMOTION_LIST.map((emotion) => {
                const config = getEmotionConfig(emotion)
                const isSelected = formData.emotion === emotion
                return (
                  <button
                    key={emotion}
                    type="button"
                    onClick={() => handleEmotionSelect(emotion)}
                    className={`p-4 rounded-xl transition-all transform hover:scale-105 ${
                      isSelected
                        ? 'ring-2 ring-[#E9C46A] shadow-lg'
                        : 'hover:shadow-md'
                    }`}
                    style={{
                      backgroundColor: isSelected ? config.color : `${config.color}20`
                    }}
                  >
                    <div className="text-2xl mb-2">{config.icon}</div>
                    <div className={`text-sm font-medium ${
                      isSelected ? 'text-white' : 'text-gray-700'
                    }`}>
                      {config.label}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Intensity Slider */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
            <h2 className="font-sans text-lg font-semibold text-gray-800 mb-4">
              Intensity: {formData.mood_intensity}/10
            </h2>
            <div className="relative">
              <input
                type="range"
                min="1"
                max="10"
                value={formData.mood_intensity}
                onChange={(e) => handleIntensityChange(parseInt(e.target.value))}
                className="w-full slider"
                style={{
                  background: `linear-gradient(to right, ${getEmotionConfig(formData.emotion).color} 0%, ${getEmotionConfig(formData.emotion).color} ${(formData.mood_intensity - 1) * 11.11}%, #e5e7eb ${(formData.mood_intensity - 1) * 11.11}%, #e5e7eb 100%)`
                }}
              />
            </div>
            <div className="flex justify-between text-sm text-gray-600 mt-2">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>

          {/* Text Content */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
            <h2 className="font-sans text-lg font-semibold text-gray-800 mb-4">What's on your mind?</h2>
            <textarea
              value={formData.text_content}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder="Share your thoughts, experiences, or anything you'd like to remember about this moment..."
              className="font-sans w-full h-32 p-4 border border-gray-200 rounded-lg resize-none focus:ring-2 focus:ring-[#E9C46A] focus:border-transparent outline-none"
            />
          </div>

          {/* Media Attachments */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
            <h2 className="font-sans text-lg font-semibold text-gray-800 mb-4">Add Media</h2>
            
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
                    className="font-sans w-full p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-[#E9C46A] transition-colors flex items-center justify-center space-x-2 text-gray-600 hover:text-gray-800"
                  >
                    <Camera className="w-5 h-5" />
                    <span>Add Photo</span>
                  </button>
                )}
              </div>

              {/* Voice Recording */}
              <div>
                {recordedAudio ? (
                  <div className="flex items-center space-x-3 p-4 bg-green-50 rounded-lg">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-green-800">Voice note recorded</p>
                      <audio controls className="mt-2 w-full">
                        <source src={URL.createObjectURL(recordedAudio)} type="audio/webm" />
                      </audio>
                    </div>
                    <button
                      type="button"
                      onClick={removeAudio}
                      className="p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`font-sans w-full p-4 rounded-lg transition-colors flex items-center justify-center space-x-2 ${
                      isRecording
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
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
            className="w-full bg-[#E9C46A] hover:bg-[#E9C46A]/90 disabled:bg-gray-300 disabled:cursor-not-allowed text-gray-800 font-semibold py-4 px-6 rounded-xl transition-colors"
          >
            {loading ? 'Saving...' : 'Save Entry'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default NewEntry