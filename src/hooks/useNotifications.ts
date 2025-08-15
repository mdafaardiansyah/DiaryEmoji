/**
 * Custom hook for managing notifications
 * Provides notification fetching, marking as read, deletion, and grouping functionality
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { handleAsyncError, AppError, ErrorType } from '../lib/utils'
import { formatDistanceToNow } from 'date-fns'

export interface Notification {
  id: string
  user_id: string
  type: 'mood_reminder' | 'weekly_summary' | 'achievement' | 'system'
  title: string
  message: string
  is_read: boolean
  created_at: string
  data?: Record<string, any>
}

interface GroupedNotifications {
  [key: string]: Notification[]
}

interface UseNotificationsOptions {
  autoRefresh?: boolean
  refreshInterval?: number
  onError?: (error: string) => void
}

interface UseNotificationsReturn {
  // State
  notifications: Notification[]
  groupedNotifications: GroupedNotifications
  loading: boolean
  unreadCount: number
  
  // Actions
  fetchNotifications: () => Promise<void>
  markAsRead: (notificationId: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  deleteNotification: (notificationId: string) => Promise<void>
  deleteAllRead: () => Promise<void>
  
  // Utilities
  getNotificationIcon: (type: Notification['type']) => string
  formatNotificationDate: (date: string) => string
  groupNotificationsByDate: (notifications: Notification[]) => GroupedNotifications
}

/**
 * Custom hook for managing user notifications.
 * Handles fetching, reading, deleting, and grouping notifications.
 * 
 * @param options - Configuration options for notifications
 * @returns Object containing notification state and handlers
 * 
 * @example
 * ```typescript
 * const {
 *   notifications,
 *   groupedNotifications,
 *   loading,
 *   unreadCount,
 *   fetchNotifications,
 *   markAsRead,
 *   markAllAsRead,
 *   deleteNotification,
 *   getNotificationIcon,
 *   formatNotificationDate
 * } = useNotifications({
 *   autoRefresh: true,
 *   refreshInterval: 30000, // 30 seconds
 *   onError: (error) => toast.error(error)
 * })
 * ```
 */
export const useNotifications = ({
  autoRefresh = false,
  refreshInterval = 30000,
  onError
}: UseNotificationsOptions = {}): UseNotificationsReturn => {
  const { user } = useAuth()
  
  // State
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)
  
  // Computed values
  const unreadCount = useMemo(() => 
    notifications.filter(n => !n.is_read).length, 
    [notifications]
  )
  
  const groupedNotifications = useMemo(() => 
    groupNotificationsByDate(notifications), 
    [notifications]
  )
  
  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return
    
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)
      
      if (error) {
        throw new AppError(`Failed to fetch notifications: ${error.message}`, ErrorType.DATABASE_ERROR)
      }
      
      setNotifications(data || [])
    } catch (error) {
      const errorMsg = 'Failed to load notifications'
      onError?.(errorMsg)
      handleAsyncError(error, errorMsg)
    } finally {
      setLoading(false)
    }
  }, [user?.id, onError])
  
  // Mark single notification as read
  const markAsRead = useCallback(async (notificationId: string) => {
    if (!user?.id) return
    
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('user_id', user.id)
      
      if (error) {
        throw new AppError(`Failed to mark notification as read: ${error.message}`, ErrorType.DATABASE_ERROR)
      }
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      )
    } catch (error) {
      const errorMsg = 'Failed to mark notification as read'
      onError?.(errorMsg)
      handleAsyncError(error, errorMsg)
    }
  }, [user?.id, onError])
  
  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    if (!user?.id) return
    
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
      
      if (error) {
        throw new AppError(`Failed to mark all notifications as read: ${error.message}`, ErrorType.DATABASE_ERROR)
      }
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => ({ ...n, is_read: true }))
      )
    } catch (error) {
      const errorMsg = 'Failed to mark all notifications as read'
      onError?.(errorMsg)
      handleAsyncError(error, errorMsg)
    }
  }, [user?.id, onError])
  
  // Delete single notification
  const deleteNotification = useCallback(async (notificationId: string) => {
    if (!user?.id) return
    
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)
        .eq('user_id', user.id)
      
      if (error) {
        throw new AppError(`Failed to delete notification: ${error.message}`, ErrorType.DATABASE_ERROR)
      }
      
      // Update local state
      setNotifications(prev => 
        prev.filter(n => n.id !== notificationId)
      )
    } catch (error) {
      const errorMsg = 'Failed to delete notification'
      onError?.(errorMsg)
      handleAsyncError(error, errorMsg)
      return
    }
  }, [user?.id, onError])
  
  // Delete all read notifications
  const deleteAllRead = useCallback(async () => {
    if (!user?.id) return
    
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', user.id)
        .eq('is_read', true)
      
      if (error) {
        throw new AppError(`Failed to delete read notifications: ${error.message}`, ErrorType.DATABASE_ERROR)
      }
      
      // Update local state
      setNotifications(prev => 
        prev.filter(n => !n.is_read)
      )
    } catch (error) {
      const errorMsg = 'Failed to delete read notifications'
      onError?.(errorMsg)
      handleAsyncError(error, errorMsg)
      return
    }
  }, [user?.id, onError])
  
  // Get notification icon based on type
  const getNotificationIcon = useCallback((type: Notification['type']): string => {
    switch (type) {
      case 'mood_reminder':
        return '😊'
      case 'weekly_summary':
        return '📊'
      case 'achievement':
        return '🏆'
      case 'system':
        return '⚙️'
      default:
        return '📢'
    }
  }, [])
  
  // Format notification date
  const formatNotificationDate = useCallback((date: string): string => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true })
    } catch {
      return 'Unknown time'
    }
  }, [])
  
  // Group notifications by date
  const groupNotificationsByDate = useCallback((notifications: Notification[]): GroupedNotifications => {
    const groups: GroupedNotifications = {}
    
    notifications.forEach(notification => {
      const date = new Date(notification.created_at)
      const today = new Date()
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)
      
      let groupKey: string
      
      if (date.toDateString() === today.toDateString()) {
        groupKey = 'Today'
      } else if (date.toDateString() === yesterday.toDateString()) {
        groupKey = 'Yesterday'
      } else {
        groupKey = date.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
      }
      
      if (!groups[groupKey]) {
        groups[groupKey] = []
      }
      
      groups[groupKey].push(notification)
    })
    
    return groups
  }, [])
  
  // Auto-refresh effect
  useEffect(() => {
    if (user?.id) {
      fetchNotifications()
    }
  }, [user?.id, fetchNotifications])
  
  useEffect(() => {
    if (!autoRefresh || !user?.id) return
    
    const interval = setInterval(fetchNotifications, refreshInterval)
    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, user?.id, fetchNotifications])
  
  return {
    // State
    notifications,
    groupedNotifications,
    loading,
    unreadCount,
    
    // Actions
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllRead,
    
    // Utilities
    getNotificationIcon,
    formatNotificationDate,
    groupNotificationsByDate
  }
}