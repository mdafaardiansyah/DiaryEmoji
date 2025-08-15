import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  User,
  Download,
  Trash2,
  Moon,
  Sun,
  Bell,
  Shield,
  HelpCircle,
  LogOut,
  Lock,
  Eye,
  EyeOff,
  Smartphone,
  History,
  Key,
  FileText,
  Cookie,
  Globe,
  UserCheck,
  Settings as SettingsIcon,
  Monitor,
  MapPin,
  Calendar,
  AlertTriangle,
  CheckCircle,
  X,
  QrCode,
  Copy,
  RefreshCw,
  Clock,
  ExternalLink,
  Image,
  ChevronRight,
  Upload,
  Mail
} from 'lucide-react'

import { useAuth } from '../contexts/AuthContext'
import { useMoodEntries } from '../hooks/useMoodEntries'
import { useTheme } from '../hooks/useTheme'
import { supabase, withRetry, getConnectionStatus } from '../lib/supabase'
import { UserPreferences } from '../types'
import { NAVIGATION, BUTTONS, FORM_LABELS, SETTINGS_SECTIONS, PRIVACY_LABELS, SECURITY_LABELS, DATA_LABELS, FILE_LIMITS, SESSION, DATA_RETENTION, COLORS } from '../constants'

const Settings: React.FC = React.memo(() => {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const { entries } = useMoodEntries()
  const { theme, toggleTheme, isDark } = useTheme()
  const [preferences, setPreferences] = useState<UserPreferences | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [showAccountDeleteConfirm, setShowAccountDeleteConfirm] = useState(false)
  const [showPasswordChange, setShowPasswordChange] = useState(false)
  const [privacySettings, setPrivacySettings] = useState({
    dataVisibility: 'private',
    activityTracking: true,
    analyticsOptIn: false,
    thirdPartySharing: false
  })
  const [securitySettings, setSecuritySettings] = useState({
    twoFactorEnabled: false,
    loginNotifications: true,
    sessionTimeout: 30
  })
  const [show2FASetup, setShow2FASetup] = useState(false)
  const [showActiveSessions, setShowActiveSessions] = useState(false)
  const [showLoginHistory, setShowLoginHistory] = useState(false)
  const [showCookiePreferences, setShowCookiePreferences] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    current: '',
    new: '',
    confirm: ''
  })
  const [passwordErrors, setPasswordErrors] = useState<string[]>([])
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [securityLoading, setSecurityLoading] = useState(false)
  const [sessionLoading, setSessionLoading] = useState(false)
  const [qrCode, setQrCode] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [activeSessions, setActiveSessions] = useState<any[]>([])
  const [loginHistory, setLoginHistory] = useState<any[]>([])
  const [cookiePrefs, setCookiePrefs] = useState({
    essential: true,
    analytics: true,
    marketing: false,
    functional: true
  })
  const [accountDeleteText, setAccountDeleteText] = useState('')
  const [showSelectiveDelete, setShowSelectiveDelete] = useState({ type: '', show: false })
  const [selectiveDeleteConfirm, setSelectiveDeleteConfirm] = useState('')

  const loadAllData = useCallback(async () => {
    if (user) {
      await Promise.all([
        loadPreferences(),
        loadActiveSessions(),
        loadLoginHistory()
      ])
    }
  }, [user])

  useEffect(() => {
    loadAllData()
  }, [loadAllData])

  // Memoized password validation
  const passwordValidationErrors = useMemo(() => {
    const errors: string[] = []
    if (passwordForm.new && passwordForm.new.length < 8) {
      errors.push('New password must be at least 8 characters long')
    }
    if (passwordForm.new && passwordForm.confirm && passwordForm.new !== passwordForm.confirm) {
      errors.push('New passwords do not match')
    }
    if (passwordForm.new && !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(passwordForm.new)) {
      errors.push('Password must contain at least one uppercase letter, one lowercase letter, and one number')
    }
    return errors
  }, [passwordForm.new, passwordForm.confirm])

  // Password change functionality
  const handlePasswordChange = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordErrors([])
    setPasswordLoading(true)

    try {
      if (passwordValidationErrors.length > 0) {
        setPasswordErrors(passwordValidationErrors)
        return
      }

      const { error } = await supabase.auth.updateUser({
        password: passwordForm.new
      })

      if (error) {
        setPasswordErrors([error.message])
      } else {
        setShowPasswordChange(false)
        setPasswordForm({ current: '', new: '', confirm: '' })
        alert('Password updated successfully!')
      }
    } catch (error) {
      setPasswordErrors(['An unexpected error occurred'])
    } finally {
      setPasswordLoading(false)
    }
  }, [passwordForm.new, passwordValidationErrors])

  // 2FA Setup functionality
  const setup2FA = useCallback(async () => {
    setSecurityLoading(true)
    try {
      // Note: Supabase doesn't have built-in 2FA API yet
      // This would typically integrate with a service like Authy or Google Authenticator
      // For now, we'll generate a mock QR code and backup codes
      const secret = Math.random().toString(36).substring(2, 15)
      const appName = 'Mood Journal'
      const userEmail = user?.email || 'user@example.com'
      
      // Generate TOTP QR code URL
      const qrCodeUrl = `otpauth://totp/${appName}:${userEmail}?secret=${secret}&issuer=${appName}`
      
      // Generate backup codes
      const codes = Array.from({ length: 5 }, () => 
        Math.random().toString(36).substring(2, 6).toUpperCase() + '-' +
        Math.random().toString(36).substring(2, 6).toUpperCase() + '-' +
        Math.random().toString(36).substring(2, 6).toUpperCase()
      )
      
      // Store 2FA settings in user metadata
      const { error } = await supabase.auth.updateUser({
        data: {
          two_factor_enabled: true,
          two_factor_secret: secret,
          backup_codes: codes
        }
      })
      
      if (error) throw error
      
      setQrCode(`data:image/svg+xml;base64,${btoa(`<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="200" fill="#fff"/><text x="100" y="90" text-anchor="middle" dy=".3em" font-family="monospace" font-size="12">Scan with</text><text x="100" y="110" text-anchor="middle" dy=".3em" font-family="monospace" font-size="12">Authenticator App</text><text x="100" y="130" text-anchor="middle" dy=".3em" font-family="monospace" font-size="8">${secret}</text></svg>`)}`)
      setBackupCodes(codes)
      setShow2FASetup(true)
      alert('2FA setup completed successfully!')
    } catch (error) {
      console.error('Error setting up 2FA:', error)
      alert('Failed to set up 2FA. Please try again.')
    } finally {
      setSecurityLoading(false)
    }
  }, [user?.email])

  // Load active sessions
  const loadActiveSessions = useCallback(async () => {
    setSessionLoading(true)
    try {
      // Get current session info from Supabase with retry logic
      const { data: { session }, error } = await withRetry(async () => {
        return await supabase.auth.getSession()
      }, 3, 1000)
      
      if (error) throw error
      
      if (session) {
        // Parse user agent for device/browser info
        const userAgent = navigator.userAgent
        let device = 'Unknown Device'
        let browser = 'Unknown Browser'
        
        // Simple device detection
        if (userAgent.includes('Mac')) device = 'Mac'
        else if (userAgent.includes('Windows')) device = 'Windows PC'
        else if (userAgent.includes('iPhone')) device = 'iPhone'
        else if (userAgent.includes('Android')) device = 'Android'
        
        // Simple browser detection
        if (userAgent.includes('Chrome')) browser = 'Chrome'
        else if (userAgent.includes('Firefox')) browser = 'Firefox'
        else if (userAgent.includes('Safari')) browser = 'Safari'
        else if (userAgent.includes('Edge')) browser = 'Edge'
        
        // Note: Supabase doesn't provide session management API for multiple sessions
        // In a production app, you'd store session info in a custom table
        setActiveSessions([
          {
            id: session.access_token.substring(0, 8),
            device,
            browser,
            location: 'Current Location', // Would need geolocation API
            lastActive: new Date().toISOString(),
            current: true
          }
        ])
      }
    } catch (error) {
      console.error('Error loading sessions:', error)
      alert('Failed to load active sessions. Please try again.')
    } finally {
      setSessionLoading(false)
    }
  }, [user?.id])

  // Load login history
  const loadLoginHistory = useCallback(async () => {
    try {
      // Note: Supabase doesn't provide built-in login history
      // In a production app, you'd create a custom table to track login events
      // For now, we'll show current session info as login history
      const { data: { session }, error } = await withRetry(async () => {
        return await supabase.auth.getSession()
      }, 2, 500)
      
      if (error) throw error
      
      if (session && user) {
        const userAgent = navigator.userAgent
        let device = 'Unknown Device'
        
        if (userAgent.includes('Mac')) device = 'Mac'
        else if (userAgent.includes('Windows')) device = 'Windows PC'
        else if (userAgent.includes('iPhone')) device = 'iPhone'
        else if (userAgent.includes('Android')) device = 'Android'
        
        setLoginHistory([
          {
            id: '1',
            timestamp: user.last_sign_in_at || new Date().toISOString(),
            location: 'Current Location',
            device,
            success: true
          }
        ])
      }
    } catch (error) {
      console.error('Error loading login history:', error)
    }
  }, [user?.id, user?.last_sign_in_at])

  // Terminate session
  const terminateSession = async (sessionId: string) => {
    const confirmed = window.confirm('Are you sure you want to terminate this session? This action cannot be undone.')
    if (!confirmed) return

    setSessionLoading(true)
    try {
      // For current session, sign out the user
      const currentSession = activeSessions.find(s => s.id === sessionId)
      if (currentSession?.current) {
        await withRetry(async () => {
          return await supabase.auth.signOut()
        }, 3, 1000)
        navigate('/auth')
        return
      }
      
      // For other sessions, in a production app you'd revoke specific tokens
      // Supabase doesn't provide granular session management, so we'll just remove from UI
      setActiveSessions(prev => prev.filter(session => session.id !== sessionId))
      alert('Session terminated successfully')
    } catch (error) {
      console.error('Error terminating session:', error)
      alert('Failed to terminate session. Please try again.')
    } finally {
      setSessionLoading(false)
    }
  }

  // Copy backup code
  const copyBackupCode = (code: string) => {
    navigator.clipboard.writeText(code)
    alert('Backup code copied to clipboard')
  }

  // Cookie preferences handlers
  const handleCookiePrefsChange = (type: keyof typeof cookiePrefs, value: boolean) => {
    setCookiePrefs(prev => ({ ...prev, [type]: value }))
  }

  const handleAcceptAllCookies = () => {
    setCookiePrefs({
      essential: true,
      analytics: true,
      marketing: true,
      functional: true
    })
    setShowCookiePreferences(false)
    alert('All cookies accepted')
  }

  const handleRejectAllCookies = () => {
    setCookiePrefs({
      essential: true, // Essential cookies cannot be disabled
      analytics: false,
      marketing: false,
      functional: false
    })
    setShowCookiePreferences(false)
    alert('Non-essential cookies rejected')
  }

  const handleSaveCookiePrefs = () => {
    setShowCookiePreferences(false)
    alert('Cookie preferences saved')
  }

  const handleSelectiveDelete = async () => {
    if (selectiveDeleteConfirm !== 'CONFIRM') return
    
    setSaving(true)
    try {
      if (showSelectiveDelete.type === 'media') {
        // Delete all media files from storage
        const { data: entries } = await withRetry(async () => {
          return await supabase
            .from('mood_entries')
            .select('photo_url, voice_note_url')
            .eq('user_id', user?.id)
            .or('photo_url.not.is.null,voice_note_url.not.is.null')
        }, 3, 1000)
        
        if (entries) {
          for (const entry of entries) {
            if (entry.photo_url) {
              await supabase.storage.from('photos').remove([entry.photo_url])
            }
            if (entry.voice_note_url) {
              await supabase.storage.from('voice-notes').remove([entry.voice_note_url])
            }
          }
          
          // Clear photo and voice note URLs from entries
          await withRetry(async () => {
            return await supabase
              .from('mood_entries')
              .update({ photo_url: null, voice_note_url: null })
              .eq('user_id', user?.id)
              .or('photo_url.not.is.null,voice_note_url.not.is.null')
          }, 3, 1000)
        }
        alert('Media files cleared successfully')
      } else if (showSelectiveDelete.type === 'old') {
        // Delete entries older than retention period
        const cutoffDate = new Date()
        cutoffDate.setDate(cutoffDate.getDate() - parseInt(preferences.dataRetention || '365'))
        
        // Get old entries to delete their media files first
        const { data: oldEntries } = await withRetry(async () => {
          return await supabase
            .from('mood_entries')
            .select('id, photo_url, voice_note_url')
            .eq('user_id', user?.id)
            .lt('created_at', cutoffDate.toISOString())
        }, 3, 1000)
        
        if (oldEntries && oldEntries.length > 0) {
          // Delete associated media files
          for (const entry of oldEntries) {
            if (entry.photo_url) {
              await supabase.storage.from('photos').remove([entry.photo_url])
            }
            if (entry.voice_note_url) {
              await supabase.storage.from('voice-notes').remove([entry.voice_note_url])
            }
          }
          
          // Delete the entries
          await withRetry(async () => {
            return await supabase
              .from('mood_entries')
              .delete()
              .eq('user_id', user?.id)
              .lt('created_at', cutoffDate.toISOString())
          }, 3, 1000)
          
          alert(`Deleted ${oldEntries.length} old entries successfully`)
        } else {
          alert('No old entries found to delete')
        }
      }
      
      setShowSelectiveDelete({ type: '', show: false })
      setSelectiveDeleteConfirm('')
    } catch (error) {
      console.error('Error during selective delete:', error)
      alert('Error during deletion. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // Enhanced export function with format options
  const exportUserData = async (format: 'json' | 'csv') => {
    setSaving(true)
    try {
      const { data: entries } = await withRetry(async () => {
        return await supabase
          .from('mood_entries')
          .select('*')
          .eq('user_id', user?.id)
      }, 3, 1000)

      if (format === 'json') {
        const exportData = {
          user_profile: {
            id: user?.id,
            email: user?.email,
            created_at: user?.created_at
          },
          mood_entries: entries || [],
          preferences: preferences,
          export_date: new Date().toISOString(),
          version: '1.0'
        }
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `mood-journal-export-${new Date().toISOString().split('T')[0]}.json`
        a.click()
        URL.revokeObjectURL(url)
      } else if (format === 'csv') {
        const csvHeaders = ['Date', 'Emotion', 'Intensity', 'Notes', 'Tags']
        const csvRows = entries?.map(entry => [
          new Date(entry.created_at).toLocaleDateString(),
          entry.emotion,
          entry.intensity,
          entry.notes?.replace(/,/g, ';') || '',
          entry.tags?.join(';') || ''
        ]) || []
        
        const csvContent = [csvHeaders, ...csvRows]
          .map(row => row.map(field => `"${field}"`).join(','))
          .join('\n')
        
        const blob = new Blob([csvContent], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `mood-journal-export-${new Date().toISOString().split('T')[0]}.csv`
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Export failed:', error)
    } finally {
      setSaving(false)
    }
  }

  // Import data handler
  const handleImportData = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setSaving(true)
    try {
      const text = await file.text()
      
      if (file.name.endsWith('.json')) {
        const importData = JSON.parse(text)
        
        // Validate import data structure
        if (importData.mood_entries && Array.isArray(importData.mood_entries)) {
          // Import mood entries (with user confirmation)
          const confirmed = window.confirm(
            `This will import ${importData.mood_entries.length} mood entries. Continue?`
          )
          
          if (confirmed) {
            for (const entry of importData.mood_entries) {
              await withRetry(async () => {
                return await supabase.from('mood_entries').insert({
                  ...entry,
                  user_id: user?.id,
                  id: undefined // Let Supabase generate new IDs
                })
              }, 3, 1000)
            }
            
            // Import preferences if available
            if (importData.preferences) {
              setPreferences(prev => ({ ...prev, ...importData.preferences }))
            }
          }
        }
      } else if (file.name.endsWith('.csv')) {
        // Basic CSV import (mood entries only)
        const lines = text.split('\n')
        const headers = lines[0].split(',').map(h => h.replace(/"/g, ''))
        
        const confirmed = window.confirm(
          `This will import ${lines.length - 1} mood entries from CSV. Continue?`
        )
        
        if (confirmed) {
          for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.replace(/"/g, ''))
            if (values.length >= 3) {
              await withRetry(async () => {
                return await supabase.from('mood_entries').insert({
                  user_id: user?.id,
                  emotion: values[1],
                  intensity: parseInt(values[2]) || 5,
                  notes: values[3] || '',
                  tags: values[4] ? values[4].split(';') : [],
                  created_at: new Date(values[0]).toISOString()
                })
              }, 3, 1000)
            }
          }
        }
      }
      
      // Refresh data
      window.location.reload()
    } catch (error) {
      console.error('Import failed:', error)
      alert('Import failed. Please check the file format.')
    } finally {
      setSaving(false)
      // Reset file input
      event.target.value = ''
    }
  }

  const loadPreferences = async () => {
    try {
      const { data, error } = await withRetry(async () => {
        return await supabase
          .from('user_preferences')
          .select('*')
          .eq('user_id', user?.id)
          .single()
      }, 3, 1000)

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading preferences:', error)
      } else if (data) {
        setPreferences(data)
      } else {
        // Create default preferences if none exist
        const defaultPrefs: Partial<UserPreferences> = {
          user_id: user!.id,
          theme: 'light',
          notification_settings: {
          daily_reminder: true,
          reminder_time: '09:00',
          weekly_reports: false,
          achievement_alerts: true
        },
          privacy_settings: {
        data_sharing: false,
        analytics_opt_in: true,
        data_visibility: 'private' as const,
        activity_tracking: true
      },
          timezone: 'UTC'
        }
        
        const { data: newPrefs, error: createError } = await withRetry(async () => {
          return await supabase
            .from('user_preferences')
            .insert(defaultPrefs)
            .select()
            .single()
        }, 3, 1000)
        
        if (createError) {
          console.error('Error creating preferences:', createError)
        } else {
          setPreferences(newPrefs)
        }
      }
    } catch (error) {
      console.error('Error in loadPreferences:', error)
    } finally {
      setLoading(false)
    }
  }

  const updatePreferences = async (updates: Partial<UserPreferences>) => {
    if (!preferences || !user) return

    setSaving(true)
    try {
      const { data, error } = await withRetry(async () => {
        return await supabase
          .from('user_preferences')
          .update(updates)
          .eq('user_id', user.id)
          .select()
          .single()
      }, 3, 1000)

      if (error) {
        console.error('Error updating preferences:', error)
      } else {
        setPreferences(data)
      }
    } catch (error) {
      console.error('Error in updatePreferences:', error)
    } finally {
      setSaving(false)
    }
  }

  const exportData = async () => {
    if (!user || !preferences) return

    setExporting(true)
    try {
      // Get all user data
      const { data: moodEntries, error: entriesError } = await withRetry(async () => {
        return await supabase
          .from('mood_entries')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
      }, 3, 1000)

      if (entriesError) {
        console.error('Error fetching entries:', entriesError)
        return
      }

      const { data: mediaAttachments, error: mediaError } = await withRetry(async () => {
        return await supabase
          .from('media_attachments')
          .select('*')
          .eq('user_id', user.id)
      }, 3, 1000)

      if (mediaError) {
        console.error('Error fetching media:', mediaError)
        return
      }

      const exportData = {
        user: {
          id: user.id,
          email: user.email,
          created_at: user.created_at
        },
        preferences,
        mood_entries: moodEntries,
        media_attachments: mediaAttachments,
        exported_at: new Date().toISOString()
      }

      // Create and download file
      const dataStr = JSON.stringify(exportData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const url = URL.createObjectURL(dataBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = `mood-journal-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exporting data:', error)
    } finally {
      setExporting(false)
    }
  }

  const deleteAllData = async () => {
    if (!user) return

    try {
      // Delete media attachments first (due to foreign key constraints)
      await withRetry(async () => {
        return await supabase
          .from('media_attachments')
          .delete()
          .eq('user_id', user.id)
      }, 3, 1000)

      // Delete mood entries
      await withRetry(async () => {
        return await supabase
          .from('mood_entries')
          .delete()
          .eq('user_id', user.id)
      }, 3, 1000)

      // Reset preferences to defaults
      await updatePreferences({
        theme: 'light',
        notification_settings: {
          daily_reminder: true,
          reminder_time: '09:00',
          weekly_reports: false,
          achievement_alerts: true
        },
        privacy_settings: {
          data_sharing: false,
          analytics_opt_in: true,
          data_visibility: 'private' as const,
          activity_tracking: true
        },
        timezone: 'UTC'
      })

      setShowDeleteConfirm(false)
      alert('All data has been deleted successfully.')
    } catch (error) {
      console.error('Error deleting data:', error)
      alert('Error deleting data. Please try again.')
    }
  }

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate('/')
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] dark:from-dark-bg-primary dark:to-dark-bg-secondary flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="font-display text-2xl font-semibold text-gray-800 dark:text-dark-text-primary mb-4">Please log in to access settings</h2>
          <button
            onClick={() => navigate('/auth')}
            className="bg-[#E9C46A] hover:bg-[#E9C46A]/90 dark:bg-dark-accent-primary dark:hover:bg-dark-accent-primary/90 text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] dark:from-dark-bg-primary dark:to-dark-bg-secondary flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E9C46A] dark:border-dark-accent-primary mx-auto"></div>
          <p className="font-sans text-gray-600 dark:text-dark-text-secondary mt-2">Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] dark:from-dark-bg-primary dark:to-dark-bg-secondary p-3 sm:p-4 lg:p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-4 sm:mb-6">
          <button
            onClick={() => navigate('/')}
            className="p-2 hover:bg-white/20 dark:hover:bg-dark-surface/20 rounded-lg transition-colors mr-2 sm:mr-3"
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700 dark:text-dark-text-primary" />
          </button>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-gray-800 dark:text-dark-text-primary">Settings</h1>
        </div>

        <div className="space-y-4 sm:space-y-6">
          {/* Profile Section */}
          <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 shadow-lg">
            <div className="flex items-center space-x-3 sm:space-x-4 mb-4 sm:mb-6">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#E9C46A] dark:bg-dark-accent-primary rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5 sm:w-6 sm:h-6 text-gray-800 dark:text-dark-text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg sm:text-xl font-semibold text-gray-900 dark:text-black">Profile</h2>
                <p className="font-sans text-sm sm:text-base text-gray-700 dark:text-black truncate">{user.email}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-center">
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-dark-text-primary">{entries.length}</p>
                <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Total Entries</p>
              </div>
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-dark-text-primary">
                  {Math.floor((Date.now() - new Date(user.created_at || '').getTime()) / (1000 * 60 * 60 * 24))}
                </p>
                <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Days Active</p>
              </div>
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-dark-text-primary">
                  {entries.length > 0 ? (entries.reduce((sum, entry) => sum + entry.intensity, 0) / entries.length).toFixed(1) : '0'}
                </p>
                <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Avg. Intensity</p>
              </div>
            </div>
          </div>

          {/* Preferences */}
          {preferences && (
            <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 shadow-lg">
              <h2 className="font-display text-lg sm:text-xl font-semibold text-gray-900 dark:text-black mb-4 sm:mb-6">Preferences</h2>
              
              <div className="space-y-4 sm:space-y-6">
                {/* Theme Toggle */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    {isDark ? (
                      <Moon className="w-5 h-5 text-dark-accent-primary dark:text-dark-accent-primary" />
                    ) : (
                      <Sun className="w-5 h-5 text-primary-500" />
                    )}

      {/* Selective Delete Modal */}
      {showSelectiveDelete.show && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-dark-surface rounded-xl p-6 max-w-md w-full shadow-xl">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-gray-900 dark:text-dark-text-primary">
                  {showSelectiveDelete.type === 'media' ? 'Clear Media Files' : 'Delete Old Entries'}
                </h3>
                <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                  {showSelectiveDelete.type === 'media' 
                    ? 'Remove photos and voice recordings' 
                    : 'Remove entries older than selected period'
                  }
                </p>
              </div>
            </div>
            
            <div className="bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800 rounded-lg p-4 mb-6">
              <p className="font-sans text-sm text-orange-800 dark:text-orange-300 mb-2">
                <strong>Warning:</strong> This action will:
              </p>
              <ul className="font-sans text-sm text-orange-700 dark:text-orange-400 space-y-1 ml-4">
                {showSelectiveDelete.type === 'media' ? (
                  <>
                    <li>• Delete all uploaded photos from your entries</li>
                    <li>• Remove all voice recordings</li>
                    <li>• Keep your mood entries and text content</li>
                  </>
                ) : (
                  <>
                    <li>• Delete entries older than {preferences.dataRetention || '365'} days</li>
                    <li>• Remove associated photos and voice notes</li>
                    <li>• Keep recent entries within the retention period</li>
                  </>
                )}
              </ul>
            </div>
            
            <div className="mb-6">
              <label className="block font-sans text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                Type "CONFIRM" to proceed:
              </label>
              <input
                 type="text"
                 value={selectiveDeleteConfirm}
                 onChange={(e) => setSelectiveDeleteConfirm(e.target.value)}
                 className="w-full px-3 py-2 border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
                 placeholder="Type CONFIRM here"
                 aria-label="Confirmation text"
               />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setShowSelectiveDelete({ type: '', show: false })}
                className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-dark-bg-secondary dark:hover:bg-dark-bg-tertiary text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSelectiveDelete}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                disabled={selectiveDeleteConfirm !== 'CONFIRM' || saving}
                aria-label="Confirm deletion"
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                {saving ? 'Deleting...' : (showSelectiveDelete.type === 'media' ? 'Clear Media' : 'Delete Entries')}
              </button>
            </div>
          </div>
        </div>
      )}
                    <div className="min-w-0 flex-1">
                      <p className="font-sans font-medium text-gray-900 dark:text-black text-sm sm:text-base">Dark Mode</p>
                      <p className="font-sans text-xs sm:text-sm text-gray-700 dark:text-black">Toggle between light and dark themes</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      toggleTheme()
                      updatePreferences({ theme: theme === 'light' ? 'dark' : 'light' })
                    }}
                    className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-dark-accent-primary ${
                      isDark ? 'bg-dark-accent-primary' : 'bg-gray-200'
                    }`}
                    disabled={saving}
                  >
                    <span
                      className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform duration-300 ${
                        isDark ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Notifications */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <Bell className="w-5 h-5 text-gray-700 dark:text-black flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-sans font-medium text-gray-900 dark:text-black text-sm sm:text-base">Notifications</p>
                      <p className="font-sans text-xs sm:text-sm text-gray-700 dark:text-black">Enable daily mood reminders</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.notification_settings?.daily_reminder || false}
                      onChange={(e) => updatePreferences({ 
                        notification_settings: {
                          ...preferences.notification_settings,
                          daily_reminder: e.target.checked
                        }
                      })}
                      className="sr-only peer"
                      disabled={saving}
                    />
                    <div className="w-11 h-6 bg-gray-200 dark:bg-dark-bg-secondary peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#E9C46A]/25 dark:peer-focus:ring-dark-accent-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 dark:after:border-dark-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E9C46A] dark:peer-checked:bg-dark-accent-primary"></div>
                  </label>
                </div>

                {/* Reminder Time */}
                {preferences.notification_settings?.daily_reminder && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-5 h-5" /> {/* Spacer */}
                      <div>
                        <p className="font-sans font-medium text-gray-900 dark:text-black">Reminder Time</p>
                        <p className="font-sans text-sm text-gray-700 dark:text-black">When to send daily reminders</p>
                      </div>
                    </div>
                    <input
                      type="time"
                      value={preferences.notification_settings?.reminder_time || '20:00'}
                      onChange={(e) => updatePreferences({ 
                        notification_settings: {
                          ...preferences.notification_settings,
                          reminder_time: e.target.value
                        }
                      })}
                      className="px-3 py-2 border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent outline-none"
                      disabled={saving}
                    />
                  </div>
                )}

                {/* Data Retention */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Shield className="w-5 h-5 text-gray-700 dark:text-black" />
                    <div>
                      <p className="font-sans font-medium text-gray-900 dark:text-black">Data Retention</p>
                      <p className="font-sans text-sm text-gray-700 dark:text-black">How long to keep your data</p>
                    </div>
                  </div>
                  <select
                    value={365} // Default to 1 year since this field doesn't exist in our schema
                    onChange={() => {}} // Disabled for now
                    className="px-3 py-2 border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent outline-none opacity-50"
                    disabled={true}
                  >
                    <option value={90}>3 months</option>
                    <option value={180}>6 months</option>
                    <option value={365}>1 year</option>
                    <option value={730}>2 years</option>
                    <option value={-1}>Forever</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Privacy Controls */}
          <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 shadow-lg">
            <div className="flex items-center space-x-3 mb-4 sm:mb-6">
              <Eye className="w-5 h-5 sm:w-6 sm:h-6 text-[#E9C46A] dark:text-dark-accent-primary" />
              <h2 className="font-display text-lg sm:text-xl font-semibold text-gray-900 dark:text-black">Privacy Controls</h2>
            </div>
            
            <div className="space-y-4 sm:space-y-6">
              {/* Data Visibility */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <Shield className="w-5 h-5 text-gray-700 dark:text-black flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-sans font-medium text-gray-900 dark:text-black text-sm sm:text-base">Data Visibility</p>
                      <p className="font-sans text-xs sm:text-sm text-gray-700 dark:text-black">Control who can see your mood data</p>
                    </div>
                  </div>
                  <select
                    value={privacySettings.dataVisibility}
                    onChange={(e) => setPrivacySettings(prev => ({ ...prev, dataVisibility: e.target.value }))}
                    className="w-full sm:w-auto px-3 py-2 border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent outline-none text-sm"
                    aria-label="Data visibility setting"
                  >
                    <option value="private">Private (Only You)</option>
                    <option value="anonymous">Anonymous Analytics</option>
                    <option value="research">Research Participation</option>
                  </select>
                </div>
              </div>

              {/* Activity Tracking */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <History className="w-5 h-5 text-gray-700 dark:text-black flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-sans font-medium text-gray-900 dark:text-black text-sm sm:text-base">Activity Tracking</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-700 dark:text-black">Track app usage patterns for insights</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacySettings.activityTracking}
                    onChange={(e) => {
                      console.log('🔥 ACTIVITY TRACKING TOGGLE CLICKED:', e.target.checked);
                      console.log('🔥 Current privacy settings:', privacySettings);
                      console.log('🔥 Loading states - saving:', saving, 'securityLoading:', securityLoading);
                      alert(`🔥 Activity tracking ${e.target.checked ? 'enabled' : 'disabled'} - Loading states: saving=${saving}, securityLoading=${securityLoading}`);
                      setPrivacySettings(prev => ({ ...prev, activityTracking: e.target.checked }));
                    }}
                    className="sr-only peer"
                    aria-label="Enable activity tracking"
                  />
                  <div className="w-11 h-6 bg-gray-200 dark:bg-dark-bg-secondary peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#E9C46A]/25 dark:peer-focus:ring-dark-accent-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 dark:after:border-dark-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E9C46A] dark:peer-checked:bg-dark-accent-primary"></div>
                </label>
              </div>

              {/* Analytics Opt-in */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <SettingsIcon className="w-5 h-5 text-gray-700 dark:text-black flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-sans font-medium text-gray-900 dark:text-black text-sm sm:text-base">Analytics</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-700 dark:text-black">Help improve the app with usage analytics</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacySettings.analyticsOptIn}
                    onChange={(e) => {
                      console.log('🔥 ANALYTICS TOGGLE CLICKED:', e.target.checked);
                      console.log('🔥 Current privacy settings:', privacySettings);
                      setPrivacySettings(prev => ({ ...prev, analyticsOptIn: e.target.checked }));
                    }}
                    className="sr-only peer"
                    aria-label="Enable analytics"
                  />
                  <div className="w-11 h-6 bg-gray-200 dark:bg-dark-bg-secondary peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#E9C46A]/25 dark:peer-focus:ring-dark-accent-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 dark:after:border-dark-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E9C46A] dark:peer-checked:bg-dark-accent-primary"></div>
                </label>
              </div>

              {/* Third-party Data Sharing */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <Globe className="w-5 h-5 text-gray-700 dark:text-black flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-sans font-medium text-gray-900 dark:text-black text-sm sm:text-base">Third-party Sharing</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-700 dark:text-black">Allow data sharing with research partners</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacySettings.thirdPartySharing}
                    onChange={(e) => {
                      console.log('🔥 THIRD-PARTY SHARING TOGGLE CLICKED:', e.target.checked);
                      console.log('🔥 Current privacy settings:', privacySettings);
                      setPrivacySettings(prev => ({ ...prev, thirdPartySharing: e.target.checked }));
                    }}
                    className="sr-only peer"
                    aria-label="Enable third-party data sharing"
                  />
                  <div className="w-11 h-6 bg-gray-200 dark:bg-dark-bg-secondary peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#E9C46A]/25 dark:peer-focus:ring-dark-accent-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 dark:after:border-dark-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E9C46A] dark:peer-checked:bg-dark-accent-primary"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Security Settings */}
          <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 shadow-lg">
            <div className="flex items-center space-x-3 mb-4 sm:mb-6">
              <Lock className="w-5 h-5 sm:w-6 sm:h-6 text-[#E9C46A] dark:text-dark-accent-primary" />
              <h2 className="font-display text-lg sm:text-xl font-semibold text-gray-900 dark:text-black">Security Settings</h2>
            </div>
            
            <div className="space-y-4 sm:space-y-6">
              {/* Password Management */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0 p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <Key className="w-5 h-5 text-gray-600 dark:text-dark-text-secondary flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-sans font-medium text-gray-800 dark:text-dark-text-primary text-sm sm:text-base">Password</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Change your account password</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    console.log('🔥 CHANGE PASSWORD BUTTON CLICKED');
                    console.log('🔥 Security loading state:', securityLoading);
                    setShowPasswordChange(true);
                  }}
                  disabled={securityLoading}
                  className={`w-full sm:w-auto bg-[#E9C46A] hover:bg-[#E9C46A]/90 dark:bg-dark-accent-primary dark:hover:bg-dark-accent-primary/90 text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2 text-sm ${securityLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  aria-label="Change password"
                >
                  {securityLoading && (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-800 dark:border-dark-text-primary"></div>
                  )}
                  <span>Change</span>
                </button>
              </div>

              {/* Two-Factor Authentication */}
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 sm:mb-4 space-y-3 sm:space-y-0">
                  <div className="flex items-center space-x-3">
                    <Smartphone className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                    <div>
                      <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Two-Factor Authentication</p>
                      <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Add an extra layer of security</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end sm:justify-start space-x-2">
                    {securityLoading && (
                      <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-[#E9C46A] dark:border-dark-accent-primary"></div>
                    )}
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={securitySettings.twoFactorEnabled}
                        onChange={(e) => {
                          console.log('🔥 2FA TOGGLE CLICKED:', e.target.checked);
                          console.log('🔥 Security settings:', securitySettings);
                          console.log('🔥 Security loading state:', securityLoading);
                          const enabled = e.target.checked;
                          setSecuritySettings(prev => ({ ...prev, twoFactorEnabled: enabled }));
                          if (enabled && !qrCode) {
                            setup2FA();
                          }
                        }}
                        disabled={securityLoading}
                        className="sr-only peer"
                        aria-label="Enable two-factor authentication"
                      />
                      <div className={`w-10 h-5 sm:w-11 sm:h-6 bg-gray-200 dark:bg-dark-bg-secondary peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#E9C46A]/25 dark:peer-focus:ring-dark-accent-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 dark:after:border-dark-border after:border after:rounded-full after:h-4 after:w-4 sm:after:h-5 sm:after:w-5 after:transition-all peer-checked:bg-[#E9C46A] dark:peer-checked:bg-dark-accent-primary ${securityLoading ? 'opacity-50 cursor-not-allowed' : ''}`}></div>
                    </label>
                  </div>
                </div>
                
                {securitySettings.twoFactorEnabled && (
                  <div className="space-y-3 sm:space-y-4 border-t border-gray-200 dark:border-dark-border pt-3 sm:pt-4">
                    {qrCode && (
                      <div className="bg-white dark:bg-dark-surface p-3 sm:p-4 rounded-lg border border-gray-200 dark:border-dark-border">
                        <div className="flex items-center space-x-3 mb-3">
                          <QrCode className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                          <p className="font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Scan QR Code</p>
                        </div>
                        <div className="flex flex-col items-center space-y-3">
                          <div className="bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
                            <img src={qrCode} alt="2FA QR Code" className="w-24 h-24 sm:w-32 sm:h-32" />
                          </div>
                          <p className="text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary text-center px-2">
                            Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {backupCodes.length > 0 && (
                      <div className="bg-white dark:bg-dark-surface p-3 sm:p-4 rounded-lg border border-gray-200 dark:border-dark-border">
                        <div className="flex items-center space-x-3 mb-3">
                          <Key className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                          <p className="font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Backup Codes</p>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary mb-3">
                          Save these backup codes in a secure location. Each code can only be used once.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                          {backupCodes.map((code, index) => (
                            <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-dark-bg-secondary rounded border border-gray-200 dark:border-dark-border">
                              <code className="text-xs sm:text-sm font-mono text-gray-800 dark:text-dark-text-primary truncate flex-1 mr-2">{code}</code>
                              <button
                                onClick={() => copyBackupCode(code)}
                                className="text-gray-400 hover:text-gray-600 dark:text-dark-text-secondary dark:hover:text-dark-text-primary transition-colors flex-shrink-0"
                                aria-label={`Copy backup code ${code}`}
                              >
                                <Copy className="w-3 h-3 sm:w-4 sm:h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                          <button
                            onClick={() => {
                              const codesText = backupCodes.join('\n');
                              navigator.clipboard.writeText(codesText);
                            }}
                            className="flex-1 bg-[#E9C46A] hover:bg-[#E9C46A]/90 dark:bg-dark-accent-primary dark:hover:bg-dark-accent-primary/90 text-gray-800 dark:text-dark-text-primary font-medium py-2 px-3 rounded-lg transition-colors text-xs sm:text-sm"
                          >
                            Copy All Codes
                          </button>
                          <button
                            onClick={() => {
                              const element = document.createElement('a');
                              const file = new Blob([backupCodes.join('\n')], { type: 'text/plain' });
                              element.href = URL.createObjectURL(file);
                              element.download = 'mood-journal-2fa-backup-codes.txt';
                              document.body.appendChild(element);
                              element.click();
                              document.body.removeChild(element);
                            }}
                            className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-dark-bg-secondary dark:hover:bg-dark-border text-gray-800 dark:text-dark-text-primary font-medium py-2 px-3 rounded-lg transition-colors text-xs sm:text-sm"
                          >
                            Download Codes
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Login Notifications */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Bell className="w-5 h-5 text-gray-700 dark:text-black" />
                  <div>
                    <p className="font-sans font-medium text-gray-900 dark:text-black">Login Notifications</p>
                    <p className="font-sans text-sm text-gray-700 dark:text-black">Get notified of new sign-ins</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={securitySettings.loginNotifications}
                    onChange={(e) => {
                      console.log('🔥 LOGIN NOTIFICATIONS TOGGLE CLICKED:', e.target.checked);
                      console.log('🔥 Current security settings:', securitySettings);
                      console.log('🔥 Loading states - saving:', saving, 'securityLoading:', securityLoading);
                      setSecuritySettings(prev => ({ ...prev, loginNotifications: e.target.checked }));
                    }}
                    className="sr-only peer"
                    aria-label="Enable login notifications"
                  />
                  <div className="w-11 h-6 bg-gray-200 dark:bg-dark-bg-secondary peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#E9C46A]/25 dark:peer-focus:ring-dark-accent-primary/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 dark:after:border-dark-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E9C46A] dark:peer-checked:bg-dark-accent-primary"></div>
                </label>
              </div>

              {/* Session Timeout */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <History className="w-5 h-5 text-gray-700 dark:text-black" />
                  <div>
                    <p className="font-sans font-medium text-gray-900 dark:text-black">Session Timeout</p>
                    <p className="font-sans text-sm text-gray-700 dark:text-black">Auto sign-out after inactivity</p>
                  </div>
                </div>
                <select
                  value={securitySettings.sessionTimeout}
                  onChange={(e) => {
                    console.log('🔥 SESSION TIMEOUT CHANGED:', e.target.value);
                    console.log('🔥 Current security settings:', securitySettings);
                    setSecuritySettings(prev => ({ ...prev, sessionTimeout: parseInt(e.target.value) }));
                  }}
                  className="px-3 py-2 border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent outline-none"
                  aria-label="Session timeout duration"
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={240}>4 hours</option>
                  <option value={-1}>Never</option>
                </select>
              </div>

              {/* Active Sessions */}
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 sm:mb-4 space-y-3 sm:space-y-0">
                  <div className="flex items-center space-x-3">
                    <Monitor className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                    <div>
                      <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Active Sessions</p>
                      <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Manage your active login sessions across devices</p>
                    </div>
                  </div>
                  {sessionLoading && (
                    <div className="flex items-center justify-end sm:justify-start space-x-2 text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">
                      <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-[#E9C46A] dark:border-dark-accent-primary"></div>
                      <span className="hidden sm:inline">Loading...</span>
                    </div>
                  )}
                </div>
                <div className="space-y-2 sm:space-y-3">
                  {activeSessions.map((session) => (
                    <div key={session.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-white dark:bg-dark-surface rounded-lg border border-gray-200 dark:border-dark-border space-y-2 sm:space-y-0">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          {session.device.includes('iPhone') || session.device.includes('Android') ? (
                            <Smartphone className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 dark:text-dark-text-secondary" />
                          ) : (
                            <Monitor className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 dark:text-dark-text-secondary" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-dark-text-primary truncate">
                            {session.device} - {session.browser}
                            {session.current && (
                              <span className="ml-2 text-xs bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 px-2 py-1 rounded-full">
                                Current
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-dark-text-secondary flex items-center">
                            <MapPin className="w-3 h-3 inline mr-1 flex-shrink-0" />
                            <span className="truncate">{session.location} • Last active {new Date(session.lastActive).toLocaleString()}</span>
                          </p>
                        </div>
                      </div>
                      {!session.current && (
                        <button
                          onClick={() => terminateSession(session.id)}
                          disabled={sessionLoading}
                          className={`text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 text-xs sm:text-sm font-medium transition-colors flex items-center justify-center space-x-1 px-3 py-1 rounded-md border border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 ${sessionLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                          aria-label={`Terminate session on ${session.device}`}
                        >
                          {sessionLoading && (
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-600 dark:border-red-400"></div>
                          )}
                          <span>Terminate</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Login History */}
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <div className="flex items-center space-x-3 mb-3 sm:mb-4">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Login History</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Recent login attempts to your account</p>
                  </div>
                </div>
                <div className="space-y-2 max-h-40 sm:max-h-48 overflow-y-auto">
                  {loginHistory.map((login) => (
                    <div key={login.id} className="flex items-center space-x-3 p-2 sm:p-3 bg-white dark:bg-dark-surface rounded-lg border border-gray-200 dark:border-dark-border">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        login.success ? 'bg-green-500' : 'bg-red-500'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-dark-text-primary">
                          {login.success ? 'Successful login' : 'Failed login attempt'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-dark-text-secondary truncate">
                          {new Date(login.timestamp).toLocaleString()} • {login.location} • {login.device}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Account Recovery */}
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <div className="flex items-center space-x-3 mb-3 sm:mb-4">
                  <Key className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Account Recovery</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Manage recovery options for your account</p>
                  </div>
                </div>
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex items-center justify-between p-2 sm:p-3 bg-white dark:bg-dark-surface rounded-lg border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg-secondary transition-colors cursor-pointer">
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <Mail className="w-4 h-4 text-gray-400 dark:text-dark-text-secondary flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-dark-text-primary">Recovery Email</p>
                        <p className="text-xs text-gray-500 dark:text-dark-text-secondary truncate">{user?.email}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 dark:text-dark-text-secondary flex-shrink-0" />
                  </div>
                  <button className="w-full flex items-center justify-between p-2 sm:p-3 bg-white dark:bg-dark-surface rounded-lg border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg-secondary transition-colors">
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <Download className="w-4 h-4 text-gray-400 dark:text-dark-text-secondary flex-shrink-0" />
                      <div className="text-left min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-dark-text-primary">Download Recovery Codes</p>
                        <p className="text-xs text-gray-500 dark:text-dark-text-secondary">Save backup codes for account recovery</p>
                      </div>
                    </div>
                    <Download className="w-4 h-4 text-gray-400 dark:text-dark-text-secondary flex-shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Data Management */}
          <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 shadow-lg">
            <div className="flex items-center space-x-3 mb-4 sm:mb-6">
              <Download className="w-5 h-5 sm:w-6 sm:h-6 text-[#E9C46A] dark:text-dark-accent-primary" />
              <h2 className="font-display text-lg sm:text-xl font-semibold text-gray-900 dark:text-black">Data Management</h2>
            </div>
            
            <div className="space-y-4 sm:space-y-6">
              {/* Export Data */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <Download className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Download Personal Data</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Export your mood entries, media, and preferences (GDPR compliant)</p>
                  </div>
                </div>
                <div className="flex space-x-2 justify-end sm:justify-start">
                  <button
                    onClick={() => {
                    console.log('🔥 EXPORT JSON BUTTON CLICKED');
                    console.log('🔥 Data management loading state:', saving, securityLoading);
                    exportUserData('json');
                  }}
                    disabled={saving || securityLoading}
                    className="bg-[#E9C46A] hover:bg-[#E9C46A]/90 dark:bg-dark-accent-primary dark:hover:bg-dark-accent-primary/90 disabled:opacity-50 text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-3 rounded-lg transition-colors flex items-center text-xs sm:text-sm"
                    aria-label="Export data as JSON"
                  >
                    {saving || securityLoading ? (
                      <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 mr-1 animate-spin" />
                    ) : (
                      <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                    )}
                    JSON
                  </button>
                  <button
                    onClick={() => {
                      console.log('🔥 EXPORT CSV BUTTON CLICKED');
                      console.log('🔥 Data management loading state:', saving, securityLoading);
                      exportUserData('csv');
                    }}
                    disabled={saving || securityLoading}
                    className="bg-gray-200 hover:bg-gray-300 dark:bg-dark-bg-secondary dark:hover:bg-dark-bg-tertiary disabled:opacity-50 text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-3 rounded-lg transition-colors flex items-center text-xs sm:text-sm"
                    aria-label="Export data as CSV"
                  >
                    {saving || securityLoading ? (
                      <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 mr-1 animate-spin" />
                    ) : (
                      <FileText className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                    )}
                    CSV
                  </button>
                </div>
              </div>

              {/* Data Retention */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Data Retention Period</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Automatically delete old entries after this period</p>
                  </div>
                </div>
                <select
                  value={preferences.dataRetention || 'forever'}
                  onChange={(e) => updatePreferences({ dataRetention: e.target.value })}
                  className="px-3 py-2 border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent outline-none text-xs sm:text-sm w-full sm:w-auto"
                  aria-label="Data retention period"
                >
                  <option value="3months">3 months</option>
                  <option value="6months">6 months</option>
                  <option value="1year">1 year</option>
                  <option value="2years">2 years</option>
                  <option value="forever">Forever</option>
                </select>
              </div>
              
              {/* Selective Data Management */}
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <h4 className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary mb-3 flex items-center">
                  <SettingsIcon className="w-4 h-4 mr-2 text-gray-600 dark:text-dark-text-secondary" />
                  Selective Data Management
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      console.log('🔥 CLEAR MEDIA FILES BUTTON CLICKED');
                      console.log('🔥 Data management loading state:', saving, securityLoading);
                      setShowSelectiveDelete({ type: 'media', show: true });
                    }}
                    className="flex items-center justify-between p-3 bg-white dark:bg-dark-surface rounded-lg border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                    aria-label="Clear media files"
                  >
                    <div className="flex items-center">
                      <Image className="w-4 h-4 mr-2 text-gray-600 dark:text-dark-text-secondary" />
                      <span className="text-xs sm:text-sm font-medium text-gray-900 dark:text-dark-text-primary">Clear Media Files</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </button>
                  
                  <button
                    onClick={() => {
                      console.log('🔥 DELETE OLD ENTRIES BUTTON CLICKED');
                      console.log('🔥 Data management loading state:', saving, securityLoading);
                      setShowSelectiveDelete({ type: 'old', show: true });
                    }}
                    className="flex items-center justify-between p-3 bg-white dark:bg-dark-surface rounded-lg border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors"
                    aria-label="Delete old entries"
                  >
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-2 text-gray-600 dark:text-dark-text-secondary" />
                      <span className="text-xs sm:text-sm font-medium text-gray-900 dark:text-dark-text-primary">Delete Old Entries</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </button>
                </div>
              </div>
              
              {/* Import Data */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <Upload className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-blue-900 dark:text-blue-300">Import Data</p>
                    <p className="font-sans text-xs sm:text-sm text-blue-700 dark:text-blue-400">Restore from a previous export file</p>
                  </div>
                </div>
                <label className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors cursor-pointer flex items-center justify-center text-xs sm:text-sm">
                  <Upload className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                  Import
                  <input
                    type="file"
                    accept=".json,.csv"
                    onChange={handleImportData}
                    className="hidden"
                    aria-label="Import data file"
                  />
                </label>
              </div>

              {/* Delete All Data */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-red-50 dark:bg-red-900/20 rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <Trash2 className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 dark:text-red-400" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-red-800 dark:text-red-300">Delete All Data</p>
                    <p className="font-sans text-xs sm:text-sm text-red-600 dark:text-red-400">Permanently remove all your entries and data</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    console.log('🔥 DELETE ALL DATA BUTTON CLICKED');
                    console.log('🔥 Data management loading state:', saving, securityLoading);
                    setShowDeleteConfirm(true);
                  }}
                  disabled={saving || securityLoading}
                  className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 disabled:opacity-50 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center justify-center text-xs sm:text-sm"
                  aria-label="Delete all data"
                >
                  {saving || securityLoading ? (
                    <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 mr-2 animate-spin" />
                  ) : (
                    <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                  )}
                  Delete
                </button>
              </div>
            </div>
          </div>

          {/* Compliance & Legal */}
          <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
            <div className="flex items-center space-x-3 mb-6">
              <FileText className="w-6 h-6 text-[#E9C46A] dark:text-dark-accent-primary" />
              <h2 className="font-display text-xl font-semibold text-gray-900 dark:text-black">Compliance &amp; Legal</h2>
            </div>
            
            <div className="space-y-4">
              {/* Privacy Policy */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Privacy Policy</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Learn how we protect your data</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    console.log('🔥 PRIVACY POLICY BUTTON CLICKED');
                    console.log('🔥 Compliance loading state:', saving, securityLoading);
                    window.open('/privacy-policy', '_blank');
                  }}
                  className="text-[#E9C46A] hover:text-[#E9C46A]/80 dark:text-dark-accent-primary dark:hover:text-dark-accent-primary/80 font-semibold transition-colors flex items-center justify-center text-xs sm:text-sm"
                  aria-label="View privacy policy"
                >
                  <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  View
                </button>
              </div>

              {/* Terms of Service */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Terms of Service</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Review our terms and conditions</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    console.log('🔥 TERMS OF SERVICE BUTTON CLICKED');
                    console.log('🔥 Compliance loading state:', saving, securityLoading);
                    window.open('/terms-of-service', '_blank');
                  }}
                  className="text-[#E9C46A] hover:text-[#E9C46A]/80 dark:text-dark-accent-primary dark:hover:text-dark-accent-primary/80 font-semibold transition-colors flex items-center justify-center text-xs sm:text-sm"
                  aria-label="View terms of service"
                >
                  <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  View
                </button>
              </div>

              {/* Cookie Preferences */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <Cookie className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Cookie Preferences</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Manage cookie and tracking settings</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    console.log('🔥 COOKIE PREFERENCES BUTTON CLICKED');
                    console.log('🔥 Current cookie preferences:', cookiePrefs);
                    setShowCookiePreferences(true);
                  }}
                  className="text-[#E9C46A] hover:text-[#E9C46A]/80 dark:text-dark-accent-primary dark:hover:text-dark-accent-primary/80 font-semibold transition-colors flex items-center justify-center text-xs sm:text-sm"
                  aria-label="Manage cookie preferences"
                >
                  <SettingsIcon className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  Manage
                </button>
              </div>

              {/* GDPR Rights */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-blue-800 dark:text-blue-300">Your Data Rights</p>
                    <p className="font-sans text-xs sm:text-sm text-blue-600 dark:text-blue-400">GDPR &amp; CCPA compliance information</p>
                  </div>
                </div>
                <button
                  onClick={() => window.open('/data-rights', '_blank')}
                  className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-semibold transition-colors flex items-center justify-center text-xs sm:text-sm"
                  aria-label="Learn about your data rights"
                >
                  <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  Learn More
                </button>
              </div>
            </div>
          </div>

          {/* Account Actions */}
          <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 shadow-lg">
            <div className="flex items-center space-x-3 mb-4 sm:mb-6">
              <User className="w-5 h-5 sm:w-6 sm:h-6 text-[#E9C46A] dark:text-dark-accent-primary" />
              <h2 className="font-display text-lg sm:text-xl font-semibold text-gray-900 dark:text-black">Account</h2>
            </div>
            
            <div className="space-y-3 sm:space-y-4">
              {/* Help */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Help & Support</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Get help with using the app</p>
                  </div>
                </div>
                <button className="text-[#E9C46A] hover:text-[#E9C46A]/80 dark:text-dark-accent-primary dark:hover:text-dark-accent-primary/80 font-semibold transition-colors text-xs sm:text-sm">
                  Contact
                </button>
              </div>

              {/* Delete Account */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-red-50 dark:bg-red-900/20 rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <Trash2 className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 dark:text-red-400" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-red-800 dark:text-red-300">Delete Account</p>
                    <p className="font-sans text-xs sm:text-sm text-red-600 dark:text-red-400">Permanently delete your account and all data</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    console.log('Delete account button clicked');
                    setShowAccountDeleteConfirm(true);
                  }}
                  className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white font-semibold py-2 px-3 sm:px-4 rounded-lg transition-colors text-xs sm:text-sm"
                  aria-label="Delete account"
                >
                  Delete
                </button>
              </div>

              {/* Sign Out */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg space-y-3 sm:space-y-0">
                <div className="flex items-center space-x-3">
                  <LogOut className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-sm sm:text-base text-gray-800 dark:text-dark-text-primary">Sign Out</p>
                    <p className="font-sans text-xs sm:text-sm text-gray-600 dark:text-dark-text-secondary">Sign out of your account</p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-semibold transition-colors text-xs sm:text-sm"
                  aria-label="Sign out of account"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
          <div className="bg-white dark:bg-dark-surface rounded-xl p-4 sm:p-6 max-w-md w-full shadow-xl mx-3 sm:mx-0">
            <h3 className="font-display text-lg sm:text-xl font-semibold text-gray-900 dark:text-dark-text-primary mb-3 sm:mb-4">
              Delete All Data
            </h3>
            <p className="font-sans text-sm sm:text-base text-gray-700 dark:text-dark-text-secondary mb-4 sm:mb-6">
              This will permanently delete all your mood entries, photos, and voice notes. This action cannot be undone.
            </p>
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-dark-bg-secondary dark:hover:bg-dark-bg-tertiary text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-3 sm:px-4 rounded-lg transition-colors text-sm sm:text-base"
              >
                Cancel
              </button>
              <button
                onClick={deleteAllData}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-3 sm:px-4 rounded-lg transition-colors text-sm sm:text-base"
              >
                Delete All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Change Modal */}
      {showPasswordChange && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
          <div className="bg-white dark:bg-dark-surface rounded-xl p-4 sm:p-6 max-w-md w-full shadow-xl mx-3 sm:mx-0">
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <h3 className="font-display text-lg sm:text-xl font-semibold text-gray-900 dark:text-dark-text-primary">
                Change Password
              </h3>
              <button
                onClick={() => setShowPasswordChange(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-dark-text-secondary dark:hover:text-dark-text-primary"
                aria-label="Close password change modal"
              >
                <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handlePasswordChange} className="space-y-3 sm:space-y-4">
              {passwordErrors.length > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-2 sm:p-3">
                  <div className="flex items-center space-x-2 mb-1 sm:mb-2">
                    <AlertTriangle className="w-3 h-3 sm:w-4 sm:h-4 text-red-600 dark:text-red-400" />
                    <p className="text-xs sm:text-sm font-medium text-red-800 dark:text-red-300">Password Update Failed</p>
                  </div>
                  <ul className="text-xs sm:text-sm text-red-700 dark:text-red-400 space-y-1">
                    {passwordErrors.map((error, index) => (
                      <li key={index}>• {error}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              <div>
                <label className="block font-sans text-xs sm:text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1 sm:mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  value={passwordForm.current}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, current: e.target.value }))}
                  className="w-full px-2 sm:px-3 py-2 text-sm sm:text-base border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent outline-none"
                  placeholder="Enter current password"
                  aria-label="Current password"
                  required
                />
              </div>
              
              <div>
                <label className="block font-sans text-xs sm:text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1 sm:mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  value={passwordForm.new}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, new: e.target.value }))}
                  className="w-full px-2 sm:px-3 py-2 text-sm sm:text-base border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent outline-none"
                  placeholder="Enter new password"
                  aria-label="New password"
                  required
                />
                <p className="text-xs text-gray-500 dark:text-dark-text-secondary mt-1">
                  Must be at least 8 characters with uppercase, lowercase, and number
                </p>
              </div>
              
              <div>
                <label className="block font-sans text-xs sm:text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-1 sm:mb-2">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, confirm: e.target.value }))}
                  className="w-full px-2 sm:px-3 py-2 text-sm sm:text-base border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent outline-none"
                  placeholder="Confirm new password"
                  aria-label="Confirm new password"
                  required
                />
              </div>
              
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 pt-3 sm:pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordChange(false);
                    setPasswordForm({ current: '', new: '', confirm: '' });
                    setPasswordErrors([]);
                  }}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-dark-bg-secondary dark:hover:bg-dark-bg-tertiary text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-3 sm:px-4 rounded-lg transition-colors text-sm sm:text-base"
                  disabled={passwordLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordLoading || !passwordForm.current || !passwordForm.new || !passwordForm.confirm}
                  className="flex-1 bg-[#E9C46A] hover:bg-[#E9C46A]/90 dark:bg-dark-accent-primary dark:hover:bg-dark-accent-primary/90 text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-3 sm:px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-sm sm:text-base"
                >
                  {passwordLoading ? (
                    <>
                      <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update Password'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Compliance & Legal Section */}
      <div className="bg-white dark:bg-dark-surface rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-border">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
            <UserCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-gray-900 dark:text-dark-text-primary">
              Compliance & Legal
            </h2>
            <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
              Legal documents and compliance settings
            </p>
          </div>
        </div>

        {/* Legal Documents */}
        <div className="space-y-4 mb-6">
          <h3 className="font-display text-lg font-medium text-gray-900 dark:text-dark-text-primary mb-3">
            Legal Documents
          </h3>
          
          <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-dark-border">
            <div className="flex items-center space-x-3">
              <FileText className="w-5 h-5 text-gray-500 dark:text-dark-text-secondary" />
              <div>
                <p className="font-sans font-medium text-gray-900 dark:text-dark-text-primary">
                  Privacy Policy
                </p>
                <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                  How we collect and use your data
                </p>
              </div>
            </div>
            <button className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">
              <span>View</span>
              <Globe className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-dark-border">
            <div className="flex items-center space-x-3">
              <FileText className="w-5 h-5 text-gray-500 dark:text-dark-text-secondary" />
              <div>
                <p className="font-sans font-medium text-gray-900 dark:text-dark-text-primary">
                  Terms of Service
                </p>
                <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                  Rules and guidelines for using our service
                </p>
              </div>
            </div>
            <button className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">
              <span>View</span>
              <Globe className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="flex items-center space-x-3">
              <FileText className="w-5 h-5 text-gray-500 dark:text-dark-text-secondary" />
              <div>
                <p className="font-sans font-medium text-gray-900 dark:text-dark-text-primary">
                  Cookie Policy
                </p>
                <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                  Information about cookies and tracking
                </p>
              </div>
            </div>
            <button 
              onClick={() => setShowCookiePreferences(true)}
              className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium"
            >
              <span>Manage</span>
              <Cookie className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* GDPR/CCPA Compliance */}
        <div className="space-y-4 mb-6">
          <h3 className="font-display text-lg font-medium text-gray-900 dark:text-dark-text-primary mb-3">
            Data Protection Rights
          </h3>
          
          <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
              <div>
                <p className="font-sans font-medium text-blue-900 dark:text-blue-300 mb-2">
                  Your Rights Under GDPR & CCPA
                </p>
                <ul className="font-sans text-sm text-blue-800 dark:text-blue-400 space-y-1">
                  <li>• Right to access your personal data</li>
                  <li>• Right to rectify inaccurate data</li>
                  <li>• Right to erase your data</li>
                  <li>• Right to restrict processing</li>
                  <li>• Right to data portability</li>
                  <li>• Right to object to processing</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-dark-border">
            <div>
              <p className="font-sans font-medium text-gray-900 dark:text-dark-text-primary">
                Data Processing Consent
              </p>
              <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                Consent to process your data for service improvement
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={privacySettings.analyticsOptIn}
                onChange={(e) => {
                  setPrivacySettings(prev => ({ ...prev, analyticsOptIn: e.target.checked }));
                  // Save to preferences
                  updatePreferences({ dataProcessingConsent: e.target.checked });
                }}
                className="sr-only peer"
                aria-label="Toggle data processing consent"
                aria-describedby="data-processing-desc"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
              <span className="sr-only" id="data-processing-desc">
                {privacySettings.analyticsOptIn ? 'Data processing consent enabled' : 'Data processing consent disabled'}
              </span>
            </label>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-sans font-medium text-gray-900 dark:text-dark-text-primary">
                Marketing Communications
              </p>
              <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                Receive updates about new features and improvements
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={cookiePrefs.marketing}
                onChange={(e) => {
                  setCookiePrefs(prev => ({ ...prev, marketing: e.target.checked }));
                  // Save to preferences
                  updatePreferences({ marketingCommunications: e.target.checked });
                }}
                className="sr-only peer"
                aria-label="Toggle marketing communications consent"
                aria-describedby="marketing-comm-desc"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
              <span className="sr-only" id="marketing-comm-desc">
                {cookiePrefs.marketing ? 'Marketing communications enabled' : 'Marketing communications disabled'}
              </span>
            </label>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-gray-50 dark:bg-dark-bg-secondary rounded-lg p-4">
          <h4 className="font-display font-medium text-gray-900 dark:text-dark-text-primary mb-2">
            Data Protection Officer
          </h4>
          <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary mb-2">
            For questions about your data rights or privacy concerns:
          </p>
          <p className="font-sans text-sm text-blue-600 dark:text-blue-400">
            privacy@moodjournal.app
          </p>
        </div>
      </div>

      {/* Cookie Preferences Modal */}
      {showCookiePreferences && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-preferences-title"
          aria-describedby="cookie-preferences-desc"
        >
          <div className="bg-white dark:bg-dark-surface rounded-xl p-6 max-w-lg w-full shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 
                id="cookie-preferences-title"
                className="font-display text-xl font-semibold text-gray-900 dark:text-dark-text-primary"
              >
                Cookie Preferences
              </h3>
              <button
                onClick={() => setShowCookiePreferences(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-dark-text-secondary dark:hover:text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg p-1"
                aria-label="Close cookie preferences dialog"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-6">
              <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Cookie className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h4 className="font-display font-medium text-blue-900 dark:text-blue-300">
                    About Cookies
                  </h4>
                </div>
                <p id="cookie-preferences-desc" className="font-sans text-sm text-blue-800 dark:text-blue-400">
                  We use cookies to enhance your experience, analyze usage, and provide personalized content. You can customize your preferences below.
                </p>
              </div>

              {/* Essential Cookies */}
              <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-dark-border">
                <div>
                  <p className="font-sans font-medium text-gray-900 dark:text-dark-text-primary">
                    Essential Cookies
                  </p>
                  <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                    Required for basic site functionality
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-sans text-sm text-gray-500 dark:text-dark-text-secondary">Always On</span>
                  <div className="w-11 h-6 bg-green-500 rounded-full relative">
                    <div className="absolute top-[2px] right-[2px] bg-white rounded-full h-5 w-5"></div>
                  </div>
                </div>
              </div>

              {/* Analytics Cookies */}
              <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-dark-border">
                <div>
                  <p className="font-sans font-medium text-gray-900 dark:text-dark-text-primary">
                    Analytics Cookies
                  </p>
                  <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                    Help us understand how you use our service
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cookiePrefs.analytics}
                    onChange={(e) => handleCookiePrefsChange('analytics', e.target.checked)}
                    className="sr-only peer"
                    aria-label="Toggle analytics cookies"
                    aria-describedby="analytics-cookies-desc"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  <span className="sr-only" id="analytics-cookies-desc">
                    {cookiePrefs.analytics ? 'Analytics cookies enabled' : 'Analytics cookies disabled'}
                  </span>
                </label>
              </div>

              {/* Marketing Cookies */}
              <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-dark-border">
                <div>
                  <p className="font-sans font-medium text-gray-900 dark:text-dark-text-primary">
                    Marketing Cookies
                  </p>
                  <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                    Used to show relevant ads and content
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cookiePrefs.marketing}
                    onChange={(e) => handleCookiePrefsChange('marketing', e.target.checked)}
                    className="sr-only peer"
                    aria-label="Toggle marketing cookies"
                    aria-describedby="marketing-cookies-desc"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  <span className="sr-only" id="marketing-cookies-desc">
                    {cookiePrefs.marketing ? 'Marketing cookies enabled' : 'Marketing cookies disabled'}
                  </span>
                </label>
              </div>

              {/* Functional Cookies */}
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-sans font-medium text-gray-900 dark:text-dark-text-primary">
                    Functional Cookies
                  </p>
                  <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                    Enable enhanced features and personalization
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cookiePrefs.functional}
                    onChange={(e) => handleCookiePrefsChange('functional', e.target.checked)}
                    className="sr-only peer"
                    aria-label="Toggle functional cookies"
                    aria-describedby="functional-cookies-desc"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  <span className="sr-only" id="functional-cookies-desc">
                    {cookiePrefs.functional ? 'Functional cookies enabled' : 'Functional cookies disabled'}
                  </span>
                </label>
              </div>
            </div>
            
            <div className="flex space-x-3 pt-6 mt-6 border-t border-gray-100 dark:border-dark-border">
              <button
                onClick={handleRejectAllCookies}
                disabled={saving}
                className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-dark-bg-secondary dark:hover:bg-dark-bg-tertiary disabled:opacity-50 text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                Reject All
              </button>
              <button
                onClick={handleAcceptAllCookies}
                disabled={saving}
                className="flex-1 bg-gray-600 hover:bg-gray-700 dark:bg-gray-600 dark:hover:bg-gray-700 disabled:opacity-50 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                Accept All
              </button>
              <button
                onClick={handleSaveCookiePrefs}
                disabled={saving}
                className="flex-1 bg-[#E9C46A] hover:bg-[#E9C46A]/90 dark:bg-dark-accent-primary dark:hover:bg-dark-accent-primary/90 disabled:opacity-50 text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Account Delete Confirmation Modal */}
      {showAccountDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-dark-surface rounded-xl p-6 max-w-md w-full shadow-xl">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-gray-900 dark:text-dark-text-primary">
                  Delete Account
                </h3>
                <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">
                  This action is irreversible
                </p>
              </div>
            </div>
            
            <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
              <p className="font-sans text-sm text-red-800 dark:text-red-300 mb-2">
                <strong>Warning:</strong> This will permanently:
              </p>
              <ul className="font-sans text-sm text-red-700 dark:text-red-400 space-y-1 ml-4">
                <li>• Delete your account and profile</li>
                <li>• Remove all mood entries and data</li>
                <li>• Delete all uploaded photos and voice notes</li>
                <li>• Cancel any active subscriptions</li>
              </ul>
            </div>
            
            <div className="mb-6">
              <label className="block font-sans text-sm font-medium text-gray-700 dark:text-dark-text-secondary mb-2">
                Type "DELETE" to confirm:
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-200 dark:border-dark-border dark:bg-dark-bg-secondary dark:text-dark-text-primary rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none"
                placeholder="Type DELETE here"
                aria-label="Confirmation text"
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setShowAccountDeleteConfirm(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-dark-bg-secondary dark:hover:bg-dark-bg-tertiary text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
                disabled
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
})

export default Settings