import React from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { Zap, Milestone } from 'lucide-react'
import { getAllBadges, calculateXpProgress } from '../../utils/gamification'
import type { UserProfile, UserStats } from '../../types/user'

interface ProfileGamificationProps {
  profileUser: UserProfile
  stats: UserStats | null
}

const ProfileGamification: React.FC<ProfileGamificationProps> = ({ profileUser, stats }) => {
  const { t } = useTranslation()

  return (
    <div className="mt-8 px-4 sm:mx-6 sm:px-0 grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Level & XP Bar */}
      <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-4 backdrop-blur-sm shadow-xl shadow-black/20">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-blue-400" />
            </div>
            <span className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
              {t('gamification.level')} {profileUser.level || 1}
            </span>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {t('gamification.xp_to_next', { xp: 420 - ((profileUser.xp || 0) % 420) })}
          </span>
        </div>

        <div className="relative h-2.5 w-full bg-slate-800 rounded-full overflow-hidden shadow-inner">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${calculateXpProgress(profileUser.xp || 0)}%` }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-600 to-indigo-400 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
          />
        </div>

        <div className="mt-4 flex gap-4">
          <div className="flex flex-col">
            <span className="text-xl font-bold text-white">{stats?.total_posts || 0}</span>
            <span className="text-[10px] text-slate-500 uppercase font-bold">{t('gamification.stats_posts')}</span>
          </div>
          <div className="w-px h-8 bg-slate-800 my-auto" />
          <div className="flex flex-col">
            <span className="text-xl font-bold text-white">{stats?.total_likes || 0}</span>
            <span className="text-[10px] text-slate-500 uppercase font-bold">{t('gamification.stats_likes')}</span>
          </div>
        </div>
      </div>

      {/* Badges Display */}
      <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-4 backdrop-blur-sm shadow-xl shadow-black/20">
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">
          {t('gamification.badges_title')}
        </h4>
        <div className="flex flex-wrap gap-3">
          {getAllBadges(profileUser.level || 1).length > 0 ? (
            getAllBadges(profileUser.level || 1).map(badge => (
              <div
                key={badge.id}
                className={`group relative w-10 h-10 ${badge.bg} rounded-xl flex items-center justify-center transition-all hover:scale-110 hover:shadow-lg`}
                title={t(`gamification.badge_${badge.id}_name`)}
              >
                <badge.icon className={`w-6 h-6 ${badge.color}`} />

                {/* Tooltip on hover */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-900 border border-slate-700 rounded-lg text-[10px] text-slate-300 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-2xl">
                  <p className="font-bold text-white mb-1">{t(`gamification.badge_${badge.id}_name`)}</p>
                  <p>{t(`gamification.badge_${badge.id}_desc`)}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="flex items-center gap-2 text-slate-600 italic text-xs">
              <Milestone className="w-4 h-4" />
              <span>No achievements yet. Keep coding!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProfileGamification
