import { UserMinus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getMediaUrl } from '../../lib/api'
import { useTranslation } from 'react-i18next'
import type { Friend } from '../../hooks/useFriendsManager'

interface FriendCardProps {
  friend: Friend
  isOnline: boolean
  onRemove: (friend: Friend) => void
}

export default function FriendCard({ friend, isOnline, onRemove }: FriendCardProps) {
  const navigate = useNavigate()
  const { t } = useTranslation()

  if (!friend) return null

  return (
    <div
      className="group relative bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] p-4 rounded-2xl border border-[var(--color-border-glow)] transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] cursor-pointer"
      onClick={() => navigate(`/profile/${friend.nickname}`)}
    >
      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <img
            src={getMediaUrl(friend.avatar_url)}
            alt={friend.username || 'User'}
            className="w-14 h-14 rounded-full object-cover border-2 border-[var(--color-border-glow)] group-hover:border-blue-500/50 transition-colors"
          />
          {isOnline && (
            <span className="absolute bottom-0 right-0 w-4 h-4 bg-emerald-500 border-4 border-[var(--color-surface)] rounded-full shadow-sm" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-white truncate group-hover:text-blue-400 transition-colors">
            {friend.username || 'Bilinmeyen Kullanıcı'}
          </h4>
          <p className="text-sm text-slate-500 truncate">@{friend.nickname || 'anonim'}</p>
          {friend.bio && (
            <p className="text-xs text-slate-400 truncate mt-1 italic italic">
              {friend.bio}
            </p>
          )}
        </div>
      </div>

      <div className="absolute top-4 right-4 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onRemove(friend)
          }}
          className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all"
          title={t('profile.remove_friend')}
        >
          <UserMinus className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}
