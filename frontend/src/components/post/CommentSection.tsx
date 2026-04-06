import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Sparkles, Send, X } from 'lucide-react'
import { api, getMediaUrl } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import CommentItem from './CommentItem'
import type { CommentType } from './CommentItem'

interface CommentSectionProps {
  postId: number
  postContent: string
}

export default function CommentSection({ postId }: CommentSectionProps) {
  const { user, token } = useAuth()
  const { t } = useTranslation()

  const [comments, setComments] = useState<CommentType[]>([])
  const [loading, setLoading] = useState(true)

  // Yorum input state'i
  const [inputValue, setInputValue] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Reply (Yanıt) durumu state'i
  const [replyTo, setReplyTo] = useState<{ id: number, nickname: string } | null>(null)

  // AI Enhance state'i
  const [isEnhancing, setIsEnhancing] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    fetchComments()
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [postId])

  async function fetchComments() {
    try {
      const { data } = await api.get<CommentType[]>(`/posts/${postId}/comments`)
      setComments(data)
    } catch {
      toast.error(t('feed.err_fetch_comments'))
    } finally {
      setLoading(false)
    }
  }

  // Yorumları ağaç yapısına çevir (Sınırsız derinlik)
  const getCommentTree = () => {
    const buildTree = (parentId: number | null | undefined): CommentType[] => {
      return comments
        .filter(c => {
          if (!parentId) return !c.parent_id // null veya undefined olanlar ana yorumdur
          return c.parent_id == parentId // == kullanarak string-number uyuşmazlığını önleriz
        })
        .map(child => ({
          ...child,
          children: buildTree(child.id)
        }))
    }
    return buildTree(null)
  }

  const handleReplyClick = (commentId: number, nickname: string) => {
    setReplyTo({ id: commentId, nickname })
    inputRef.current?.focus()
  }

  const cancelReply = () => {
    setReplyTo(null)
  }

  const handleDeleteSuccess = (id: number) => {
    setComments(prev => prev.filter(c => c.id !== id && c.parent_id != id))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || !user) return

    setIsSubmitting(true)
    try {
      const { data: newComment } = await api.post(`/posts/${postId}/comments`, {
        content: inputValue.trim(),
        parentId: replyTo?.id
      })

      // Gelen yorum DB tablosundan döndüğü için arayüzdeki isMyComment vb. proplar için "author" objesini eklemeliyiz
      const commentWithAuthor: CommentType = {
        ...newComment,
        author: {
          id: user.id, // AuthContext'ten alınan id
          username: user.username,
          nickname: user.nickname,
          avatar_url: user.avatar_url || ''
        }
      }

      setComments(prev => [...prev, commentWithAuthor])
      setInputValue('')
      setReplyTo(null)
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('feed.err_send_comment'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEnhanceClick = () => {
    if (!inputValue.trim()) {
      toast.error(t('feed.err_ai_draft_required'))
      return
    }

    if (isEnhancing) {
      // İptal Butonu İşlevi
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      setIsEnhancing(false)
      return
    }

    startEnhancementStream()
  }
  const startEnhancementStream = () => {
    setIsEnhancing(true)
    const currentDraft = inputValue.trim()
    setInputValue('')

    const baseUrl = import.meta.env.VITE_API_URL || `${window.location.origin}/api`
    const url = new URL(`${baseUrl}/posts/${postId}/enhance-comment`)
    url.searchParams.append('draftComment', currentDraft)

    abortControllerRef.current = new AbortController()

    fetch(url.toString(), {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'text/event-stream'
      },
      signal: abortControllerRef.current.signal
    })
      .then(async (response) => {
        if (!response.ok) {
          let errorMsg = t('feed.ai_busy_error')
          try {
            const errData = await response.json()
            errorMsg = errData.message || errorMsg
          } catch { }
          throw new Error(errorMsg)
        }

        if (!response.body) throw new Error('Body empty')
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let streamText = ''
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')

          // Partial chunk buffer handling
          buffer = lines.pop() || ''

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const dataStr = line.replace('data: ', '').trim()
                if (!dataStr || dataStr === '[DONE]') continue

                const parsed = JSON.parse(dataStr)
                
                if (parsed.error) {
                  toast.error(parsed.error)
                  reader.cancel()
                  setIsEnhancing(false)
                  return
                }

                if (parsed.content) {
                  streamText += parsed.content
                  setInputValue(streamText)
                }
              } catch (e) {
                // Fallback for non-json strings if any
                const strVal = line.replace('data: ', '').trim()
                if (strVal && strVal !== '[DONE]') {
                  streamText += strVal
                  setInputValue(streamText)
                }
              }
            }
          }
        }
      })
      .catch((err: any) => {
        if (err.name !== 'AbortError') {
          toast.error(err.message || t('feed.ai_network_error'))
        }
      })
      .finally(() => {
        setIsEnhancing(false)
        abortControllerRef.current = null
      })
  }



  const commentTree = getCommentTree()

  return (
    <div className="flex flex-col">
      {/* Yorum Listesi */}
      <div className="divide-y divide-[var(--color-border-glow)] px-4 sm:px-6 mb-6 mt-4">
        {loading ? (
          <div className="py-10 text-center text-slate-500 text-sm">{t('common.loading')}</div>
        ) : commentTree.length === 0 ? (
          <div className="py-10 text-center text-slate-500 text-sm animate-in fade-in">
            {t('feed.no_comments_yet')}
          </div>
        ) : (
          commentTree.map(parentComment => (
            <CommentItem
              key={parentComment.id}
              comment={parentComment}
              childrenComments={parentComment.children}
              currentUserContext={user ? { id: user.id, nickname: user.nickname } : null}
              onReply={handleReplyClick}
              onDeleteSuccess={handleDeleteSuccess}
              depth={0}
            />
          ))
        )}
      </div>

      {/* Yorum Input Alanı Kapsayıcısı (Sabit / Sticky yapılabilir) */}
      <div className="sticky bottom-0 border-t border-[var(--color-border-glow)] bg-[var(--color-surface-dark)] p-4 sm:p-6 pb-safe">

        {/* Yanıt Verilen Kişi Bilgisi */}
        {replyTo && (
          <div className="mb-3 flex items-center justify-between rounded-lg bg-blue-500/10 px-3 py-2 text-sm border border-blue-500/20">
            <span className="text-blue-200">
              {t('feed.replying_to', { name: replyTo.nickname })}
            </span>
            <button onClick={cancelReply} className="text-blue-400 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex gap-3 sm:gap-4 items-end">
          <img
            src={getMediaUrl(user?.avatar_url)}
            alt="Profil"
            className="hidden sm:block h-10 w-10 sm:h-12 sm:w-12 rounded-full border border-slate-700 bg-slate-800 object-cover mb-1"
          />

          <div className="flex-1 relative rounded-2xl bg-[var(--color-base)] border border-[var(--color-border-glow)] transition-colors focus-within:border-blue-500/50 focus-within:bg-[var(--color-surface)]">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              disabled={isEnhancing}
              placeholder={replyTo ? t('feed.reply_placeholder') : t('feed.comment_placeholder')}
              spellCheck="false"
              className="w-full min-h-[50px] max-h-32 resize-none bg-transparent p-3 sm:p-4 text-sm  text-slate-100 placeholder-slate-500 outline-none"
              rows={Math.min(4, inputValue.split('\n').length || 1)}
            />

            {/* Aksiyon Butonları (AI & Send) */}
            <div className="flex justify-between items-center p-2 pt-0 pb-2">
              <div className="pl-2 relative group">
                <button
                  type="button"
                  onClick={handleEnhanceClick}
                  disabled={!inputValue.trim() && !isEnhancing}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${isEnhancing
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                    : 'bg-gradient-to-r from-violet-600/20 to-fuchsia-600/20 text-fuchsia-300 hover:from-violet-600/40 hover:to-fuchsia-600/40 border border-fuchsia-500/20 hover:border-fuchsia-500/40 disabled:opacity-40 disabled:grayscale'
                    }`}
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isEnhancing ? 'animate-spin' : ''}`} />
                  {isEnhancing ? t('common.cancel') : t('common.ai_enhance')}
                </button>
              </div>

              <motion.button
                whileTap={{ scale: 0.95 }}
                type="submit"
                disabled={!inputValue.trim() || isSubmitting || isEnhancing}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white transition-all hover:bg-blue-500 hover:shadow-[0_0_15px_rgba(59,130,246,0.3)] disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-700"
              >
                {isSubmitting ? (
                  <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                ) : (
                  <Send className="w-4 h-4 ml-0.5" />
                )}
              </motion.button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
