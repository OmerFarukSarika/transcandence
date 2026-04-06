import { useState, useEffect, useMemo, useCallback } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'

export interface Friend {
  id: number
  username: string
  nickname: string
  avatar_url: string
  bio?: string
}

export function useFriendsManager() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const { user: currentUser } = useAuth()
  const { t } = useTranslation()

  // Modal State
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false)
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)

  const fetchFriends = useCallback(async () => {
    if (!currentUser?.nickname) return
    try {
      setLoading(true)
      const { data } = await api.get(`/users/friends/list/${currentUser.nickname}`)
      if (Array.isArray(data)) {
        setFriends(data)
      } else {
        setFriends([])
      }
    } catch (err) {
      console.error('Friends could not be loaded:', err)
      toast.error(t('common.error'))
    } finally {
      setLoading(false)
    }
  }, [currentUser?.nickname, t])

  useEffect(() => {
    fetchFriends()
  }, [fetchFriends])

  const handleRemoveFriendRequest = (friend: Friend) => {
    setSelectedFriend(friend)
    setIsRemoveModalOpen(true)
  }

  const confirmRemoveFriend = async () => {
    if (!selectedFriend) return
    setIsRemoving(true)
    try {
      await api.delete(`/users/friends/${selectedFriend.nickname}`)
      setFriends(prev => prev.filter(f => f.id !== selectedFriend.id))
      toast.success(t('profile.remove_friend_success', { defaultValue: 'Friend removed successfully.' }))
      setIsRemoveModalOpen(false)
    } catch (err) {
      console.error('Failed to remove friend:', err)
      toast.error(t('common.error'))
    } finally {
      setIsRemoving(false)
    }
  }

  const filteredFriends = useMemo(() => {
    return friends.filter(f => {
      if (!f) return false
      const uname = f.username || ''
      const nname = f.nickname || ''
      const search = searchQuery || ''
      return uname.toLowerCase().includes(search.toLowerCase()) ||
        nname.toLowerCase().includes(search.toLowerCase())
    })
  }, [friends, searchQuery])

  return {
    friends,
    filteredFriends,
    loading,
    searchQuery,
    setSearchQuery,
    // Removal
    isRemoveModalOpen,
    setIsRemoveModalOpen,
    selectedFriend,
    isRemoving,
    handleRemoveFriendRequest,
    confirmRemoveFriend,
    refreshFriends: fetchFriends
  }
}
