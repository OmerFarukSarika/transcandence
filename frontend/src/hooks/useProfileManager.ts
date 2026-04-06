import { useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { useInfiniteScroll } from './useInfiniteScroll'
import { toast } from 'react-hot-toast'
import type { Post } from '../types/post'
import type { UserProfile, UserStats } from '../types/user'
import type { ChatUser } from '../types/chat'

interface UseProfileManagerOptions {
  id: string | undefined
}

export function useProfileManager({ id }: UseProfileManagerOptions) {
  const { user: currentUser } = useAuth()
  const { t } = useTranslation()

  const [profileUser, setProfileUser] = useState<UserProfile | null>(null)
  const [userPosts, setUserPosts] = useState<Post[]>([])
  const [likedPosts, setLikedPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'posts' | 'likes'>('posts')

  const [isToggleLoading, setIsToggleLoading] = useState(false)
  const [stats, setStats] = useState<UserStats | null>(null)

  const [isFriendsModalOpen, setIsFriendsModalOpen] = useState(false)
  const [friendsList, setFriendsList] = useState<ChatUser[]>([])
  const [loadingFriends, setLoadingFriends] = useState(false)

  const [friendshipStatus, setFriendshipStatus] = useState<{ 
    status: 'none' | 'pending' | 'accepted' | 'self', 
    isSender?: boolean, 
    requestId?: number 
  }>({ status: 'none' })

  // Data Fetching Helpers
  const fetchFriendshipStatus = useCallback(async (nickname: string) => {
    try {
      const { data } = await api.get(`/users/friends/status/${nickname}`)
      setFriendshipStatus(data)
    } catch (err) {
      console.warn('Friendship status could not be fetched', err)
    }
  }, [])

  const fetchUserStats = useCallback(async (nickname: string) => {
    try {
      const { data } = await api.get<UserStats>(`/users/${nickname}/stats`)
      setStats(data)
    } catch (err) {
      console.warn('User stats could not be fetched', err)
    }
  }, [])

  const fetchProfileBaseData = useCallback(async (userId: string) => {
    try {
      const { data: userData } = await api.get<UserProfile>(`/users/${userId}`)
      setProfileUser(userData)
      if (currentUser) {
        fetchFriendshipStatus(userId)
      }
    } catch (err) {
      console.error('Profile could not be loaded', err)
    }
  }, [currentUser, fetchFriendshipStatus])

  const fetchFriendsList = async () => {
    if (!profileUser) return
    try {
      setLoadingFriends(true)
      const { data } = await api.get(`/users/friends/list/${profileUser.nickname}`)
      setFriendsList(data)
    } catch (err) {
      console.warn('Friends list could not be fetched', err)
    } finally {
      setLoadingFriends(false)
    }
  }

  // Infinite Scroll Integration
  const fetchMoreData = useCallback(async (pageNum: number) => {
    if (!id) return false
    try {
      const endpoint = activeTab === 'posts' ? `/posts/user/${id}` : `/posts/user/${id}/likes`
      const { data } = await api.get<Post[]>(endpoint, {
        params: { page: pageNum, limit: 10 }
      })

      if (activeTab === 'posts') {
        setUserPosts(prev => [...prev, ...data])
      } else {
        setLikedPosts(prev => [...prev, ...data])
      }

      return data.length === 10
    } catch (e) {
      console.warn(`Could not load more ${activeTab}:`, e)
      return false
    }
  }, [id, activeTab])

  const {
    setHasMore,
    hasMore,
    loadingMore,
    lastElementRef,
    resetPagination
  } = useInfiniteScroll({ fetchData: fetchMoreData })

  // Effects
  useEffect(() => {
    if (id) {
      fetchProfileBaseData(id)
    }
  }, [id, fetchProfileBaseData])

  useEffect(() => {
    if (profileUser) {
      fetchUserStats(profileUser.nickname)
    }
  }, [profileUser, fetchUserStats])

  const fetchInitialTabData = useCallback(async (userId: string) => {
    try {
      setLoading(true)
      resetPagination()
      const endpoint = activeTab === 'posts' ? `/posts/user/${userId}` : `/posts/user/${userId}/likes`
      const { data } = await api.get<Post[]>(endpoint, {
        params: { page: 1, limit: 10 }
      })

      if (activeTab === 'posts') setUserPosts(data)
      else setLikedPosts(data)

      setHasMore(data.length === 10)
    } catch (e) {
      console.warn(`Initial ${activeTab} data could not be fetched`, e)
    } finally {
      setLoading(false)
    }
  }, [activeTab, resetPagination, setHasMore])

  useEffect(() => {
    if (id) {
      fetchInitialTabData(id)
    }
  }, [id, activeTab, fetchInitialTabData])

  // Handlers
  const handleFriendAction = async () => {
    if (!profileUser || !currentUser) return
    setIsToggleLoading(true)

    try {
      if (friendshipStatus.status === 'none') {
        const { data } = await api.post(`/users/friends/request/${profileUser.nickname}`)
        toast.success(data.message || t('profile.request_sent'))
        fetchFriendshipStatus(profileUser.nickname)
      } else if (friendshipStatus.status === 'pending') {
        if (!friendshipStatus.isSender) {
          const { data } = await api.post(`/users/friends/accept/${friendshipStatus.requestId}`)
          toast.success(data.message)
          fetchFriendshipStatus(profileUser.nickname)
        } else {
          const { data } = await api.delete(`/users/friends/${profileUser.nickname}`)
          toast.success(data.message || t('profile.withdraw_request'))
          setFriendshipStatus({ status: 'none' })
        }
      } else if (friendshipStatus.status === 'accepted') {
        const { data } = await api.delete(`/users/friends/${profileUser.nickname}`)
        toast.success(data.message)
        setFriendshipStatus({ status: 'none' })
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('common.error'))
    } finally {
      setIsToggleLoading(false)
    }
  }

  const updatePostInLists = (targetPostId: number, updateFn: (p: Post) => Post) => {
    const updater = (prevPosts: Post[]) => {
      const clickedPost = prevPosts.find(p => p.id === targetPostId);
      if (!clickedPost) return prevPosts;

      const contentId = clickedPost.original_post_id || clickedPost.id;

      return prevPosts.map(p => {
        const isRelated = p.id === contentId || p.original_post_id === contentId;
        if (!isRelated) return p;

        let updatedPost = { ...p };
        if (p.id === contentId) {
          updatedPost = updateFn(updatedPost);
        }
        if (p.original_post && (p.original_post_id === contentId || p.original_post.id === contentId)) {
          updatedPost.original_post = updateFn({ ...p.original_post });
        }
        return updatedPost;
      });
    };

    setUserPosts(prev => updater(prev));
    setLikedPosts(prev => updater(prev));
  }

  return {
    profileUser,
    activeTab,
    setActiveTab,
    userPosts,
    setUserPosts,
    likedPosts,
    setLikedPosts,
    loading,
    stats,
    friendshipStatus,
    isToggleLoading,
    handleFriendAction,
    updatePostInLists,
    // Friends Modal
    isFriendsModalOpen,
    setIsFriendsModalOpen,
    friendsList,
    loadingFriends,
    fetchFriendsList,
    // Pagination
    hasMore,
    loadingMore,
    lastElementRef
  }
}
