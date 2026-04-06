import { useParams } from 'react-router-dom'
import { FileQuestion } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import SidebarLayout from '../components/common/SidebarLayout'
import PostFeed from '../components/post/PostFeed'
import { useTranslation } from 'react-i18next'
import { useSocket } from '../context/SocketContext'

// Hooks & Components
import { useProfileManager } from '../hooks/useProfileManager'
import ProfileSuspended from '../components/user/ProfileSuspended'
import ProfileHeader from '../components/profile/ProfileHeader'
import ProfileStats from '../components/profile/ProfileStats'
import ProfileGamification from '../components/profile/ProfileGamification'
import ProfileFriendsModal from '../components/profile/ProfileFriendsModal'

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { user: currentUser } = useAuth()
  const { t } = useTranslation()
  const { onlineUsers } = useSocket()

  const {
    profileUser,
    activeTab,
    setActiveTab,
    userPosts,
    setUserPosts,
    likedPosts,
    setLikedPosts,
    loading,
    stats,
    friendshipStatus,
    isToggleLoading,
    handleFriendAction,
    isFriendsModalOpen,
    setIsFriendsModalOpen,
    friendsList,
    loadingFriends,
    fetchFriendsList,
    hasMore,
    loadingMore,
    lastElementRef
  } = useProfileManager({ id })

  if (!profileUser) {
    if (loading) {
      return (
        <SidebarLayout>
          <div className="h-32 sm:h-52 w-full bg-slate-800 animate-pulse"></div>
          <div className="px-0 sm:px-6 relative pb-10">
            <div className="px-4 sm:px-0 flex justify-between items-end -mt-12 sm:-mt-16 mb-4 animate-pulse">
              <div className="h-24 w-24 rounded-full bg-slate-700 border-4 border-[var(--color-base)]"></div>
            </div>
          </div>
        </SidebarLayout>
      )
    }
    return (
      <SidebarLayout>
        <div className="flex min-h-screen items-center justify-center text-slate-300">
          {t('profile.profile_not_found')}
        </div>
      </SidebarLayout>
    )
  }

  // 🛡️ BAN KONTROLÜ
  if (profileUser.is_banned && currentUser?.role !== 'admin' && currentUser?.role !== 'moderator') {
    return <ProfileSuspended />
  }

  const isMyProfile = currentUser?.nickname === profileUser.nickname

  const emptyPostsState = (
    <div className="py-20 my-4 flex flex-col items-center justify-center text-center px-4 border border-[var(--color-border-glow)] bg-[var(--color-surface)] rounded-2xl mx-4 sm:mx-0 animate-in fade-in duration-500">
      <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mb-4 transition-transform hover:scale-105">
        <FileQuestion className="w-7 h-7 text-slate-400" />
      </div>
      <h3 className="text-lg font-bold text-white mb-1">{t('common.no_posts')}</h3>
      <p className="text-sm text-slate-400 max-w-xs mt-1 leading-relaxed">
        {isMyProfile ? t('profile.no_posts_my_subtitle') : t('profile.no_posts_other_subtitle')}
      </p>
    </div>
  )

  const emptyLikesState = (
    <div className="py-20 my-4 flex flex-col items-center justify-center text-center px-4 border border-[var(--color-border-glow)] bg-[var(--color-surface)] rounded-2xl mx-4 sm:mx-0 animate-in fade-in duration-500">
      <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mb-4 transition-transform hover:scale-105">
        <FileQuestion className="w-7 h-7 text-slate-400" />
      </div>
      <h3 className="text-lg font-bold text-white mb-1">{t('common.no_likes')}</h3>
      <p className="text-sm text-slate-400 max-w-xs mt-1 leading-relaxed">
        {isMyProfile ? t('profile.no_likes_my_subtitle') : t('profile.no_likes_other_subtitle')}
      </p>
    </div>
  )

  return (
    <SidebarLayout>
      <ProfileHeader
        profileUser={profileUser}
        currentUser={currentUser}
        isMyProfile={isMyProfile}
        onlineUsers={onlineUsers}
        friendshipStatus={friendshipStatus}
        handleFriendAction={handleFriendAction}
        isToggleLoading={isToggleLoading}
      />

      <ProfileStats
        stats={stats}
        onFriendsClick={() => {
          fetchFriendsList()
          setIsFriendsModalOpen(true)
        }}
      />

      <ProfileGamification
        profileUser={profileUser}
        stats={stats}
      />

      {/* Tabs */}
      <div className="mt-8 border-b border-slate-800/60 sticky top-0 bg-[var(--color-base)]/80 backdrop-blur-xl z-20">
        <div className="flex px-2 sm:px-4">
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex-1 sm:flex-none px-6 py-4 text-sm font-bold transition-all relative ${activeTab === 'posts' ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {t('common.posts')}
            {activeTab === 'posts' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 rounded-t-full shadow-[0_0_10px_rgba(59,130,246,0.5)]" />}
          </button>
          <button
            onClick={() => setActiveTab('likes')}
            className={`flex-1 sm:flex-none px-6 py-4 text-sm font-bold transition-all relative ${activeTab === 'likes' ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {t('common.likes')}
            {activeTab === 'likes' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-red-500 rounded-t-full shadow-[0_0_10px_rgba(239,68,68,0.5)]" />}
          </button>
        </div>
      </div>

      <div className="pb-20 min-h-[400px]">
        {activeTab === 'posts' ? (
          userPosts.length === 0 && !loading ? emptyPostsState : (
            <PostFeed
              posts={userPosts}
              hasMore={hasMore && activeTab === 'posts'}
              loadingInitial={loading && userPosts.length === 0}
              loadingMore={loadingMore && activeTab === 'posts'}
              lastElementRef={lastElementRef}
              onDelete={(id) => setUserPosts(prev => prev.filter(p => p.id !== id))}
              emptyState={emptyPostsState}
            />
          )
        ) : (
          likedPosts.length === 0 && !loading ? emptyLikesState : (
            <PostFeed
              posts={likedPosts}
              hasMore={hasMore && activeTab === 'likes'}
              loadingInitial={loading && likedPosts.length === 0}
              loadingMore={loadingMore && activeTab === 'likes'}
              lastElementRef={lastElementRef}
              onDelete={(id) => setLikedPosts(prev => prev.filter(p => p.id !== id))}
              emptyState={emptyLikesState}
            />
          )
        )}
      </div>

      <ProfileFriendsModal
        isOpen={isFriendsModalOpen}
        onClose={() => setIsFriendsModalOpen(false)}
        profileUser={profileUser}
        stats={stats}
        friendsList={friendsList}
        loadingFriends={loadingFriends}
        onlineUsers={onlineUsers}
      />
    </SidebarLayout>
  )
}