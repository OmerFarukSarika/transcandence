import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { api, getMediaUrl } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useTranslation } from 'react-i18next'

interface CreatePostFormProps {
  onSuccess: () => void
}

export default function CreatePostForm({ onSuccess }: CreatePostFormProps) {
  const { user, token } = useAuth()
  const [content, setContent] = useState('')
  const [isPosting, setIsPosting] = useState(false)
  const { t } = useTranslation()

  // AI State
  const [isEnhancing, setIsEnhancing] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Şık Bildirim (Toast) State
  const [toast, setToast] = useState<{ message: string, type: 'error' | 'success' } | null>(null)

  function showToast(message: string, type: 'error' | 'success' = 'error') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4500) // 4.5 saniye sonra kendi kendine kaybolur
  }



  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim() || content.length > 280) return

    setIsPosting(true)
    try {
      await api.post('/posts', { content })
      setContent('')
      showToast(t('feed.post_shared_success'), 'success')
      onSuccess() // Ana bileşene "Post atıldı, listeyi yenile" diyoruz.
    } catch (err: any) {
      // Backend ModerationInterceptor'den gelen hatayı yakalayıp "Şık Toast" olarak gösteriyoruz!
      showToast(err.response?.data?.message || t('common.error'), 'error')
    } finally {
      setIsPosting(false)
    }
  }

  async function handleAIEnhance() {
    const textToSend = content.trim()
    if (!textToSend) return

    setIsEnhancing(true)
    setContent('')

    const ctrl = new AbortController()
    abortControllerRef.current = ctrl

    try {
      const baseUrl = import.meta.env.VITE_API_URL ?? `${window.location.origin}/api`
      const response = await fetch(`${baseUrl}/ai/enhance?text=${encodeURIComponent(textToSend)}`, {
        signal: ctrl.signal,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'text/event-stream'
        }
      })

      if (!response.ok) {
        showToast(t('feed.ai_busy_error'), 'error');
        throw new Error('AI yanıt vermedi.');
      }
      if (!response.body) throw new Error('AI Body boş.');
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let streamText = ''
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')

        // Son parçayı bitmemiş olabileceği için buffer'da bırakıyoruz:
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const dataStr = line.replace('data: ', '').trim()
              if (!dataStr) continue
              const parsed = JSON.parse(dataStr)
              if (parsed.error) {
                showToast(parsed.error, 'error')
                break
              }
              if (parsed.content) {
                streamText += parsed.content
                setContent(streamText)
              }
            } catch (jsonErr) { }
          }
        }
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        showToast(t('feed.ai_network_error'), 'error')
      }
    } finally {
      setIsEnhancing(false)
    }
  }

  function stopAIEnhance() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      setIsEnhancing(false)
      showToast(t('feed.ai_cancel_toast'), 'error')
    }
  }

  return (
    <div className="relative mb-2 sm:mb-6 overflow-hidden border-b sm:border sm:rounded-2xl border-[var(--color-border-glow)] bg-gradient-to-br from-[var(--color-surface-dark)] to-[var(--color-base)] p-5 sm:p-6 shadow-xl backdrop-blur-xl sm:mx-6 sm:mt-6 transition-all focus-within:border-blue-500/40 focus-within:shadow-[0_0_30px_rgba(59,130,246,0.15)] group/editor">

      {/* Özel Şık Toast (Bildirim) Balonu */}
      {toast && (
        <div className={`absolute top-4 right-4 z-50 flex max-w-xs items-center gap-3 rounded-2xl px-4 py-3 shadow-[0_0_20px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all animate-in slide-in-from-top-4 fade-in duration-300 border ${toast.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-200' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-200'
          }`}>
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${toast.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
            {toast.type === 'error' ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            )}
          </div>
          <span className="text-sm font-medium leading-snug">{toast.message}</span>
        </div>
      )}

      {/* Dekoratif Arkaplan Gradyanı */}
      <div className="pointer-events-none absolute -right-20 -top-20 z-0 h-40 w-40 rounded-full bg-blue-500/10 blur-[80px] transition-opacity group-focus-within/editor:opacity-100 opacity-50"></div>

      <div className="relative z-10 flex gap-4">
        <Link to={`/profile/${user?.nickname}`} className="shrink-0 pt-1 group">
          <div className="relative">
            <img src={getMediaUrl(user?.avatar_url)} alt="Avatar" className="h-12 w-12 rounded-full border-2 border-transparent group-hover:border-blue-500/50 bg-slate-800 object-cover transition-colors" />
            <div className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--color-surface-dark)] bg-emerald-500"></div>
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          <form onSubmit={handleSubmit} className="flex flex-col h-full justify-between">
            <textarea
              className="w-full resize-none border-none bg-transparent pt-2 text-xl sm:text-2xl text-slate-100 placeholder-slate-500 outline-none focus:ring-0 leading-relaxed font-light transition-all min-h-[60px]"
              placeholder={t('feed.post_placeholder')}
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={280}
              disabled={isPosting || isEnhancing}
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border-glow)] pt-4">

              {/* Sol Taraf (Medya Butonları & AI) */}
              <div className="flex items-center gap-1 sm:gap-2">


                <div className="h-6 w-px bg-[var(--color-border-glow)] mx-1 sm:mx-2 hidden xs:block"></div>

                {!isEnhancing ? (
                  <button
                    type="button"
                    onClick={handleAIEnhance}
                    disabled={!content.trim() || isPosting}
                    className="group flex flex-shrink-0 items-center justify-center gap-2 rounded-xl border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-400 transition-all hover:border-violet-500/40 hover:bg-violet-500/20 hover:shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:text-violet-300 disabled:opacity-40"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    <span className="hidden xs:inline">{t('common.ai_enhance')}</span>
                    <span className="inline xs:hidden">AI</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopAIEnhance}
                    className="flex flex-shrink-0 items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 transition-all hover:bg-red-500/20 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)] hover:text-red-300"
                  >
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500"></span>
                    </span>
                    <span className="hidden xs:inline">{t('feed.ai_enhance_cancel')}</span>
                    <span className="inline xs:hidden">{t('common.cancel')}</span>
                  </button>
                )}
              </div>

              {/* Sağ Taraf (Karakter Sayacı & Paylaş Butonu) */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium ${content.length > 260 ? 'text-red-400' : 'text-slate-500'}`}>
                    {content.length}/280
                  </span>
                  {content.length > 0 && (
                    <svg className="w-5 h-5 -rotate-90" viewBox="0 0 36 36">
                      <path className="text-[var(--color-surface)]" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831a 15.9155 15.9155 0 0 1 0 -31.831" />
                      <path className={content.length > 260 ? 'text-red-500 transition-all' : 'text-blue-500 transition-all'} strokeDasharray={`${(content.length / 280) * 100}, 100`} strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831a 15.9155 15.9155 0 0 1 0 -31.831" />
                    </svg>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={!content.trim() || content.length > 280 || isPosting || isEnhancing}
                  className="rounded-full bg-blue-600 px-6 py-2 text-sm font-semibold text-white shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-all hover:bg-blue-500 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPosting ? t('feed.posting') : t('feed.share')}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
