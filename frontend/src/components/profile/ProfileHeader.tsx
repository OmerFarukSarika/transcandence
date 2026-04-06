import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getMediaUrl } from '../../lib/api'
import type { UserProfile, AuthUser } from '../../types/user'

interface ProfileHeaderProps {
  profileUser: UserProfile
  currentUser: AuthUser | null
  isMyProfile: boolean
  onlineUsers: number[]
  friendshipStatus: { status: 'none' | 'pending' | 'accepted' | 'self', isSender?: boolean, requestId?: number }
  handleFriendAction: () => void
  isToggleLoading: boolean
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profileUser,
  currentUser,
  isMyProfile,
  onlineUsers,
  friendshipStatus,
  handleFriendAction,
  isToggleLoading
}) => {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()

  return (
    <>
      <div className="h-32 sm:h-52 w-full relative overflow-hidden bg-slate-900 border-b border-[var(--color-border-glow)]">
        <img
          src={getMediaUrl(profileUser.banner_url || '/uploads/banners/default.png')}
          alt="Profile cover"
          className="w-full h-full object-cover animate-in fade-in duration-700"
        />
      </div>

      <div className="px-0 sm:px-6 relative pb-4">
        <div className="px-4 sm:px-0 flex justify-between items-end -mt-12 sm:-mt-16 mb-4">
          <div className="relative">
            <img
              src={getMediaUrl(profileUser.avatar_url)}
              alt={`${profileUser.username} avatar`}
              className="h-24 w-24 sm:h-32 sm:w-32 rounded-full border-4 border-[var(--color-base)] bg-slate-800 object-cover shadow-lg"
            />
            {onlineUsers.includes(profileUser.id) && (friendshipStatus.status === 'accepted' || isMyProfile) && (
              <span className="absolute bottom-2 right-2 h-4 w-4 sm:h-6 sm:w-6 rounded-full bg-emerald-500 border-4 border-[var(--color-base)] shadow-lg" title="Online" />
            )}
          </div>

          {isMyProfile ? (
            <button
              onClick={() => navigate('/settings')}
              className="mb-2 rounded-full border border-slate-600 px-4 py-1.5 font-bold text-white transition-colors hover:bg-slate-800"
            >
              {t('common.edit_profile')}
            </button>
          ) : currentUser ? (
            <div className="flex flex-wrap justify-end gap-2 mb-2">
              <button
                onClick={() => navigate(`/chat/${profileUser.nickname}`)}
                className="rounded-full border border-slate-600 px-4 py-1.5 font-bold text-white transition-colors hover:bg-slate-800 text-sm"
              >
                {t('profile.send_message')}
              </button>

              <button
                onClick={handleFriendAction}
                disabled={isToggleLoading}
                className={`group/btn rounded-full px-5 py-1.5 font-bold transition-all text-sm disabled:opacity-50 ${friendshipStatus.status === 'accepted'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20'
                  : friendshipStatus.status === 'pending'
                    ? friendshipStatus.isSender
                      ? 'bg-slate-800 text-slate-400 hover:bg-red-500/10 hover:text-red-400'
                      : 'bg-blue-600 text-white hover:bg-blue-500'
                    : 'bg-white text-black hover:bg-slate-100'
                  }`}
              >
                {friendshipStatus.status === 'accepted' ? t('common.mutual_friends') :
                  friendshipStatus.status === 'pending' ? (
                    friendshipStatus.isSender ? (
                      <span className="flex items-center gap-1">
                        <span className="group-hover/btn:hidden">{t('profile.request_sent')}</span>
                        <span className="hidden group-hover/btn:inline">{t('profile.withdraw_request')}</span>
                      </span>
                    ) : t('profile.accept_request')
                  ) :
                    t('profile.add_friend')}
              </button>
            </div>
          ) : null}
        </div>

        <div className="px-4 sm:px-0 mb-6">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            {profileUser.username}
            {profileUser.country && <span className="text-sm font-normal text-slate-500 border border-slate-700/50 bg-slate-800/50 px-2 py-0.5 rounded-full">{profileUser.country}</span>}
          </h1>
          <p className="text-slate-500 mb-4">@{profileUser.nickname || profileUser.username.toLowerCase()}</p>

          <p className="mt-2 text-[15px] text-slate-200 whitespace-pre-wrap">
            {profileUser.bio || <span className="italic text-slate-600">{t('profile.no_bio')}</span>}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-400">
            {profileUser.website_url && (
              <div className="flex gap-1.5 items-center hover:text-blue-400 transition-colors">
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                <a href={profileUser.website_url.startsWith('http') ? profileUser.website_url : `https://${profileUser.website_url}`} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                  {profileUser.website_url.replace(/^https?:\/\//, '')}
                </a>
              </div>
            )}
            {profileUser.birth_date && profileUser.show_birth_date && (
              <div className="flex gap-1.5 items-center">
                <span className="text-slate-500">🎂</span>
                <span>{t('profile.birth_date_localized', { date: new Date(profileUser.birth_date).toLocaleDateString(i18n.language.startsWith('tr') ? 'tr-TR' : i18n.language.startsWith('fr') ? 'fr-FR' : 'en-US') })}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default ProfileHeader
