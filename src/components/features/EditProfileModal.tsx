import React, { useState, useRef, useEffect } from 'react'
import { X, User, Mail, FileText, Camera, Save, Loader2 } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { TEXT } from '../../constants'

interface EditProfileModalProps {
  isOpen: boolean
  onClose: () => void
  onAvatarUpdate?: (avatarUrl: string | null) => void
}

interface ProfileData {
  displayName: string
  email: string
  bio: string
  avatarUrl?: string
}

interface FormErrors {
  displayName?: string
  email?: string
  bio?: string
  general?: string
}

const EditProfileModal: React.FC<EditProfileModalProps> = ({ isOpen, onClose, onAvatarUpdate }) => {
  const { user } = useAuth()
  const [profileData, setProfileData] = useState<ProfileData>({
    displayName: '',
    email: user?.email || '',
    bio: '',
    avatarUrl: ''
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const modalRef = useRef<HTMLDivElement>(null)
  const firstInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Load user profile data when modal opens
  useEffect(() => {
    if (isOpen && user) {
      loadUserProfile()
    }
  }, [isOpen, user])

  // Focus management
  useEffect(() => {
    if (isOpen && firstInputRef.current) {
      setTimeout(() => {
        firstInputRef.current?.focus()
      }, 100)
    }
  }, [isOpen])

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = 'unset'
      }
    }
  }, [isOpen])

  const loadUserProfile = async () => {
    if (!user) return

    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('display_name, bio, avatar_url')
        .eq('id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading profile:', error)
        return
      }

      if (data) {
        setProfileData({
          displayName: data.display_name || '',
          email: user.email || '',
          bio: data.bio || '',
          avatarUrl: data.avatar_url || ''
        })
      } else {
        // No profile exists, use default values
        setProfileData({
          displayName: '',
          email: user.email || '',
          bio: '',
          avatarUrl: ''
        })
      }
    } catch (error) {
      console.error('Error loading profile:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    if (!profileData.displayName.trim()) {
      newErrors.displayName = 'Display name is required'
    } else if (profileData.displayName.length < 2) {
      newErrors.displayName = 'Display name must be at least 2 characters'
    } else if (profileData.displayName.length > 50) {
      newErrors.displayName = 'Display name must be less than 50 characters'
    }

    if (!profileData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email)) {
      newErrors.email = 'Please enter a valid email address'
    }

    if (profileData.bio.length > 500) {
      newErrors.bio = 'Bio must be less than 500 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateForm() || !user) return

    setIsSaving(true)
    setErrors({})
    setSuccessMessage('')

    try {
      // Update profile in profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          display_name: profileData.displayName.trim(),
          bio: profileData.bio.trim(),
          avatar_url: profileData.avatarUrl,
          updated_at: new Date().toISOString()
        })

      if (profileError) {
        throw profileError
      }

      // Update email if changed
      if (profileData.email !== user.email) {
        const { error: emailError } = await supabase.auth.updateUser({
          email: profileData.email
        })

        if (emailError) {
          throw emailError
        }
      }

      setSuccessMessage('Profile updated successfully!')
      
      // Notify parent component of avatar update
      onAvatarUpdate?.(profileData.avatarUrl || null)
      
      setTimeout(() => {
        onClose()
        setSuccessMessage('')
      }, 1500)
    } catch (error: any) {
      console.error('Error updating profile:', error)
      setErrors({ general: error.message || 'Failed to update profile' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !user) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setErrors({ general: 'Please select an image file' })
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrors({ general: 'Image size must be less than 5MB' })
      return
    }

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}-${Date.now()}.${fileExt}`
      const filePath = `${user.id}/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file)

      if (uploadError) {
        throw uploadError
      }

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      const newAvatarUrl = data.publicUrl
      setProfileData(prev => ({ ...prev, avatarUrl: newAvatarUrl }))
      setErrors({})
      
      // Notify parent component of avatar update
      onAvatarUpdate?.(newAvatarUrl)
    } catch (error: any) {
      console.error('Error uploading avatar:', error)
      setErrors({ general: 'Failed to upload image' })
    }
  }

  const getInitials = (name: string, email: string) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    }
    return email.charAt(0).toUpperCase()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Modal */}
      <div
        ref={modalRef}
        className="relative w-full max-w-md bg-white dark:bg-dark-bg-primary rounded-2xl shadow-2xl transform transition-all duration-300 scale-100 max-h-[90vh] overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200/50 dark:border-dark-border">
          <h2 
            id="edit-profile-title"
            className="text-xl font-semibold text-gray-900 dark:text-white"
          >
            Edit Profile
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary transition-colors duration-200"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-dark-text-secondary" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-[#E9C46A] dark:text-dark-accent-primary" />
              <span className="ml-2 text-gray-600 dark:text-dark-text-secondary">Loading profile...</span>
            </div>
          ) : (
            <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
              {/* Avatar Section */}
              <div className="flex flex-col items-center space-y-4">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-[#E9C46A] dark:bg-dark-accent-primary flex items-center justify-center text-gray-800 dark:text-dark-text-primary font-semibold text-xl">
                    {profileData.avatarUrl ? (
                      <img 
                        src={profileData.avatarUrl} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(profileData.displayName, profileData.email)}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-8 h-8 bg-[#E9C46A] dark:bg-dark-accent-primary rounded-full flex items-center justify-center hover:bg-[#F4A261] dark:hover:bg-dark-accent-secondary transition-colors duration-200 shadow-lg"
                    aria-label="Change profile picture"
                  >
                    <Camera className="w-4 h-4 text-gray-800 dark:text-dark-text-primary" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                    aria-label="Upload profile picture"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-dark-text-tertiary text-center">
                  Click the camera icon to change your profile picture
                </p>
              </div>

              {/* Display Name */}
              <div className="space-y-2">
                <label 
                  htmlFor="displayName"
                  className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary"
                >
                  <User className="w-4 h-4 inline mr-2" />
                  Display Name
                </label>
                <input
                  ref={firstInputRef}
                  id="displayName"
                  type="text"
                  value={profileData.displayName}
                  onChange={(e) => setProfileData(prev => ({ ...prev, displayName: e.target.value }))}
                  className={`w-full px-4 py-3 rounded-lg border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary ${
                    errors.displayName 
                      ? 'border-red-300 dark:border-red-500 bg-red-50 dark:bg-red-900/20' 
                      : 'border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary'
                  } text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-dark-text-tertiary`}
                  placeholder="Enter your display name"
                  aria-describedby={errors.displayName ? 'displayName-error' : undefined}
                />
                {errors.displayName && (
                  <p id="displayName-error" className="text-sm text-red-600 dark:text-red-400">
                    {errors.displayName}
                  </p>
                )}
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label 
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary"
                >
                  <Mail className="w-4 h-4 inline mr-2" />
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={profileData.email}
                  onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                  className={`w-full px-4 py-3 rounded-lg border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary ${
                    errors.email 
                      ? 'border-red-300 dark:border-red-500 bg-red-50 dark:bg-red-900/20' 
                      : 'border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary'
                  } text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-dark-text-tertiary`}
                  placeholder="Enter your email address"
                  aria-describedby={errors.email ? 'email-error' : undefined}
                />
                {errors.email && (
                  <p id="email-error" className="text-sm text-red-600 dark:text-red-400">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Bio */}
              <div className="space-y-2">
                <label 
                  htmlFor="bio"
                  className="block text-sm font-medium text-gray-700 dark:text-dark-text-secondary"
                >
                  <FileText className="w-4 h-4 inline mr-2" />
                  Bio
                </label>
                <textarea
                  id="bio"
                  value={profileData.bio}
                  onChange={(e) => setProfileData(prev => ({ ...prev, bio: e.target.value }))}
                  rows={3}
                  className={`w-full px-4 py-3 rounded-lg border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary resize-none ${
                    errors.bio 
                      ? 'border-red-300 dark:border-red-500 bg-red-50 dark:bg-red-900/20' 
                      : 'border-gray-300 dark:border-dark-border bg-white dark:bg-dark-bg-secondary'
                  } text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-dark-text-tertiary`}
                  placeholder="Tell us a bit about yourself..."
                  aria-describedby={errors.bio ? 'bio-error' : 'bio-help'}
                />
                <div className="flex justify-between items-center">
                  {errors.bio ? (
                    <p id="bio-error" className="text-sm text-red-600 dark:text-red-400">
                      {errors.bio}
                    </p>
                  ) : (
                    <p id="bio-help" className="text-sm text-gray-500 dark:text-dark-text-tertiary">
                      Optional
                    </p>
                  )}
                  <span className={`text-sm ${
                    profileData.bio.length > 450 
                      ? 'text-red-600 dark:text-red-400' 
                      : 'text-gray-500 dark:text-dark-text-tertiary'
                  }`}>
                    {profileData.bio.length}/500
                  </span>
                </div>
              </div>

              {/* Error Message */}
              {errors.general && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.general}</p>
                </div>
              )}

              {/* Success Message */}
              {successMessage && (
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                  <p className="text-sm text-green-600 dark:text-green-400">{successMessage}</p>
                </div>
              )}
            </form>
          )}
        </div>

        {/* Footer */}
        {!isLoading && (
          <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200/50 dark:border-dark-border bg-gray-50/50 dark:bg-dark-bg-secondary/50">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-dark-text-secondary bg-white dark:bg-dark-bg-tertiary border border-gray-300 dark:border-dark-border rounded-lg hover:bg-gray-50 dark:hover:bg-dark-bg-primary transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 text-sm font-medium text-white bg-[#E9C46A] dark:bg-dark-accent-primary hover:bg-[#F4A261] dark:hover:bg-dark-accent-secondary rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default EditProfileModal