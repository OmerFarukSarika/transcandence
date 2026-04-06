import React from 'react'
import { useTranslation } from 'react-i18next'
import type { UserStats } from '../../types/user'

interface ProfileStatsProps {
  stats: UserStats | null
  onFriendsClick: () => void
}

const ProfileStats: React.FC<ProfileStatsProps> = ({ stats, onFriendsClick }) => {
  const { t } = useTranslation()

  return (
    <div className="mt-6 flex items-center gap-6 border-y border-slate-800/50 py-4 px-4 sm:mx-6 sm:px-0">
      <div className="flex items-center gap-2">
        <span className="text-lg font-bold text-white">{stats?.total_posts || 0}</span>
        <span className="text-sm text-slate-500">{t('common.posts')}</span>
      </div>

      <button
        onClick={onFriendsClick}
        className="flex items-center gap-2 hover:bg-white/5 px-2 py-1 rounded-lg transition-colors group"
      >
        <span className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">{stats?.total_friends || 0}</span>
        <span className="text-sm text-slate-500 group-hover:text-slate-300 transition-colors">{t('common.friends')}</span>
      </button>

      <div className="flex items-center gap-2">
        <span className="text-lg font-bold text-white">{stats?.total_likes || 0}</span>
        <span className="text-sm text-slate-500">{t('common.likes')}</span>
      </div>
    </div>
  )
}

export default ProfileStats
