import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, User, Download, Trash2, Moon, Sun, Bell, Shield, HelpCircle, LogOut } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useMoodEntries } from '../hooks/useMoodEntries'
import { useTheme } from '../hooks/useTheme'
import { supabase } from '../lib/supabase'
import { UserPreferences } from '../types'

const Settings: React.FC = () => {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const { entries } = useMoodEntries()
  const { theme, toggleTheme, isDark } = useTheme()
  const [preferences, setPreferences] = useState<UserPreferences | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (user) {
      loadPreferences()
    }
  }, [user])

  const loadPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', user?.id)
        .single()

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
            reminder_time: '20:00'
          },
          privacy_settings: {
            data_sharing: false,
            analytics: true
          },
          timezone: 'UTC'
        }
        
        const { data: newPrefs, error: createError } = await supabase
          .from('user_preferences')
          .insert(defaultPrefs)
          .select()
          .single()
        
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
      const { data, error } = await supabase
        .from('user_preferences')
        .update(updates)
        .eq('user_id', user.id)
        .select()
        .single()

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
      const { data: moodEntries, error: entriesError } = await supabase
        .from('mood_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (entriesError) {
        console.error('Error fetching entries:', entriesError)
        return
      }

      const { data: mediaAttachments, error: mediaError } = await supabase
        .from('media_attachments')
        .select('*')
        .eq('user_id', user.id)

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
      await supabase
        .from('media_attachments')
        .delete()
        .eq('user_id', user.id)

      // Delete mood entries
      await supabase
        .from('mood_entries')
        .delete()
        .eq('user_id', user.id)

      // Reset preferences to defaults
      await updatePreferences({
        theme: 'light',
        notification_settings: {
          daily_reminder: true,
          reminder_time: '20:00'
        },
        privacy_settings: {
          data_sharing: false,
          analytics: true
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
    <div className="min-h-screen bg-gradient-to-br from-[#F1FAEE] to-[#A8DADC] dark:from-dark-bg-primary dark:to-dark-bg-secondary p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-6">
          <button
            onClick={() => navigate('/')}
            className="p-2 hover:bg-white/20 dark:hover:bg-dark-surface/20 rounded-lg transition-colors mr-3"
          >
            <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-dark-text-primary" />
          </button>
          <h1 className="font-display text-2xl font-semibold text-gray-800 dark:text-dark-text-primary">Settings</h1>
        </div>

        <div className="space-y-6">
          {/* Profile Section */}
          <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
            <div className="flex items-center space-x-4 mb-6">
              <div className="w-12 h-12 bg-[#E9C46A] dark:bg-dark-accent-primary rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-gray-800 dark:text-dark-text-primary" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-gray-900 dark:text-black">Profile</h2>
                <p className="font-sans text-gray-700 dark:text-black">{user.email}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <p className="text-2xl font-bold text-gray-800 dark:text-dark-text-primary">{entries.length}</p>
                <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">Total Entries</p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <p className="text-2xl font-bold text-gray-800 dark:text-dark-text-primary">
                  {Math.floor((Date.now() - new Date(user.created_at || '').getTime()) / (1000 * 60 * 60 * 24))}
                </p>
                <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">Days Active</p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <p className="text-2xl font-bold text-gray-800 dark:text-dark-text-primary">
                  {entries.length > 0 ? (entries.reduce((sum, entry) => sum + entry.mood_intensity, 0) / entries.length).toFixed(1) : '0'}
                </p>
                <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">Avg. Intensity</p>
              </div>
            </div>
          </div>

          {/* Preferences */}
          {preferences && (
            <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
              <h2 className="font-display text-xl font-semibold text-gray-900 dark:text-black mb-6">Preferences</h2>
              
              <div className="space-y-6">
                {/* Theme Toggle */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {isDark ? (
                      <Moon className="w-5 h-5 text-dark-accent-primary dark:text-dark-accent-primary" />
                    ) : (
                      <Sun className="w-5 h-5 text-primary-500" />
                    )}
                    <div>
                      <p className="font-sans font-medium text-gray-900 dark:text-black">Dark Mode</p>
                      <p className="font-sans text-sm text-gray-700 dark:text-black">Toggle between light and dark themes</p>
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
                  <div className="flex items-center space-x-3">
                    <Bell className="w-5 h-5 text-gray-700 dark:text-black" />
                    <div>
                      <p className="font-sans font-medium text-gray-900 dark:text-black">Notifications</p>
                      <p className="font-sans text-sm text-gray-700 dark:text-black">Enable daily mood reminders</p>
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

          {/* Data Management */}
          <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
            <h2 className="font-display text-xl font-semibold text-gray-900 dark:text-black mb-6">Data Management</h2>
            
            <div className="space-y-4">
              {/* Export Data */}
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <Download className="w-5 h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-gray-800 dark:text-dark-text-primary">Export Data</p>
                    <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">Download all your mood journal data</p>
                  </div>
                </div>
                <button
                  onClick={exportData}
                  disabled={exporting}
                  className="bg-[#E9C46A] hover:bg-[#E9C46A]/90 dark:bg-dark-accent-primary dark:hover:bg-dark-accent-primary/90 disabled:opacity-50 text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg transition-colors"
                >
                  {exporting ? 'Exporting...' : 'Export'}
                </button>
              </div>

              {/* Delete All Data */}
              <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <div>
                    <p className="font-sans font-medium text-red-800 dark:text-red-300">Delete All Data</p>
                    <p className="font-sans text-sm text-red-600 dark:text-red-400">Permanently remove all your entries and data</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>

          {/* Account Actions */}
          <div className="bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
            <h2 className="font-display text-xl font-semibold text-gray-900 dark:text-black mb-6">Account</h2>
            
            <div className="space-y-4">
              {/* Help */}
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <HelpCircle className="w-5 h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-gray-800 dark:text-dark-text-primary">Help & Support</p>
                    <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">Get help with using the app</p>
                  </div>
                </div>
                <button className="text-[#E9C46A] hover:text-[#E9C46A]/80 dark:text-dark-accent-primary dark:hover:text-dark-accent-primary/80 font-semibold transition-colors">
                  Contact
                </button>
              </div>

              {/* Sign Out */}
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-bg-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <LogOut className="w-5 h-5 text-gray-600 dark:text-dark-text-secondary" />
                  <div>
                    <p className="font-sans font-medium text-gray-800 dark:text-dark-text-primary">Sign Out</p>
                    <p className="font-sans text-sm text-gray-600 dark:text-dark-text-secondary">Sign out of your account</p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-semibold transition-colors"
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-dark-surface rounded-xl p-6 max-w-md w-full border border-gray-200 dark:border-dark-border">
            <h3 className="font-display text-lg font-semibold text-gray-800 dark:text-dark-text-primary mb-4">Delete All Data</h3>
            <p className="font-sans text-gray-600 dark:text-dark-text-secondary mb-6">
              Are you sure you want to delete all your mood journal data? This action cannot be undone.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="font-sans flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-dark-bg-secondary dark:hover:bg-dark-bg-primary text-gray-800 dark:text-dark-text-primary font-semibold py-2 px-4 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={deleteAllData}
                className="font-sans flex-1 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
              >
                Delete All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Settings