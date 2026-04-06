import { useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api'
import { useSocket } from '../context/SocketContext'
import { useAuth } from '../context/AuthContext'
import { useInfiniteScroll } from './useInfiniteScroll'
import type { Post } from '../types/post'
import type { UserSearchType } from '../types/user'

interface UseFeedManagerOptions {
  searchQuery: string
  searchCategory: 'posts' | 'users' | 'tags'
  sortBy?: string
  dateRange?: string
  sentiment?: string
}

export function useFeedManager({ 
  searchQuery, 
  searchCategory,
  sortBy = 'newest',
  dateRange = 'all',
  sentiment = 'all'
}: UseFeedManagerOptions) {
  const [posts, setPosts] = useState<Post[]>([])
  const [users, setUsers] = useState<UserSearchType[]>([])
  const [loadingPosts, setLoadingPosts] = useState(true)
  const [totalMatches, setTotalMatches] = useState(0)
  const [hasNewPosts, setHasNewPosts] = useState(false)
  const [lastLoadTime] = useState(Date.now())

  const { socket } = useSocket()
  const { user } = useAuth()

  // --- DATA FETCHING ---

  const fetchMoreResults = useCallback(async (pageNum: number) => {
    try {
      const isSearch = !!searchQuery.trim()
      const isUserSearch = isSearch && searchCategory === 'users'
      const endpoint = isSearch ? '/posts/search' : '/posts'
      const params = isSearch
        ? { q: searchQuery, type: searchCategory, page: pageNum, limit: 10, sortBy, dateRange, sentiment }
        : { page: pageNum, limit: 10 }

      const { data } = await api.get<any>(endpoint, { params })

      const results = isSearch 
        ? (data?.results || (Array.isArray(data) ? data : [])) 
        : (Array.isArray(data) ? data : [])

      if (isSearch) {
        const total = data?.total ?? (pageNum === 1 ? results.length : Math.max(totalMatches, pageNum * 10))
        setTotalMatches(total)
      }

      if (isUserSearch) {
        setUsers(prev => [...prev, ...results])
      } else {
        setPosts(prev => [...prev, ...results])
      }

      return results.length === 10
    } catch (err) {
      console.error('More results could not be loaded:', err)
      return false
    }
  }, [searchQuery, searchCategory, totalMatches, sortBy, dateRange, sentiment])

  const {
    setHasMore,
    hasMore,
    loadingMore,
    lastElementRef,
    resetPagination
  } = useInfiniteScroll({ fetchData: fetchMoreResults })

  const fetchInitialFeed = useCallback(async () => {
    try {
      setLoadingPosts(true)
      resetPagination()
      setTotalMatches(0)

      const { data } = await api.get<Post[]>('/posts', { params: { page: 1, limit: 10 } })
      const results = Array.isArray(data) ? data : []
      setPosts(results)
      setHasMore(results.length === 10)
    } catch (err) {
      console.error('Initial feed could not be loaded:', err)
    } finally {
      setLoadingPosts(false)
    }
  }, [resetPagination, setHasMore])

  const performInitialSearch = useCallback(async () => {
    try {
      setLoadingPosts(true)
      resetPagination()

      const { data } = await api.get<any>('/posts/search', {
        params: {
          q: searchQuery,
          type: searchCategory,
          page: 1,
          limit: 10,
          sortBy,
          dateRange,
          sentiment
        }
      })

      const results = data?.results || (Array.isArray(data) ? data : [])
      const total = data?.total ?? results.length

      setTotalMatches(total)

      if (searchCategory === 'users') {
        setUsers(results)
        setPosts([])
      } else {
        setPosts(results)
        setUsers([])
      }
      setHasMore(results.length === 10)
    } catch (err) {
      console.error('Search error:', err)
      setPosts([])
      setUsers([])
    } finally {
      setLoadingPosts(false)
    }
  }, [searchQuery, searchCategory, resetPagination, setHasMore, sortBy, dateRange, sentiment])

  // --- RE-FETCH TRIGGER ---

  useEffect(() => {
    if (searchQuery.trim() || searchCategory === 'users') { // users might not have query initially if we want to list all
      performInitialSearch()
    } else {
      fetchInitialFeed()
    }
  }, [searchQuery, searchCategory, performInitialSearch, fetchInitialFeed, sortBy, dateRange, sentiment])

  // --- SOCKETS ---

  useEffect(() => {
    if (!socket || !!searchQuery.trim()) return

    const handleNewPost = (data: { id: number, userId: number }) => {
      if (data.userId === user?.id) return
      
      const now = Date.now()
      if (now - lastLoadTime > 180000) {
        setHasNewPosts(true)
      }
    }

    socket.on('postCreated', handleNewPost)
    return () => {
      socket.off('postCreated', handleNewPost)
    }
  }, [socket, searchQuery, lastLoadTime, user?.id])

  // --- HELPERS / CALLBACKS ---

  const updatePostInList = useCallback((targetPostId: number, updateFn: (p: Post) => Post) => {
    setPosts(prevPosts => {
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
    });
  }, []);

  const handleDeleteCallback = useCallback((id: number) => {
    setPosts(prev => prev.filter(p => p.id !== id))
  }, []);

  const handleLikeStatusChange = useCallback((postId: number, isLiked: boolean) => {
    updatePostInList(postId, (p) => ({
      ...p,
      isLiked,
      likeCount: isLiked ? (p.likeCount || 0) + 1 : Math.max(0, (p.likeCount || 0) - 1)
    }))
  }, [updatePostInList]);

  const handleRepostStatusChange = useCallback((postId: number, isReposted: boolean) => {
    updatePostInList(postId, (p) => ({
      ...p,
      isReposted,
      repostCount: isReposted ? (p.repostCount || 0) + 1 : Math.max(0, (p.repostCount || 0) - 1)
    }))
  }, [updatePostInList]);

  const resetNewPostsNotification = useCallback(() => {
    setHasNewPosts(false)
  }, [])

  return {
    posts,
    users,
    loadingPosts,
    loadingMore,
    hasMore,
    totalMatches,
    hasNewPosts,
    lastElementRef,
    fetchInitialFeed,
    handleDeleteCallback,
    handleLikeStatusChange,
    handleRepostStatusChange,
    resetNewPostsNotification
  }
}
