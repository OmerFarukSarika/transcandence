import { useState, useEffect, useRef, memo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import DeletePostModal from './DeletePostModal'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { api, getMediaUrl } from '../../lib/api'
import { useTranslation } from 'react-i18next'
import { getHighestBadge } from '../../utils/gamification'

import type { Post } from '../../types/post'

interface PostCardProps {
  post: Post
  onDelete?: (id: number) => void
  onLikeCountChange?: (newCount: number) => void
  onLikeStatusChange?: (id: number, isLiked: boolean) => void
  onRepostStatusChange?: (id: number, isReposted: boolean) => void
}

function PostCard({ post, onDelete, onLikeStatusChange, onRepostStatusChange }: PostCardProps) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, i18n } = useTranslation()

  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  // Real-time reactive display object: Uses original post if it exists, 
  // otherwise uses current wrapper post with our local currentContent state.
  const displayPost = post.original_post || { ...post, content: post.content };
  const targetId = post.original_post_id || post.id;

  const [isLiked, setIsLiked] = useState((post.original_post || post).isLiked ?? false)
  const [likeCount, setLikeCount] = useState((post.original_post || post).likeCount ?? 0)
  const [isReposted, setIsReposted] = useState((post.original_post || post).isReposted ?? false)
  const [repostCount, setRepostCount] = useState((post.original_post || post).repostCount ?? 0)
  const [commentCount, setCommentCount] = useState((post.original_post || post).commentCount ?? 0)
  const [viewCount, setViewCount] = useState((post.original_post || post).view_count ?? 0)

  // Initialization: if it's a repost without content, use the original content.
  const initialContent = post.content || post.original_post?.content || "";
  const [editContent, setEditContent] = useState(initialContent)
  const [currentContent, setCurrentContent] = useState(initialContent)

  const isMyPost = user?.nickname === post.author.nickname
  const isAdmin = user?.role === 'admin' || user?.role === 'moderator'
  const authorBadge = getHighestBadge(displayPost.author?.level || 1)

  // Sync with props only when the post ID changes or external update occurs (if not currently editing)
  useEffect(() => {
    const dPost = post.original_post || post
    setIsLiked(dPost.isLiked ?? false)
    setLikeCount(dPost.likeCount ?? 0)
    setIsReposted(dPost.isReposted ?? false)
    setRepostCount(dPost.repostCount ?? 0)
    setCommentCount(dPost.commentCount ?? 0)
    setViewCount(dPost.view_count ?? 0)

    // Only update contents from props if ID changes, 
    // protecting our local state right after a save.
    if (!isEditing) {
      const newInitialContent = post.content || post.original_post?.content || "";
      setEditContent(newInitialContent)
      setCurrentContent(newInitialContent)
    }
  }, [post.id])

  // 🔄 Sync across multiple PostCard instances for the same post/repost
  useEffect(() => {
    const handleSync = (e: any) => {
      const { targetId: eventTargetId, sourceId, payload } = e.detail;
      if (eventTargetId === targetId && sourceId !== post.id) {
        if (payload.isLiked !== undefined) setIsLiked(payload.isLiked);
        if (payload.likeCount !== undefined) setLikeCount(payload.likeCount);
        if (payload.isReposted !== undefined) setIsReposted(payload.isReposted);
        if (payload.repostCount !== undefined) setRepostCount(payload.repostCount);
        if (payload.commentCount !== undefined) setCommentCount(payload.commentCount);
        if (payload.viewCount !== undefined) setViewCount(payload.viewCount);
        if (payload.content !== undefined) {
          setCurrentContent(payload.content);
          setEditContent(payload.content);
        }
      }
    };
    window.addEventListener('post-sync', handleSync as EventListener);
    return () => window.removeEventListener('post-sync', handleSync as EventListener);
  }, [targetId, post.id]);

  const dispatchSync = (payload: any) => {
    window.dispatchEvent(new CustomEvent('post-sync', {
      detail: { targetId, sourceId: post.id, payload }
    }));
  };

  const hasViewedRef = useRef(false)

  // Görüntülenme sayısını artır (Sadece bir kez, mount olduğunda)
  useEffect(() => {
    if (hasViewedRef.current) return
    hasViewedRef.current = true

    const incrementView = async () => {
      try {
        await api.post(`/posts/${post.id}/view`)
      } catch (err) {
        // Sessizce yut, kritik değil
      }
    }
    incrementView()
  }, [post.id]) // post.id değişirse (re-use durumunda) tekrar çalışabilir

  async function handleDelete() {
    setIsDeleting(true)
    try {
      if (isAdmin && !isMyPost) {
        await api.delete('/posts/admin/' + post.id)
      } else {
        await api.delete('/posts/' + post.id)
      }
      if (onDelete) onDelete(post.id)
      else window.location.reload()
      toast.success(t('feed.post_deleted_success'))
    } catch (err) {
      toast.error(t('feed.post_delete_error'))
      setIsDeleting(false)
    }
  }

  async function handleLike() {
    const wasLiked = isLiked
    const newCount = wasLiked ? likeCount - 1 : likeCount + 1

    setIsLiked(!wasLiked)
    setLikeCount(newCount)
    onLikeStatusChange?.(post.id, !wasLiked)

    try {
      const response = await api.post(`/posts/${post.id}/like`)
      const serverIsLiked = response.data.isLiked
      const serverLikeCount = response.data.likeCount

      const confirmedIsLiked = serverIsLiked !== undefined ? serverIsLiked : !wasLiked;
      const confirmedLikeCount = serverLikeCount !== undefined ? serverLikeCount : (confirmedIsLiked ? (likeCount + 1) : (likeCount - 1));

      setIsLiked(confirmedIsLiked);
      setLikeCount(confirmedLikeCount);
      onLikeStatusChange?.(post.id, confirmedIsLiked);
      dispatchSync({ isLiked: confirmedIsLiked, likeCount: confirmedLikeCount });

    } catch {
      setIsLiked(wasLiked)
      setLikeCount(likeCount)
      onLikeStatusChange?.(post.id, wasLiked)
      dispatchSync({ isLiked: wasLiked, likeCount: likeCount });
      toast.error(t('feed.like_error'))
    }
  }

  async function handleRepost() {
    const wasReposted = isReposted
    const newCount = wasReposted ? repostCount - 1 : repostCount + 1

    setIsReposted(!wasReposted)
    setRepostCount(newCount)

    onRepostStatusChange?.(post.id, !wasReposted)

    try {
      const response = await api.post(`/posts/${post.id}/repost`)
      const serverIsReposted = response.data.isReposted
      const confirmedIsReposted = serverIsReposted !== undefined ? serverIsReposted : !wasReposted;
      const confirmedRepostCount = confirmedIsReposted ? (repostCount + 1) : (repostCount - 1);

      setIsReposted(confirmedIsReposted)
      setRepostCount(confirmedRepostCount)
      dispatchSync({ isReposted: confirmedIsReposted, repostCount: confirmedRepostCount });

      toast.success(confirmedIsReposted ? t('feed.repost_success') : t('feed.repost_removed_success'))
    } catch {
      setIsReposted(wasReposted)
      setRepostCount(repostCount)
      dispatchSync({ isReposted: wasReposted, repostCount: repostCount });
      toast.error(t('feed.repost_error'))
    }
  }

  const handleSaveEdit = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!editContent.trim()) return
    try {
      const response = await api.patch('/posts/' + post.id, { content: editContent })
      const updatedPost = response.data



      // Update local states IMMEDIATELY with server data
      setCurrentContent(updatedPost.content)
      setEditContent(updatedPost.content)
      dispatchSync({ content: updatedPost.content });

      setIsEditing(false)
      setIsMenuOpen(false)
      toast.success(t('feed.post_updated_success'))
    } catch (err) {
      console.error('Update error:', err)
      toast.error(t('feed.post_update_error'))
    }
  }

  function formatTime(dateStr: string) {
    const date = new Date(dateStr)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return t('feed.time.seconds_short', { count: diffInSeconds })
    if (diffInSeconds < 3600) return t('feed.time.minutes_short', { count: Math.floor(diffInSeconds / 60) })
    if (diffInSeconds < 86400) return t('feed.time.hours_short', { count: Math.floor(diffInSeconds / 3600) })

    // Choose locale based on current language
    const locale = i18n.language.startsWith('tr') ? 'tr-TR' : i18n.language.startsWith('fr') ? 'fr-FR' : 'en-US'
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  }



  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="group relative overflow-hidden border-b border-[var(--color-border-glow)] bg-[var(--color-base)]/30 p-4 sm:p-5 transition-all hover:bg-[var(--color-surface-hover)]/30 hover:shadow-[0_0_20px_rgba(59,130,246,0.05)] cursor-pointer"
      onClick={() => navigate('/post/' + post.id)}
    >
      {/* Repost Header */}
      {post.original_post && (
        <div className="flex items-center gap-2 mb-2 ml-10 text-xs font-bold text-slate-500">
          <svg className="h-4 w-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
          <span className="hover:underline cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate('/profile/' + post.author.nickname) }}>
            {post.author.nickname === user?.nickname ? t('feed.reposted_by_you') : t('feed.reposted_by', { name: post.author.nickname })}
          </span>
        </div>
      )}

      <div className="flex gap-3 sm:gap-4">
        <div
          className="flex-shrink-0 cursor-pointer transition-transform hover:scale-105"
          onClick={(e) => { e.stopPropagation(); navigate('/profile/' + displayPost.author.nickname) }}
        >
          <img
            src={getMediaUrl(displayPost.author?.avatar_url)}
            alt="Avatar"
            className={`h-10 w-10 sm:h-12 sm:w-12 rounded-full object-cover bg-slate-800 transition-transform hover:opacity-90 ${displayPost.sentiment === 'positive'
                ? 'ring-2 ring-emerald-500/60 shadow-[0_0_12px_rgba(16,185,129,0.4)] border-transparent'
                : displayPost.sentiment === 'negative'
                  ? 'ring-2 ring-rose-500/60 shadow-[0_0_12px_rgba(244,63,94,0.4)] border-transparent'
                  : 'border border-[var(--color-border-glow)]'
              }`}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex flex-col cursor-pointer group/name"
              onClick={(e) => { e.stopPropagation(); navigate('/profile/' + displayPost.author.nickname) }}
            >
              <div className="flex items-center gap-1.5 truncate">
                <span className="font-semibold text-white truncate group-hover/name:underline">
                  {displayPost.author?.username || t('common.error')}
                </span>

                {authorBadge && (
                  <div
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md ${authorBadge.bg}`}
                    title={t(`gamification.badge_${authorBadge.id}_desc`)}
                  >
                    <authorBadge.icon className={`w-3 h-3 ${authorBadge.color}`} />
                    <span className={`text-[10px] font-bold tracking-wide uppercase ${authorBadge.color}`}>
                      {t(`gamification.badge_${authorBadge.id}_name`)}
                    </span>
                  </div>
                )}

                <span className="text-sm text-slate-600">·</span>
                <span className="text-sm text-slate-500 hover:underline">
                  {formatTime(displayPost.created_at)}
                </span>
              </div>
              <span className="text-xs text-slate-500 truncate lowercase">
                @{displayPost.author?.nickname || '??'}
              </span>
            </div>

            {displayPost.sentiment && displayPost.sentiment !== 'neutral' && (
              <span className={`hidden sm:inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium mr-2 ${displayPost.sentiment === 'positive'
                  ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                }`}>
                {displayPost.sentiment === 'positive' && <span className="mr-1">😊</span>}
                {displayPost.sentiment === 'negative' && <span className="mr-1">😠</span>}
                {displayPost.sentiment}
              </span>
            )}

            {(isMyPost || isAdmin) && (
              <div className="relative ml-auto" onClick={e => e.stopPropagation()}>
                <button
                  onClick={(e) => { e.stopPropagation(); setIsMenuOpen(!isMenuOpen) }}
                  className="p-1.5 text-slate-500 mt-1 hover:text-white rounded-full hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 8a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4z" /></svg>
                </button>
                {isMenuOpen && (
                  <div className="absolute right-0 mt-1 w-32 bg-[var(--color-surface-dark)] border border-[var(--color-border-glow)] rounded-xl shadow-xl z-20 py-1">
                    {isMyPost && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setIsEditing(true); setIsMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-[var(--color-surface-hover)] hover:text-white"
                      >
                        {t('common.edit', 'Düzenle')}
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); setIsConfirmingDelete(true); setIsMenuOpen(false); }}
                      className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {isEditing ? (
            <div className="mt-2 relative z-10" onClick={e => e.stopPropagation()}>
              <textarea
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                className="w-full bg-[var(--color-surface-dark)] border border-blue-500/50 rounded-xl p-3 text-white text-sm focus:outline-none min-h-[80px]"
                autoFocus
              />
              <div className="flex justify-end gap-2 mt-2">
                <button
                  onClick={(e) => { e.stopPropagation(); setIsEditing(false); }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editContent.trim() || editContent === post.content}
                  className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50 transition-colors"
                >
                  {t('common.save')}
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-[15px] leading-relaxed text-white whitespace-pre-wrap break-words" onClick={e => e.stopPropagation()}>
              {currentContent.split(/(\s+)/).map((part, index) => {
                if (part.startsWith('#')) {
                  return <span key={index} className="text-blue-400 hover:underline cursor-pointer">{part}</span>
                }
                return part
              })}
            </p>
          )}

          <div className="mt-4 flex flex-1 w-full justify-between max-w-md text-slate-500" onClick={e => e.stopPropagation()}>
            <button
              onClick={(e) => { e.stopPropagation(); navigate('/post/' + post.id); }}
              className="group-btn flex items-center gap-1.5 text-sm transition-colors hover:text-blue-400"
            >
              <div className="rounded-full p-2 transition-colors group-hover/btn:bg-blue-400/10">
                <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
              </div>
              <span className="font-medium">{commentCount}</span>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); handleRepost(); }}
              className={`group-btn flex items-center gap-1.5 text-sm transition-colors ${isReposted ? 'text-emerald-500' : 'hover:text-emerald-400'}`}
            >
              <div className={`rounded-full p-2 transition-colors ${isReposted ? 'bg-emerald-500/10' : 'group-hover/btn:bg-emerald-400/10'}`}>
                <motion.svg
                  whileTap={{ scale: 0.8 }}
                  animate={{ scale: isReposted ? [1, 1.2, 1] : 1 }}
                  className="h-[18px] w-[18px]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={isReposted ? 2.5 : 1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </motion.svg>
              </div>
              <span className="font-medium">{repostCount}</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleLike();
              }}
              className={`group-btn flex items-center gap-1.5 text-sm transition-colors ${isLiked ? 'text-rose-500' : 'hover:text-rose-400'}`}
            >
              <div className={`rounded-full p-2 transition-colors ${isLiked ? 'bg-rose-500/10' : 'group-hover/btn:bg-rose-400/10'}`}>
                <motion.svg
                  whileTap={{ scale: 0.8 }}
                  animate={{ scale: isLiked ? [1, 1.25, 1] : 1 }}
                  transition={{ duration: 0.3 }}
                  className="h-[18px] w-[18px]"
                  fill={isLiked ? "currentColor" : "none"}
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </motion.svg>
              </div>
              <span className="font-medium">{likeCount}</span>
            </button>
            <button className="group-btn flex items-center gap-1.5 text-sm transition-colors hover:text-blue-400">
              <div className="rounded-full p-2 transition-colors group-hover/btn:bg-blue-400/10">
                <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              </div>
              <span className="font-medium">{viewCount}</span>
            </button>
          </div>

          <DeletePostModal
            isOpen={isConfirmingDelete}
            isDeleting={isDeleting}
            onConfirm={handleDelete}
            onCancel={() => setIsConfirmingDelete(false)}
          />
        </div>
      </div>
    </motion.div>
  )
}

export default memo(PostCard)
