import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { X, Calendar, Volume2, Image as ImageIcon, Play, Pause } from 'lucide-react'
import { format } from 'date-fns'

import { MoodEntry, MediaAttachment } from '../../types'
import { getEmotionConfig } from '../../constants/emotions'
import { supabase } from '../../lib/supabase'
import { TEXT } from '../../constants'

interface MoodEntryModalProps {
  entry: MoodEntry | null
  isOpen: boolean
  onClose: () => void
}

const MoodEntryModal: React.FC<MoodEntryModalProps> = React.memo(({ entry, isOpen, onClose }) => {
  const [mediaAttachments, setMediaAttachments] = useState<MediaAttachment[]>([])
  const [loadingMedia, setLoadingMedia] = useState(false)
  const [audioPlaying, setAudioPlaying] = useState<string | null>(null)
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null)

  // Memoized emotion config
  const emotionConfig = useMemo(() => getEmotionConfig(entry?.emotion), [entry?.emotion])

  // Memoized formatted date
  const formattedDate = useMemo(() => entry ? format(new Date(entry.created_at), 'EEEE, MMMM d, yyyy \u2022 h:mm a') : '', [entry?.created_at])

  useEffect(() => {
    if (entry && isOpen) {
      fetchMediaAttachments()
    }
    return () => {
      if (audioElement) {
        audioElement.pause()
        setAudioElement(null)
        setAudioPlaying(null)
      }
    }
  }, [entry, isOpen])

  const fetchMediaAttachments = useCallback(async () => {
    if (!entry) return
    
    setLoadingMedia(true)
    try {
      const { data, error } = await supabase
        .from('media_attachments')
        .select('*')
        .eq('mood_entry_id', entry.id)
        .order('created_at', { ascending: true })

      if (error) throw error
      setMediaAttachments(data || [])
    } catch (error) {
      console.error('Error fetching media attachments:', error)
      setMediaAttachments([])
    } finally {
      setLoadingMedia(false)
    }
  }, [entry])

  const handleAudioPlay = useCallback((audioUrl: string) => {
    if (audioElement) {
      audioElement.pause()
    }

    if (audioPlaying === audioUrl) {
      setAudioPlaying(null)
      setAudioElement(null)
      return
    }

    const audio = new Audio(audioUrl)
    audio.addEventListener('ended', () => {
      setAudioPlaying(null)
      setAudioElement(null)
    })
    audio.play()
    setAudioElement(audio)
    setAudioPlaying(audioUrl)
  }, [audioElement, audioPlaying])

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  if (!isOpen || !entry) return null
  const photos = mediaAttachments.filter(media => media.type === 'photo')
  const voiceNotes = mediaAttachments.filter(media => media.type === 'voice')

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white dark:bg-dark-bg-primary rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto transition-colors duration-300">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border">
          <div className="flex items-center space-x-4">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg"
              style={{ backgroundColor: emotionConfig.color }}
            >
              {emotionConfig.icon}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-800 dark:text-dark-text-primary transition-colors duration-300">
                {emotionConfig.label}
              </h2>
              <p className="text-sm text-gray-500 dark:text-dark-text-tertiary transition-colors duration-300">
                Intensity: {entry.intensity}/10
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-dark-text-secondary" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Date */}
          <div className="flex items-center space-x-2 text-gray-600 dark:text-dark-text-secondary">
            <Calendar className="w-4 h-4" />
            <span className="text-sm">
              {formattedDate}
            </span>
          </div>

          {/* Text Content */}
          {entry.notes && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-primary mb-2 transition-colors duration-300">
                Notes
              </h3>
              <p className="text-gray-800 dark:text-dark-text-primary leading-relaxed transition-colors duration-300">
                {entry.notes}
              </p>
            </div>
          )}

          {/* Media Attachments */}
          {loadingMedia ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#E9C46A] dark:border-dark-accent-primary mx-auto"></div>
              <p className="text-sm text-gray-500 dark:text-dark-text-tertiary mt-2">Loading media...</p>
            </div>
          ) : (
            <>
              {/* Photos */}
              {photos.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-primary mb-3 flex items-center space-x-2 transition-colors duration-300">
                    <ImageIcon className="w-4 h-4" />
                    <span>Photos ({photos.length})</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {photos.map((photo) => (
                      <div key={photo.id} className="relative group">
                        <img
                          src={photo.url}
                          alt={photo.filename || 'Mood entry photo'}
                          className="w-full h-24 object-cover rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                          onClick={() => window.open(photo.url, '_blank')}
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 rounded-lg transition-colors flex items-center justify-center">
                          <ImageIcon className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Voice Notes */}
              {voiceNotes.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 dark:text-dark-text-primary mb-3 flex items-center space-x-2 transition-colors duration-300">
                    <Volume2 className="w-4 h-4" />
                    <span>Voice Notes ({voiceNotes.length})</span>
                  </h3>
                  <div className="space-y-2">
                    {voiceNotes.map((voice) => (
                      <div
                        key={voice.id}
                        className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-dark-bg-tertiary rounded-lg transition-colors duration-300"
                      >
                        <button
                          onClick={() => handleAudioPlay(voice.url)}
                          className="p-2 bg-[#E9C46A] dark:bg-dark-accent-primary hover:bg-[#E9C46A]/90 dark:hover:bg-dark-accent-primary/90 rounded-full transition-colors"
                        >
                          {audioPlaying === voice.url ? (
                            <Pause className="w-4 h-4 text-gray-800 dark:text-dark-text-primary" />
                          ) : (
                            <Play className="w-4 h-4 text-gray-800 dark:text-dark-text-primary" />
                          )}
                        </button>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-700 dark:text-dark-text-primary transition-colors duration-300">
                            {voice.filename || 'Voice Note'}
                          </p>
                          {voice.size && (
                            <p className="text-xs text-gray-500 dark:text-dark-text-tertiary transition-colors duration-300">
                              {(voice.size / 1024).toFixed(1)} KB
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* No Media Message */}
              {photos.length === 0 && voiceNotes.length === 0 && (
                <div className="text-center py-4">
                  <p className="text-sm text-gray-500 dark:text-dark-text-tertiary transition-colors duration-300">
                    No media attachments
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-dark-border">
          <button
            onClick={onClose}
            className="w-full bg-gray-100 dark:bg-dark-bg-tertiary hover:bg-gray-200 dark:hover:bg-dark-bg-tertiary/80 text-gray-700 dark:text-dark-text-primary font-medium py-2 px-4 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
})

export default MoodEntryModal;