import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { X, Users, ChevronRight } from 'lucide-react'
import { getMediaUrl } from '../../lib/api'
import type { UserProfile, UserStats } from '../../types/user'
import type { ChatUser } from '../../types/chat'

interface ProfileFriendsModalProps {
  isOpen: boolean
  onClose: () => void
  profileUser: UserProfile
  stats: UserStats | null
  friendsList: ChatUser[]
  loadingFriends: boolean
  onlineUsers: number[]
}

const ProfileFriendsModal: React.FC<ProfileFriendsModalProps> = ({
  isOpen,
  onClose,
  profileUser,
  stats,
  friendsList,
  loadingFriends,
  onlineUsers
}) => {
  const { t } = useTranslation()
  const navigate = useNavigate()

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 backdrop-blur-md bg-black/60 animate-in fade-in duration-300">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-[var(--color-surface)] border border-[var(--color-border-glow)] w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
      >
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white leading-tight">
                {profileUser.username} {t('common.friends')}
              </h3>
              <p className="text-xs text-slate-500">{stats?.total_friends || 0} {t('common.friends')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {loadingFriends ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse p-2">
                  <div className="w-12 h-12 bg-slate-800 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-800 rounded w-1/3" />
                    <div className="h-3 bg-slate-800 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : friendsList.length === 0 ? (
            <div className="py-20 text-center">
              <Users className="w-12 h-12 text-slate-700 mx-auto mb-4" />
              <p className="text-slate-500">{t('profile.no_connections')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {friendsList.map((friend) => (
                <div
                  key={friend.id}
                  onClick={() => {
                    onClose()
                    navigate(`/profile/${friend.nickname}`)
                  }}
                  className="flex items-center gap-4 p-3 rounded-2xl hover:bg-white/5 border border-transparent hover:border-slate-800 transition-all cursor-pointer group"
                >
                  <div className="relative">
                    <img
                      src={getMediaUrl(friend.avatar_url)}
                      alt={friend.username}
                      className="w-12 h-12 rounded-full object-cover border-2 border-slate-800 group-hover:border-blue-500/50 transition-colors"
                    />
                    {onlineUsers.includes(friend.id) && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[var(--color-surface)] rounded-full" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-white truncate group-hover:text-blue-400 transition-colors">{friend.username}</h4>
                    <p className="text-xs text-slate-500 truncate">@{friend.nickname}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-blue-400 transition-colors" />
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default ProfileFriendsModal
