import { useState } from 'react'
import { motion } from 'framer-motion'
import { MessageSquare, Heart, Trash2 } from 'lucide-react'
import { api, getMediaUrl } from '../../lib/api'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getHighestBadge } from '../../utils/gamification'

export type CommentType = {
  id: number
  content: string
  created_at: string
  post_id: number
  author_id: number
  parent_id: number | null
  sentiment?: string
  likeCount?: number
  isLiked?: boolean // Frontend optimistik state
  children?: CommentType[]
  author: {
    id: number
    username: string
    nickname: string
    avatar_url: string
    level?: number
    xp?: number
  }
}

interface CommentItemProps {
  comment: CommentType
  childrenComments?: CommentType[]
  currentUserContext: { id: number; nickname: string; role?: string } | null
  onReply: (parentId: number, authorNickname: string) => void
  onDeleteSuccess: (commentId: number) => void
  depth?: number
}

export default function CommentItem({
  comment,
  childrenComments = [],
  currentUserContext,
  onReply,
  onDeleteSuccess,
  depth = 0
}: CommentItemProps) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [isLiked, setIsLiked] = useState(comment.isLiked ?? false)
  const [likeCount, setLikeCount] = useState(comment.likeCount ?? 0)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(comment.content)
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const isMyComment = currentUserContext?.id === comment.author.id
  const isAdmin = currentUserContext?.role === 'admin' || currentUserContext?.role === 'moderator'

  // İç içe yorumlarda aşırı sağa kaymayı önlemek için girintiyi sınırla
  const getIndentClass = () => {
    if (depth === 0) return ''
    // Aşırı sağa kaymayı önlemek için 6. derinlikten sonra girintiyi durdur
    if (depth >= 6) return 'ml-0 border-l border-slate-700/20 pl-4'
    if (depth <= 3) return 'ml-4 sm:ml-8 border-l-2 border-[var(--color-border-glow)] pl-4'
    return 'ml-2 sm:ml-4 border-l-2 border-slate-700/30 pl-3' // 3'ten derin olanları hafif girintile
  }
  const indentClass = getIndentClass()



  function formatTime(dateStr: string) {
    const date = new Date(dateStr)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return `${diffInSeconds}s`
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}d`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}s`
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
  }

  async function handleLikeToggle() {
    if (!currentUserContext) {
      toast.error('Beğenmek için giriş yapmalısınız')
      return
    }

    const wasLiked = isLiked
    const newCount = wasLiked ? likeCount - 1 : likeCount + 1

    setIsLiked(!wasLiked)
    setLikeCount(newCount)

    try {
      const { data } = await api.post(`/posts/comments/${comment.id}/like`)
      if (data.isLiked !== !wasLiked) {
        setIsLiked(data.isLiked)
        setLikeCount(data.isLiked ? likeCount + 1 : likeCount - 1)
      }
    } catch {
      setIsLiked(wasLiked)
      setLikeCount(likeCount)
      toast.error('İşlem başarısız')
    }
  }

  async function handleDelete() {
    setIsDeleting(true)
    try {
      if (isAdmin && !isMyComment) {
        await api.delete(`/posts/admin/comment/${comment.id}`)
      } else {
        await api.delete(`/posts/comments/${comment.id}`)
      }
      toast.success('Yorum silindi')
      onDeleteSuccess(comment.id)
    } catch {
      toast.error('Yorum silinemedi')
      setIsDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  async function handleSaveEdit(e: React.MouseEvent) {
    e.stopPropagation()
    if (!editContent.trim() || editContent === comment.content) {
      setIsEditing(false)
      return
    }
    try {
      await api.patch(`/posts/comments/${comment.id}`, { content: editContent })
      comment.content = editContent // Optimistic update
      setIsEditing(false)
      toast.success('Yorum güncellendi')
    } catch {
      toast.error('Yorum güncellenemedi')
    }
  }

  return (
    <div className={`py-4 ${indentClass}`}>
      <div className="flex gap-3">
        {/* Avatar */}
        <div
          className="flex-shrink-0 cursor-pointer"
          onClick={() => navigate(`/profile/${comment.author.nickname}`)}
        >
          <img
            src={getMediaUrl(comment.author.avatar_url)}
            alt={comment.author.username}
            className={`h-10 w-10 rounded-full object-cover bg-slate-800 transition-transform hover:opacity-90 ${comment.sentiment === 'positive'
                ? 'ring-2 ring-emerald-500/60 shadow-[0_0_12px_rgba(16,185,129,0.4)] border-transparent'
                : comment.sentiment === 'negative'
                  ? 'ring-2 ring-rose-500/60 shadow-[0_0_12px_rgba(244,63,94,0.4)] border-transparent'
                  : 'border border-[var(--color-border-glow)]'
              }`}
          />
        </div>

        {/* İçerik */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <div
              className="flex flex-col cursor-pointer group"
              onClick={() => navigate(`/profile/${comment.author.nickname}`)}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-white text-[15px] group-hover:underline">
                  {comment.author.username}
                </span>

                {/* YORUM YAZARI ROZETİ */}
                {(() => {
                  const authorBadge = getHighestBadge(comment.author.level || 1)
                  if (!authorBadge) return null
                  return (
                    <div
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md ${authorBadge.bg}`}
                      title={t(`gamification.badge_${authorBadge.id}_desc`)}
                    >
                      <authorBadge.icon className={`w-3 h-3 ${authorBadge.color}`} />
                      <span className={`text-[10px] font-bold tracking-wide uppercase ${authorBadge.color}`}>
                        {t(`gamification.badge_${authorBadge.id}_name`)}
                      </span>
                    </div>
                  )
                })()}

                <span className="text-sm text-slate-600">·</span>
                <span className="text-sm text-slate-500 hover:underline group-hover:underline">
                  {formatTime(comment.created_at)}
                </span>
              </div>
              <span className="text-xs text-slate-500 truncate">
                @{comment.author.nickname}
              </span>
            </div>

            {/* Menü */}
            {(isMyComment || isAdmin) && (
              <div className="relative">
                {showDeleteConfirm ? (
                  <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4">
                    <span className="text-xs text-rose-400">Emin misin?</span>
                    <button
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="text-xs font-bold text-white bg-rose-500 px-2 py-1 rounded hover:bg-rose-600 disabled:opacity-50"
                    >
                      {isDeleting ? '...' : 'Sil'}
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      İptal
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => setIsMenuOpen(!isMenuOpen)}
                      className="p-1.5 text-slate-500 hover:text-white rounded-full hover:bg-[var(--color-surface-hover)] transition-colors"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 8a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4z" /></svg>
                    </button>
                    {isMenuOpen && (
                      <div className="absolute right-0 mt-1 w-32 bg-[var(--color-surface-dark)] border border-[var(--color-border-glow)] rounded-xl shadow-xl z-20 py-1">
                        {isMyComment && (
                          <button
                            onClick={() => { setIsEditing(true); setIsMenuOpen(false); }}
                            className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-[var(--color-surface-hover)] hover:text-white"
                          >
                            Düzenle
                          </button>
                        )}
                        <button
                          onClick={() => { setShowDeleteConfirm(true); setIsMenuOpen(false); }}
                          className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                        >
                          Sil
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {isEditing ? (
            <div className="mt-2 relative z-10 w-full">
              <textarea
                autoFocus
                className="w-full min-h-[60px] bg-[var(--color-base)] border border-[var(--color-border-glow)] rounded-lg p-2 text-[15px] text-white focus:outline-none focus:border-blue-500 transition-colors resize-y overflow-hidden"
                value={editContent}
                onChange={(e) => {
                  setEditContent(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = (e.target.scrollHeight) + 'px'
                }}
              />
              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setIsEditing(false); setEditContent(comment.content); }}
                  className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={!editContent.trim()}
                  className="px-3 py-1.5 rounded-full text-xs font-bold bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 disabled:opacity-50"
                >
                  Kaydet
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-[15px] leading-relaxed text-slate-200 whitespace-pre-wrap break-words">
              {comment.content}
            </p>
          )}

          <div className="mt-2.5 flex items-center gap-4">
            <button
              onClick={handleLikeToggle}
              className={`flex items-center gap-1.5 text-sm transition-colors group ${isLiked ? 'text-rose-500' : 'text-slate-500 hover:text-rose-400'}`}
            >
              <div className={`p-1.5 rounded-full transition-colors ${isLiked ? 'bg-rose-500/10' : 'group-hover:bg-rose-500/10'}`}>
                <motion.div
                  whileTap={{ scale: 0.8 }}
                  animate={{ scale: isLiked ? [1, 1.25, 1] : 1 }}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                </motion.div>
              </div>
              <span className="font-medium">{likeCount > 0 ? likeCount : ''}</span>
            </button>

            <button
              onClick={() => onReply(comment.id, comment.author.nickname)}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-400 transition-colors group"
            >
              <div className="p-1.5 rounded-full transition-colors group-hover:bg-blue-500/10">
                <MessageSquare className="w-4 h-4" />
              </div>
              <span className="font-medium">Yanıtla</span>
            </button>
          </div>
        </div>
      </div>

      {/* Çocuk Yorumlar (Replies) */}
      {childrenComments.length > 0 && (
        <div className="mt-2">
          {childrenComments.map(child => (
            <CommentItem
              key={child.id}
              comment={child}
              childrenComments={child.children}
              currentUserContext={currentUserContext}
              onReply={onReply}
              onDeleteSuccess={onDeleteSuccess}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}
