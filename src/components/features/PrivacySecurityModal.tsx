import React, { useState, useEffect } from 'react'
import { X, Shield, Eye, Activity, BarChart3, Users, Key, Smartphone, Clock, Download, Trash2 } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'
import { supabase, withRetry, getConnectionStatus } from '../../lib/supabase'
import { TEXT } from '../../constants'

interface PrivacySecurityModalProps {
  isOpen: boolean
  onClose: () => void
}

interface PrivacySettings {
  dataVisibility: 'private' | 'friends' | 'public'
  activityTracking: boolean
  analyticsOptIn: boolean
  thirdPartySharing: boolean
}

interface SecuritySettings {
  twoFactorEnabled: boolean
  loginNotifications: boolean
  sessionTimeout: number
}

const PrivacySecurityModal: React.FC<PrivacySecurityModalProps> = React.memo(({ isOpen, onClose }) => {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<'privacy' | 'security' | 'data'>('privacy')
  const [isLoading, setIsLoading] = useState(false)
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>({
    dataVisibility: 'private',
    activityTracking: false,
    analyticsOptIn: false,
    thirdPartySharing: false
  })
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>({
    twoFactorEnabled: false,
    loginNotifications: true,
    sessionTimeout: 30
  })

  // Load user preferences
  useEffect(() => {
    if (!isOpen || !user?.id) return

    const loadSettings = async () => {
      setIsLoading(true)
      try {
        const { data, error } = await withRetry(async () => {
          return await supabase
            .from('user_preferences')
            .select('*')
            .eq('user_id', user.id)
            .single()
        }, 3, 1000)

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading preferences:', error)
          return
        }

        if (data) {
          setPrivacySettings({
            dataVisibility: data.data_visibility || 'private',
            activityTracking: data.activity_tracking || false,
            analyticsOptIn: data.analytics_opt_in || false,
            thirdPartySharing: data.third_party_sharing || false
          })
          setSecuritySettings({
            twoFactorEnabled: data.two_factor_enabled || false,
            loginNotifications: data.login_notifications || true,
            sessionTimeout: data.session_timeout || 30
          })
        }
      } catch (error) {
        console.error('Error loading settings:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadSettings()
  }, [isOpen, user?.id])

  const handlePrivacyChange = async (key: keyof PrivacySettings, value: any) => {
    const newSettings = { ...privacySettings, [key]: value }
    setPrivacySettings(newSettings)

    try {
      const { error } = await withRetry(async () => {
        return await supabase
          .from('user_preferences')
          .upsert({
            user_id: user?.id,
            [key === 'dataVisibility' ? 'data_visibility' : 
             key === 'activityTracking' ? 'activity_tracking' :
             key === 'analyticsOptIn' ? 'analytics_opt_in' :
             'third_party_sharing']: value,
            updated_at: new Date().toISOString()
          })
      }, 3, 1000)

      if (error) {
        console.error('Error updating privacy settings:', error)
      }
    } catch (error) {
      console.error('Error updating privacy settings:', error)
    }
  }

  const handleSecurityChange = async (key: keyof SecuritySettings, value: any) => {
    const newSettings = { ...securitySettings, [key]: value }
    setSecuritySettings(newSettings)

    try {
      const { error } = await withRetry(async () => {
        return await supabase
          .from('user_preferences')
          .upsert({
            user_id: user?.id,
            [key === 'twoFactorEnabled' ? 'two_factor_enabled' :
             key === 'loginNotifications' ? 'login_notifications' :
             'session_timeout']: value,
            updated_at: new Date().toISOString()
          })
      }, 3, 1000)

      if (error) {
        console.error('Error updating security settings:', error)
      }
    } catch (error) {
      console.error('Error updating security settings:', error)
    }
  }

  const handleExportData = async () => {
    try {
      setIsLoading(true)
      const { data: entries, error } = await withRetry(async () => {
        return await supabase
          .from('mood_entries')
          .select('*')
          .eq('user_id', user?.id)
          .order('created_at', { ascending: false })
      }, 3, 1000)

      if (error) {
        console.error('Error exporting data:', error)
        return
      }

      const exportData = {
        user_id: user?.id,
        export_date: new Date().toISOString(),
        mood_entries: entries || [],
        privacy_settings: privacySettings,
        security_settings: securitySettings
      }

      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `mood-journal-data-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exporting data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-dark-bg-primary rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text-primary">
              Privacy & Security
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-dark-text-secondary" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-dark-border">
          {[
            { id: 'privacy', label: 'Privacy', icon: Eye },
            { id: 'security', label: 'Security', icon: Shield },
            { id: 'data', label: 'Data', icon: Download }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex-1 flex items-center justify-center space-x-2 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === id
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 bg-blue-50/50 dark:bg-blue-900/20'
                  : 'text-gray-500 dark:text-dark-text-secondary hover:text-gray-700 dark:hover:text-dark-text-primary hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              {/* Privacy Tab */}
              {activeTab === 'privacy' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-dark-text-primary mb-4">
                      Privacy Controls
                    </h3>
                    <div className="space-y-4">
                      {/* Data Visibility */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Eye className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
                              Data Visibility
                            </p>
                            <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                              Control who can see your mood data
                            </p>
                          </div>
                        </div>
                        <select
                          value={privacySettings.dataVisibility}
                          onChange={(e) => handlePrivacyChange('dataVisibility', e.target.value)}
                          className="px-3 py-1.5 text-sm border border-gray-300 dark:border-dark-border rounded-lg bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text-primary focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="private">Private</option>
                          <option value="friends">Friends Only</option>
                          <option value="public">Public</option>
                        </select>
                      </div>

                      {/* Activity Tracking */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Activity className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
                              Activity Tracking
                            </p>
                            <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                              Track app usage patterns
                            </p>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={privacySettings.activityTracking}
                            onChange={(e) => handlePrivacyChange('activityTracking', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      {/* Analytics Opt-in */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <BarChart3 className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
                              Analytics
                            </p>
                            <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                              Help improve the app with usage analytics
                            </p>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={privacySettings.analyticsOptIn}
                            onChange={(e) => handlePrivacyChange('analyticsOptIn', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      {/* Third-party Sharing */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Users className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
                              Third-party Sharing
                            </p>
                            <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                              Allow sharing data with partner services
                            </p>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={privacySettings.thirdPartySharing}
                            onChange={(e) => handlePrivacyChange('thirdPartySharing', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Security Tab */}
              {activeTab === 'security' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-dark-text-primary mb-4">
                      Security Settings
                    </h3>
                    <div className="space-y-4">
                      {/* Two-Factor Authentication */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Key className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
                              Two-Factor Authentication
                            </p>
                            <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                              Add an extra layer of security
                            </p>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={securitySettings.twoFactorEnabled}
                            onChange={(e) => handleSecurityChange('twoFactorEnabled', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      {/* Login Notifications */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Smartphone className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
                              Login Notifications
                            </p>
                            <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                              Get notified of new login attempts
                            </p>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={securitySettings.loginNotifications}
                            onChange={(e) => handleSecurityChange('loginNotifications', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      {/* Session Timeout */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Clock className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
                              Session Timeout
                            </p>
                            <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                              Auto-logout after inactivity (minutes)
                            </p>
                          </div>
                        </div>
                        <select
                          value={securitySettings.sessionTimeout}
                          onChange={(e) => handleSecurityChange('sessionTimeout', parseInt(e.target.value))}
                          className="px-3 py-1.5 text-sm border border-gray-300 dark:border-dark-border rounded-lg bg-white dark:bg-dark-bg-secondary text-gray-900 dark:text-dark-text-primary focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value={15}>15 minutes</option>
                          <option value={30}>30 minutes</option>
                          <option value={60}>1 hour</option>
                          <option value={120}>2 hours</option>
                          <option value={0}>Never</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Data Tab */}
              {activeTab === 'data' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-dark-text-primary mb-4">
                      Data Management
                    </h3>
                    <div className="space-y-4">
                      {/* Export Data */}
                      <div className="p-4 border border-gray-200 dark:border-dark-border rounded-lg">
                        <div className="flex items-center space-x-3 mb-2">
                          <Download className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          <h4 className="text-sm font-medium text-gray-900 dark:text-dark-text-primary">
                            Export Your Data
                          </h4>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-dark-text-tertiary mb-3">
                          Download all your mood entries and settings as a JSON file
                        </p>
                        <button
                          onClick={handleExportData}
                          disabled={isLoading}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors"
                        >
                          {isLoading ? 'Exporting...' : 'Export Data'}
                        </button>
                      </div>

                      {/* Delete Account Warning */}
                      <div className="p-4 border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded-lg">
                        <div className="flex items-center space-x-3 mb-2">
                          <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
                          <h4 className="text-sm font-medium text-red-900 dark:text-red-400">
                            Delete Account
                          </h4>
                        </div>
                        <p className="text-xs text-red-700 dark:text-red-300 mb-3">
                          This action cannot be undone. All your data will be permanently deleted.
                        </p>
                        <p className="text-xs text-red-600 dark:text-red-400">
                          To delete your account, please contact support or visit the main Settings page.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-bg-secondary">
          <div className="flex justify-between items-center">
            <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
              Changes are saved automatically
            </p>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
})

export default PrivacySecurityModal