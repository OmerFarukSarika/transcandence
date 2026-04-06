import { useNavigate } from 'react-router-dom'
import SidebarLayout from '../components/common/SidebarLayout'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { MessageSquare } from 'lucide-react'
import MessageItem from '../components/chat/MessageItem'
import MessageInput from '../components/chat/MessageInput'
import ChatSidebar from '../components/chat/ChatSidebar'
import ChatHeader from '../components/chat/ChatHeader'
import { useChatManager } from '../hooks/useChatManager'

export default function ChatPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t } = useTranslation()

  const {
    conversations,
    friends,
    activeConversation,
    newChatUser,
    messages,
    loading,
    sending,
    onlineUsers,
    messagesEndRef,
    handleSendMessage,
    setActiveConversation,
    setNewChatUser
  } = useChatManager()

  return (
    <SidebarLayout rightPanel={null}>
      <div className="flex h-[calc(100vh-64px)] sm:h-screen overflow-hidden bg-[var(--color-base)]/20 backdrop-blur-md">

        {/* SOLL PANEL - Konuşma Listesi */}
        <ChatSidebar
          conversations={conversations}
          friends={friends}
          onlineUsers={onlineUsers}
          activeConversationId={activeConversation?.id}
          newChatUser={newChatUser}
          loading={loading && conversations.length === 0}
          currentUserId={user?.id}
        />

        {/* SAĞ PANEL - Chat Detay */}
        <div className={`flex-1 min-w-0 flex flex-col bg-[var(--color-base)]/10 ${(!activeConversation && !newChatUser) ? 'hidden sm:flex' : 'flex'}`}>
          {(activeConversation || newChatUser) ? (
            <>
              {/* Chat Header */}
              <ChatHeader
                otherUser={activeConversation ? (activeConversation.user_one.id === user?.id ? activeConversation.user_two : activeConversation.user_one) : newChatUser!}
                onBack={() => { setActiveConversation(null); setNewChatUser(null); navigate('/chat'); }}
              />

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar min-w-0">
                {messages.length === 0 && (
                  <div className="flex h-full items-center justify-center text-slate-500 text-sm italic">
                    {t('chat.empty_conversation')}
                  </div>
                )}
                {messages.map((m) => (
                  <MessageItem
                    key={m.id}
                    message={m}
                    isMe={(m.sender?.id || m.sender_id) === user?.id}
                  />
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <MessageInput
                onSend={handleSendMessage}
                sending={sending}
                disabled={loading}
              />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center opacity-40">
              <div className="w-24 h-24 rounded-full bg-slate-800/50 flex items-center justify-center mb-6 border border-[var(--color-border-glow)]">
                <MessageSquare size={48} className="text-slate-500" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">{t('chat.welcome_title')}</h3>
              <p className="max-w-xs text-sm text-slate-400">
                {t('chat.welcome_subtitle')}
              </p>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  )
}
