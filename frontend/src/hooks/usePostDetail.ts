import { useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api'
import type { Post, Author } from '../types/post'

interface UsePostDetailOptions {
  id: string | undefined
}

export function usePostDetail({ id }: UsePostDetailOptions) {
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [liveLikeCount, setLiveLikeCount] = useState(0)

  // Likers modal state
  const [showLikersModal, setShowLikersModal] = useState(false)
  const [likers, setLikers] = useState<Author[]>([])
  const [likersLoading, setLikersLoading] = useState(false)

  const fetchPost = useCallback(async () => {
    if (!id) return
    try {
      setLoading(true)
      const { data } = await api.get<Post>(`/posts/${id}`)
      setPost(data)
      setLiveLikeCount(data.likeCount ?? 0)
    } catch (err) {
      console.error('Post could not be loaded:', err)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchPost()
  }, [fetchPost])

  const handleLikeCountChange = (newCount: number) => {
    setLiveLikeCount(newCount)
  }

  const openLikersModal = async () => {
    if (liveLikeCount === 0 || !id) return
    setShowLikersModal(true)
    setLikersLoading(true)
    try {
      const { data } = await api.get<any[]>(`/posts/${id}/likes`)
      const mappedLikers = data.map(like => like.user)
      setLikers(mappedLikers)
    } catch (err) {
      console.error('Likers could not be loaded:', err)
      setLikers([])
    } finally {
      setLikersLoading(false)
    }
  }

  const closeLikersModal = () => setShowLikersModal(false)

  return {
    post,
    loading,
    liveLikeCount,
    handleLikeCountChange,
    // Likers Modal
    showLikersModal,
    likers,
    likersLoading,
    openLikersModal,
    closeLikersModal,
    // Re-fetch
    refreshPost: fetchPost
  }
}
