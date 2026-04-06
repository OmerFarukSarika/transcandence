import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getMediaUrl } from '../../lib/api'
import ChatSearch from './ChatSearch'
import type { Conversation, ChatUser } from '../../types/chat'

interface ChatSidebarProps {
  conversations: Conversation[];
  friends: ChatUser[];
  onlineUsers: number[];
  activeConversationId?: number;
  newChatUser: ChatUser | null;
  loading: boolean;
  currentUserId?: number;
}

export default function ChatSidebar({
  conversations,
  friends,
  onlineUsers,
  activeConversationId,
  newChatUser,
  loading,
  currentUserId
}: ChatSidebarProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')

  const isUserOnline = (userId: number) => onlineUsers.includes(userId)

  const getOtherUser = (conv: Conversation) => {
    return conv.user_one.id === currentUserId ? conv.user_two : conv.user_one
  }

  const filteredConversations = conversations.filter(c => {
    const other = getOtherUser(c)
    return other.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      other.nickname.toLowerCase().includes(searchQuery.toLowerCase())
  })

  const filteredFriends = searchQuery.trim() !== ''
    ? friends.filter(f => {
      const matchesQuery = f.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.nickname.toLowerCase().includes(searchQuery.toLowerCase())
      const hasConversation = conversations.some(c => getOtherUser(c).id === f.id)
      return matchesQuery && !hasConversation
    })
    : []

  return (
    <div className={`w-full sm:w-80 md:w-96 border-r border-[var(--color-border-glow)] flex flex-col shrink-0 ${activeConversationId || newChatUser ? 'hidden sm:flex' : 'flex'}`}>
      <div className="p-4 border-b border-[var(--color-border-glow)] flex items-center justify-between">
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
          {t('common.messages')}
        </h1>
      </div>

      <ChatSearch onSearch={setSearchQuery} />

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {loading && conversations.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">{t('common.loading')}</div>
        ) : (
          <>
            {/* New conversation started but no messages yet */}
            {newChatUser && !conversations.some(c => getOtherUser(c).id === newChatUser.id) && (
              <div
                onClick={() => navigate(`/chat/${newChatUser.nickname}`)}
                className="flex items-center gap-3 p-4 cursor-pointer transition-all bg-blue-600/10 border-l-2 border-blue-500"
              >
                <div className="relative shrink-0">
                  <img src={getMediaUrl(newChatUser.avatar_url)} alt="" className="h-12 w-12 rounded-full border border-[var(--color-border-glow)] object-cover" />
                  {isUserOnline(newChatUser.id) && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-[var(--color-base)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold text-white truncate">{newChatUser.username}</span>
                  </div>
                  <p className="text-sm text-blue-400 italic truncate mt-0.5">
                    {t('chat.start_new_message')}
                  </p>
                </div>
              </div>
            )}

            {filteredConversations.length === 0 && !newChatUser ? (
              <div className="p-10 text-center text-slate-500 text-sm">{t('chat.no_messages_found')}</div>
            ) : (
              filteredConversations.map(conv => {
                const other = getOtherUser(conv)
                const sortedMessages = conv.messages ? [...conv.messages].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) : []
                const lastMsg = sortedMessages.length > 0 ? sortedMessages[sortedMessages.length - 1] : null
                const isActive = activeConversationId === conv.id
                const unreadCount = conv.messages?.filter(m => (m.sender?.id || m.sender_id) !== currentUserId && !m.is_read).length || 0

                return (
                  <div
                    key={`conv-${conv.id}`}
                    onClick={() => navigate(`/chat/${other.nickname}`)}
                    className={`flex items-center gap-3 p-4 cursor-pointer transition-all hover:bg-[var(--color-surface-hover)] border-l-2 ${isActive ? 'bg-blue-600/10 border-blue-500' : 'border-transparent'}`}
                  >
                    <div className="relative shrink-0">
                      <div className="relative">
                        <img
                          src={getMediaUrl(other.avatar_url)}
                          alt=""
                          className="h-12 w-12 rounded-full border border-[var(--color-border-glow)] object-cover"
                        />
                        {isUserOnline(other.id) && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-[var(--color-base)]" />
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-3 w-3 rounded-full bg-blue-500 ring-2 ring-[var(--color-base)]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline">
                        <span className={`truncate ${unreadCount > 0 ? 'font-bold text-white' : 'font-semibold text-slate-200'}`}>{other.username}</span>
                        {lastMsg && (
                          <span className={`text-[10px] shrink-0 ${unreadCount > 0 ? 'text-blue-400 font-bold' : 'text-slate-500'}`}>
                            {new Date(lastMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <p className={`text-sm truncate mt-0.5 ${unreadCount > 0 ? 'text-white font-medium' : 'text-slate-500'}`}>
                        {lastMsg ? lastMsg.content : t('chat.no_messages_yet')}
                      </p>
                    </div>
                  </div>
                )
              })
            )}

            {/* Friend results */}
            {searchQuery.trim() !== '' && filteredFriends.length > 0 && (
              <>
                <div className="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-900/30">
                  {t('common.friends')}
                </div>
                {filteredFriends.map(friend => (
                  <div
                    key={`friend-${friend.id}`}
                    onClick={() => navigate(`/chat/${friend.nickname}`)}
                    className="flex items-center gap-3 p-4 cursor-pointer transition-all hover:bg-[var(--color-surface-hover)] border-l-2 border-transparent"
                  >
                    <div className="relative shrink-0">
                      <img
                        src={getMediaUrl(friend.avatar_url)}
                        alt=""
                        className="h-12 w-12 rounded-full border border-[var(--color-border-glow)] object-cover opacity-70"
                      />
                      {isUserOnline(friend.id) && (
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-[var(--color-base)]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline">
                        <span className="font-semibold text-slate-300 truncate">{friend.username}</span>
                      </div>
                      <p className="text-xs text-blue-500 italic truncate mt-1">
                        {t('chat.start_new_message')}
                      </p>
                    </div>
                  </div>
                ))}
              </>
            )}

            {searchQuery.trim() !== '' && filteredConversations.length === 0 && filteredFriends.length === 0 && (
              <div className="p-10 text-center text-slate-500 text-sm">
                {t('chat.no_messages_found')}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
