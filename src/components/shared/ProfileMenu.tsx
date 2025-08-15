import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  User, 
  Settings, 
  LogOut, 
  HelpCircle, 
  ChevronDown,
  Edit3,
  Shield
} from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { TEXT } from '../../constants'
import EditProfileModal from '../features/EditProfileModal'
import PrivacySecurityModal from '../features/PrivacySecurityModal'
import HelpSupportModal from '../features/HelpSupportModal'

interface ProfileMenuProps {
  className?: string
}

interface MenuItem {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  action: () => void
  variant?: 'default' | 'danger'
}

const ProfileMenu: React.FC<ProfileMenuProps> = React.memo(({ className = '' }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)
  const [isPrivacySecurityOpen, setIsPrivacySecurityOpen] = useState(false)
  const [isHelpSupportOpen, setIsHelpSupportOpen] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [isLoadingAvatar, setIsLoadingAvatar] = useState(false)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const menuRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Load user profile data including avatar
  useEffect(() => {
    const loadUserProfile = async () => {
      if (!user?.id) return
      
      setIsLoadingAvatar(true)
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('avatar_url')
          .eq('id', user.id)
          .single()
        
        if (error) {
          console.error('Error loading profile:', error)
          return
        }
        
        if (data?.avatar_url) {
          setAvatarUrl(data.avatar_url)
        }
      } catch (error) {
        console.error('Error loading profile:', error)
      } finally {
        setIsLoadingAvatar(false)
      }
    }

    loadUserProfile()
  }, [user?.id])

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current && 
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        buttonRef.current?.focus()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleSignOut = useCallback(async () => {
    try {
      await signOut()
      navigate('/auth')
      setIsOpen(false)
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }, [signOut, navigate])

  // Memoized handlers
  const handleEditProfile = useCallback(() => {
    setIsEditProfileOpen(true)
    setIsOpen(false)
  }, [])

  const handleSettings = useCallback(() => {
    navigate('/settings')
    setIsOpen(false)
  }, [navigate])

  const handlePrivacySecurity = useCallback(() => {
    setIsPrivacySecurityOpen(true)
    setIsOpen(false)
  }, [])

  const handleHelpSupport = useCallback(() => {
    setIsHelpSupportOpen(true)
    setIsOpen(false)
  }, [])

  const menuItems: MenuItem[] = useMemo(() => [
    {
      id: 'edit-profile',
      label: 'Edit Profile',
      icon: Edit3,
      action: handleEditProfile
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      action: handleSettings
    },

    {
      id: 'privacy',
      label: 'Privacy & Security',
      icon: Shield,
      action: handlePrivacySecurity
    },
    {
      id: 'help',
      label: 'Help & Support',
      icon: HelpCircle,
      action: handleHelpSupport
    },
    {
      id: 'logout',
      label: 'Log Out',
      icon: LogOut,
      action: handleSignOut,
      variant: 'danger'
    }
  ], [handleEditProfile, handleSettings, handlePrivacySecurity, handleHelpSupport, handleSignOut])

  const getInitials = useCallback((email: string) => {
    return email.charAt(0).toUpperCase()
  }, [])

  // Handle avatar refresh when profile is updated
  const handleAvatarUpdate = useCallback((newAvatarUrl: string | null) => {
    setAvatarUrl(newAvatarUrl)
  }, [])

  // Avatar component with image fallback
  const AvatarImage: React.FC<{ size: 'sm' | 'md', className?: string }> = ({ size, className = '' }) => {
    const sizeClasses = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10'
    const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'
    const textSize = size === 'sm' ? 'text-sm' : 'text-base'
    
    if (isLoadingAvatar) {
      return (
        <div className={`${sizeClasses} bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center animate-pulse ${className}`}>
          <User className={`${iconSize} text-gray-400`} />
        </div>
      )
    }
    
    if (avatarUrl) {
      return (
        <div className={`${sizeClasses} rounded-full overflow-hidden ${className}`}>
          <img 
            src={avatarUrl} 
            alt="Profile avatar" 
            className="w-full h-full object-cover"
            onError={() => setAvatarUrl(null)} // Fallback to initials if image fails to load
          />
        </div>
      )
    }
    
    return (
      <div className={`${sizeClasses} bg-[#E9C46A] dark:bg-dark-accent-primary rounded-full flex items-center justify-center text-gray-800 dark:text-dark-text-primary font-semibold ${textSize} ${className}`}>
        {user?.email ? getInitials(user.email) : <User className={iconSize} />}
      </div>
    )
  }

  return (
    <div className={`relative ${className}`}>
      {/* Profile Button */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 p-2 rounded-lg bg-white/80 dark:bg-dark-bg-primary backdrop-blur-sm hover:bg-white dark:hover:bg-dark-bg-secondary transition-all duration-200 shadow-sm hover:shadow-md border border-gray-200/50 dark:border-dark-border"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Profile menu"
      >
        {/* Avatar */}
        <AvatarImage size="sm" />
        
        {/* Chevron */}
        <ChevronDown 
          className={`w-4 h-4 text-gray-600 dark:text-dark-text-secondary transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`} 
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          ref={menuRef}
          className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-dark-bg-primary rounded-xl shadow-lg dark:shadow-dark-border border border-gray-200/50 dark:border-dark-border backdrop-blur-sm z-50 overflow-hidden"
          role="menu"
          aria-orientation="vertical"
        >
          {/* User Info Header */}
          <div className="px-4 py-3 border-b border-gray-200/50 dark:border-dark-border">
            <div className="flex items-center space-x-3">
              <AvatarImage size="md" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 dark:text-dark-text-primary truncate">
                  {user?.email || 'User'}
                </p>
                <p className="text-xs text-gray-500 dark:text-dark-text-tertiary">
                  Mood Journal User
                </p>
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="py-2">
            {menuItems.map((item, index) => {
              const Icon = item.icon
              const isDanger = item.variant === 'danger'
              
              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  className={`w-full flex items-center space-x-3 px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-dark-bg-tertiary transition-colors duration-150 ${
                    isDanger 
                      ? 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20' 
                      : 'text-gray-700 dark:text-dark-text-secondary'
                  } ${
                    index === menuItems.length - 1 ? 'border-t border-gray-200/50 dark:border-dark-border mt-1 pt-3' : ''
                  }`}
                  role="menuitem"
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm font-medium">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
      
      {/* Edit Profile Modal */}
      <EditProfileModal 
        isOpen={isEditProfileOpen} 
        onClose={() => setIsEditProfileOpen(false)}
        onAvatarUpdate={handleAvatarUpdate}
      />
      
      {/* Privacy & Security Modal */}
      <PrivacySecurityModal 
        isOpen={isPrivacySecurityOpen}
        onClose={() => setIsPrivacySecurityOpen(false)}
      />
      
      {/* Help & Support Modal */}
      <HelpSupportModal 
        isOpen={isHelpSupportOpen}
        onClose={() => setIsHelpSupportOpen(false)}
      />
    </div>
  )
})

export default ProfileMenu;