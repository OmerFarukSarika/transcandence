import ReactDOM from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSocket } from '../context/SocketContext'
import { getMediaUrl } from '../lib/api'

export type ConnectionUser = {
  id: number
  username: string
  nickname: string
  avatar_url?: string
}

interface ConnectionsModalProps {
  isOpen: boolean
  onClose: () => void
  type: 'followers' | 'following'
  users: ConnectionUser[]
  title?: string
}
export default function ConnectionsModal({ isOpen, onClose, type, users, title: customTitle }: ConnectionsModalProps) {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { onlineUsers } = useSocket()



  const title = customTitle || (type === 'followers' ? t('profile.followers_title') : t('profile.following_title'))

  return ReactDOM.createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-2xl bg-[var(--color-surface-dark)] border border-[var(--color-border-glow)] shadow-2xl cursor-default"
          >
            {/* Modal Başlık */}
            <div className="flex items-center justify-between border-b border-[var(--color-border-glow)] px-5 py-4">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-white text-base">{title}</h2>
                <span className="text-sm text-slate-400 font-medium">
                  {users.length.toLocaleString(i18n.language.startsWith('tr') ? 'tr-TR' : 'en-US')}
                </span>
              </div>
              <button
                onClick={onClose}
                className="rounded-full p-1.5 text-slate-400 hover:text-white hover:bg-[var(--color-surface-hover)] transition-colors"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Kullanıcı Listesi */}
            <div className="max-h-72 overflow-y-auto">
              {users.length === 0 ? (
                <div className="py-10 text-center text-slate-500 text-sm">{t('profile.no_connections')}</div>
              ) : (
                <div className="divide-y divide-[var(--color-border-glow)]">
                  {users.map(u => (
                    <div
                      key={u.id}
                      className="flex items-center gap-3 px-5 py-3 hover:bg-[var(--color-surface-hover)]/30 cursor-pointer transition-colors"
                      onClick={() => {
                        onClose()
                        navigate(`/profile/${u.nickname}`)
                      }}
                    >
                      <div className="relative">
                        <img
                          src={getMediaUrl(u.avatar_url)}
                          alt={u.username}
                          className="h-10 w-10 rounded-full border border-[var(--color-border-glow)] object-cover bg-slate-800"
                        />
                        {onlineUsers.includes(u.id) && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-[var(--color-surface-dark)]" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-white text-sm truncate">{u.username}</p>
                        <p className="text-slate-400 text-xs truncate">@{u.nickname}</p>
                      </div>
                      <svg
                        className="h-4 w-4 text-slate-600 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
