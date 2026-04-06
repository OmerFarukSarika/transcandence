import { forwardRef, useState, memo } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api, getMediaUrl } from '../../lib/api'
import { toast } from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import ConfirmModal from '../common/ConfirmModal'

import type { UserSearchType } from '../../types/user'

interface UserCardProps {
  user: UserSearchType
}

const UserCard = forwardRef<HTMLDivElement, UserCardProps>(({ user }, ref) => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { user: currentUser } = useAuth()

  const [status, setStatus] = useState(user.friendship)
  const [isLoading, setIsLoading] = useState(false)
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false)

  const handleFriendAction = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (isLoading) return

    const currentStatus = status?.status || 'none'

    if (currentStatus === 'accepted') {
      setIsConfirmModalOpen(true)
      return
    }

    performAction()
  }

  const performAction = async () => {
    setIsLoading(true)
    try {
      const currentStatus = status?.status || 'none'
      const isSender = status?.isSender

      if (currentStatus === 'none' || currentStatus === 'declined') {
        const { data } = await api.post(`/users/friends/request/${user.nickname}`)
        toast.success(data.message || t('profile.request_sent'))
        setStatus({ status: 'pending', isSender: true })
      } else if (currentStatus === 'pending' && isSender) {
        // Withdraw
        const { data } = await api.delete(`/users/friends/${user.nickname}`)
        toast.success(data.message || t('profile.withdraw_request'))
        setStatus(null)
      } else if (currentStatus === 'accepted') {
        // Unfriend (already confirmed)
        const { data } = await api.delete(`/users/friends/${user.nickname}`)
        toast.success(data.message)
        setStatus(null)
        setIsConfirmModalOpen(false)
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('common.error'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <motion.div
        ref={ref}
        whileHover={{ y: -2 }}
        onClick={() => navigate(`/profile/${user.nickname}`)}
        className="group relative overflow-hidden border-b border-[var(--color-border-glow)] bg-[var(--color-base)]/30 p-4 sm:p-5 transition-all hover:bg-[var(--color-surface-hover)]/30 hover:shadow-[0_0_20px_rgba(59,130,246,0.05)] cursor-pointer flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={getMediaUrl(user.avatar_url)}
            alt="Avatar"
            className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-full border border-[var(--color-border-glow)] object-cover bg-slate-800 transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-white text-[15px] sm:text-lg truncate group-hover:underline">{user.username}</span>
            <span className="text-slate-500 text-xs sm:text-sm truncate">@{user.nickname || user.username.toLowerCase()}</span>
            {user.bio && (
              <span className="text-slate-400 text-sm mt-1 truncate max-w-sm hidden sm:block">{user.bio}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {currentUser?.id !== user.id && (
            <button
              onClick={handleFriendAction}
              disabled={isLoading || (status?.status === 'pending' && !status?.isSender)}
              className={`group/btn rounded-full px-4 py-1.5 text-xs font-bold transition-all disabled:opacity-50 ${status?.status === 'accepted'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20'
                : status?.status === 'pending'
                  ? status.isSender
                    ? 'bg-slate-800 text-slate-400 hover:bg-red-500/10 hover:text-red-400'
                    : 'bg-blue-600 text-white'
                  : 'bg-white text-black hover:bg-slate-200 shadow-lg'
                }`}
            >
              {status?.status === 'accepted' ? (
                <span className="flex items-center gap-1">
                  <span className="group-hover/btn:hidden">{t('common.mutual_friends')}</span>
                  <span className="hidden group-hover/btn:inline">{t('common.remove')}</span>
                </span>
              ) : status?.status === 'pending' ? (
                status.isSender ? (
                  <span className="flex items-center gap-1">
                    <span className="group-hover/btn:hidden">{t('profile.request_sent')}</span>
                    <span className="hidden group-hover/btn:inline">{t('profile.withdraw_request')}</span>
                  </span>
                ) : t('profile.accept_request')
              ) : (
                t('profile.add_friend')
              )}
            </button>
          )}

          <button
            className="rounded-full bg-[var(--color-surface)] border border-[var(--color-border-glow)] px-4 py-1.5 text-xs font-bold text-white transition-all hover:bg-white hover:text-black hidden sm:block"
            onClick={(e) => { e.stopPropagation(); navigate(`/profile/${user.nickname}`) }}
          >
            {t('common.view_profile')}
          </button>
        </div>
      </motion.div>

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        title={t('profile.remove_friend_confirm_title')}
        message={t('profile.remove_friend_confirm', { nickname: user.nickname })}
        onConfirm={performAction}
        onCancel={() => setIsConfirmModalOpen(false)}
        isLoading={isLoading}
        confirmText={t('profile.remove_friend')}
        variant="danger"
      />
    </>
  )
})

UserCard.displayName = 'UserCard'

export default memo(UserCard)
