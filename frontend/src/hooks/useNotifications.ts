import { useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api'
import { useTranslation } from 'react-i18next'
import { tr, enUS, fr } from 'date-fns/locale'
import type { Notification } from '../types/notification'

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const { i18n } = useTranslation()

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get<Notification[]>('/notifications')
      setNotifications(data)

      // Mark all as read when entering the page
      if (data.some(n => !n.is_read)) {
        await api.patch('/notifications/read-all')
      }
    } catch (err) {
      console.error('Notifications could not be loaded:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()

    const handleNewNotification = () => {
      fetchNotifications()
    }
    window.addEventListener('notificationReceived', handleNewNotification)
    return () => window.removeEventListener('notificationReceived', handleNewNotification)
  }, [fetchNotifications])

  const handleFriendAction = async (requestId: number, action: 'accept' | 'decline', notificationId: number) => {
    try {
      if (action === 'accept') {
        await api.post(`/users/friends/accept/${requestId}`)
      } else {
        await api.post(`/users/friends/decline/${requestId}`)
      }
      setNotifications(prev => prev.filter(n => n.id !== notificationId))
    } catch (err) {
      console.error('Friend action failed:', err)
      throw err
    }
  }

  const handleClearAll = async () => {
    try {
      await api.delete('/notifications')
      setNotifications([])
    } catch (err) {
      console.error('Notifications could not be deleted:', err)
      throw err
    }
  }

  const getLocale = () => {
    if (i18n.language.startsWith('tr')) return tr
    if (i18n.language.startsWith('fr')) return fr
    return enUS
  }

  return {
    notifications,
    loading,
    handleFriendAction,
    handleClearAll,
    getLocale,
    refreshNotifications: fetchNotifications
  }
}
