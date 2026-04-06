import { useState, useEffect } from 'react'
import { api, getMediaUrl } from '../../lib/api'
import { Users, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

interface Friend {
  id: number
  username: string
  nickname: string
  avatar_url: string
}

interface FriendsWidgetProps {
  nickname: string
  totalCount: number
  onSeeAll?: () => void
}

export default function FriendsWidget({ nickname, totalCount, onSeeAll }: FriendsWidgetProps) {
  const [friends, setFriends] = useState<Friend[]>([])
  const [loading, setLoading] = useState(true)
  const { t } = useTranslation()

  useEffect(() => {
    if (nickname) {
      fetchPreviewFriends()
    }
  }, [nickname])

  async function fetchPreviewFriends() {
    try {
      // Fetch only the first 9 friends for the preview
      const { data } = await api.get(`/users/friends/list/${nickname}`, {
        params: { page: 1, limit: 9 }
      })
      if (Array.isArray(data)) {
        setFriends(data)
      }
    } catch (err) {
      console.warn('Could not fetch friends preview:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-4 backdrop-blur-sm animate-pulse">
        <div className="h-4 bg-slate-800 rounded w-1/3 mb-4" />
        <div className="grid grid-cols-3 gap-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-square bg-slate-800 rounded-lg" />
          ))}
        </div>
      </div>
    )
  }

  if (totalCount === 0 || friends.length === 0) {
    return null // Don't show if no friends
  }

  return (
    <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-4 backdrop-blur-sm hover:border-slate-700/60 transition-colors group">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <span className="text-sm font-bold text-slate-300 uppercase tracking-wider">
            {t('common.friends')}
          </span>
          <span className="text-xs font-medium text-slate-500">
            {totalCount}
          </span>
        </div>
        
        {totalCount > 0 && (
          <button 
            onClick={onSeeAll}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-0.5 transition-colors"
          >
            {t('common.see_all')}
            <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {friends.map((friend) => (
          <Link
            key={friend.id}
            to={`/profile/${friend.nickname}`}
            className="block aspect-square relative group/avatar overflow-hidden rounded-xl border border-slate-800 hover:border-blue-500/50 transition-all shadow-md"
            title={friend.username}
          >
            <img 
              src={getMediaUrl(friend.avatar_url)} 
              alt={friend.username}
              className="w-full h-full object-cover transition-transform group-hover/avatar:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-end p-1">
              <span className="text-[8px] text-white font-medium truncate w-full">{friend.username}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
