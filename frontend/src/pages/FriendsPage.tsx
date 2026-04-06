import { Search, Users } from 'lucide-react'
import SidebarLayout from '../components/common/SidebarLayout'
import { useTranslation } from 'react-i18next'
import { useSocket } from '../context/SocketContext'
import ConfirmModal from '../components/common/ConfirmModal'

// Hooks & Components
import { useFriendsManager } from '../hooks/useFriendsManager'
import FriendsHeader from '../components/friends/FriendsHeader'
import FriendCard from '../components/friends/FriendCard'

export default function FriendsPage() {
  const { onlineUsers } = useSocket()
  const { t } = useTranslation()

  const {
    friends,
    filteredFriends,
    loading,
    searchQuery,
    setSearchQuery,
    isRemoveModalOpen,
    setIsRemoveModalOpen,
    selectedFriend,
    isRemoving,
    handleRemoveFriendRequest,
    confirmRemoveFriend
  } = useFriendsManager()

  return (
    <SidebarLayout>
      <FriendsHeader friendsCount={friends.length} />

      <div className="p-6">
        <div className="relative mb-8 group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-blue-500 transition-colors">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            placeholder={t('common.search')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--color-surface-dark)] border border-[var(--color-border-glow)] focus:border-blue-500 focus:bg-[var(--color-surface)] rounded-2xl py-3 pl-12 pr-4 text-white placeholder-slate-500 outline-none transition-all shadow-lg"
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse bg-[var(--color-surface)]/50 rounded-2xl p-4 border border-[var(--color-border-glow)] flex gap-4">
                <div className="w-14 h-14 bg-slate-800 rounded-full" />
                <div className="flex-1 space-y-2 py-2">
                  <div className="h-4 bg-slate-800 rounded w-3/4" />
                  <div className="h-3 bg-slate-800 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredFriends.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center px-4">
            <div className="w-20 h-20 bg-[var(--color-surface)] rounded-full flex items-center justify-center mb-6 border border-[var(--color-border-glow)] shadow-inner">
              <Users className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">
              {searchQuery ? t('feed.no_results_found') : t('profile.no_connections')}
            </h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFriends.map((friend) => (
              <FriendCard
                key={friend.id}
                friend={friend}
                isOnline={onlineUsers.includes(friend.id)}
                onRemove={handleRemoveFriendRequest}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={isRemoveModalOpen}
        title={t('profile.remove_friend_confirm_title')}
        message={t('profile.remove_friend_confirm', { nickname: selectedFriend?.nickname })}
        onConfirm={confirmRemoveFriend}
        onCancel={() => setIsRemoveModalOpen(false)}
        isLoading={isRemoving}
        variant="danger"
        confirmText={t('profile.remove_friend')}
      />
    </SidebarLayout>
  )
}