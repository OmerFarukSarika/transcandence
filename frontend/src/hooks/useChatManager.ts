import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import type {
  ChatUser,
  Message,
  Conversation
} from '../types/chat'

export function useChatManager() {
  const { nickname } = useParams<{ nickname?: string }>()
  const { user } = useAuth()
  const { socket, setUnreadMessagesCount, onlineUsers } = useSocket()
  const { t } = useTranslation()

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [friends, setFriends] = useState<ChatUser[]>([])
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null)
  const [newChatUser, setNewChatUser] = useState<ChatUser | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 100);
  }, [])

  const fetchConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/chat/conversations')
      setConversations(data)
    } catch (err) {
      toast.error(t('chat.err_fetch_conversations'))
    } finally {
      setLoading(false)
    }
  }, [t])

  const fetchFriends = useCallback(async (nick: string) => {
    try {
      const { data } = await api.get(`/users/friends/list/${nick}`)
      setFriends(data)
    } catch (err) {
      console.warn('Arkadaş listesi alınamadı', err)
    }
  }, [])

  const fetchMessages = useCallback(async (convId: number) => {
    setLoading(true)
    try {
      const { data } = await api.get(`/chat/conversations/${convId}/messages`)
      setMessages(data)
    } catch (err) {
      toast.error(t('chat.err_fetch_messages'))
    } finally {
      setLoading(false)
    }
  }, [t])

  const fetchNewChatUser = useCallback(async (nick: string) => {
    try {
      const { data } = await api.get(`/users/${nick}`)
      setNewChatUser(data)
      setActiveConversation(null)
      setMessages([])
    } catch (err) {
      console.error('Yeni kullanıcı bilgileri alınamadı', err)
    }
  }, [])

  const handleSelectConversation = useCallback(async (conv: Conversation) => {
    setActiveConversation(conv)
    setNewChatUser(null)

    const conversationUnreadCount = conv.messages?.filter(m => (m.sender?.id || m.sender_id) !== user?.id && !m.is_read).length || 0
    if (conversationUnreadCount > 0) {
      setUnreadMessagesCount(prev => Math.max(0, prev - conversationUnreadCount))
      setConversations(prev => prev.map(c =>
        c.id === conv.id
          ? { ...c, messages: c.messages.map(m => ({ ...m, is_read: true })) }
          : c
      ))
    }

    await fetchMessages(conv.id)
  }, [user?.id, setUnreadMessagesCount, fetchMessages])

  const handleSendMessage = async (text: string) => {
    let receiverNickname = ''
    if (activeConversation) {
      receiverNickname = activeConversation.user_one.id === user?.id
        ? activeConversation.user_two.nickname
        : activeConversation.user_one.nickname
    } else if (newChatUser) {
      receiverNickname = newChatUser.nickname
    }

    if (!receiverNickname) return

    if (text.length > 2000) {
      toast.error(t('chat.err_message_too_long'));
      return;
    }

    setSending(true)
    try {
      const { data } = await api.post(`/chat/${receiverNickname}/send`, { content: text })
      setMessages(prev => [...prev, data])

      setConversations(prev => {
        const convId = Number(data.conversation_id || (data as any).conversation?.id);
        const existingConv = prev.find(c => Number(c.id) === convId) || prev.find(c =>
          (Number(c.user_one.id) === Number(data.sender_id) || Number(c.user_two.id) === Number(data.sender_id)) &&
          (c.user_one.nickname === receiverNickname || c.user_two.nickname === receiverNickname)
        );

        if (existingConv) {
          const updatedConv = {
            ...existingConv,
            messages: [...(existingConv.messages || []), data],
            updated_at: data.created_at
          };
          return [updatedConv, ...prev.filter(c => Number(c.id) !== Number(existingConv.id))];
        }
        return prev;
      });

      if (newChatUser) {
        fetchConversations()
        setNewChatUser(null)
      }
    } catch (err) {
      toast.error(t('chat.err_send_message'))
    } finally {
      setSending(false)
    }
  }

  // 🔄 Initial Data Fetch
  useEffect(() => {
    setUnreadMessagesCount(0)
    fetchConversations()
    if (user) {
      fetchFriends(user.nickname)
    }
  }, [user, setUnreadMessagesCount, fetchConversations, fetchFriends])

  // 🔄 Socket Listeners
  useEffect(() => {
    if (!socket) return

    const handleNewMessage = (message: Message) => {
      const convId = Number(message.conversation_id || message.conversation?.id);
      const isForActive = activeConversation && (
        Number(activeConversation.id) === convId ||
        (Number(message.sender_id) === (activeConversation.user_one.id === user?.id ? Number(activeConversation.user_two.id) : Number(activeConversation.user_one.id)))
      )

      const messageToProcess = isForActive ? { ...message, is_read: true } : message;

      if (isForActive) {
        setMessages(prev => [...prev, messageToProcess])
        api.patch(`/chat/conversations/${activeConversation.id}/read`).catch(() => { })
      } else if (newChatUser && Number(message.sender_id) === Number(newChatUser.id)) {
        setMessages(prev => [...prev, messageToProcess])
        setNewChatUser(null)
      } else {
        setUnreadMessagesCount(prev => prev + 1)
      }

      setConversations(prev => {
        const existingConv = prev.find(c => Number(c.id) === convId) || prev.find(c =>
          (Number(c.user_one.id) === Number(message.sender_id) || Number(c.user_two.id) === Number(message.sender_id)) &&
          (Number(c.user_one.id) === Number(user?.id) || Number(c.user_two.id) === Number(user?.id))
        );

        if (existingConv) {
          const updatedConv = {
            ...existingConv,
            id: existingConv.id || convId,
            messages: [...(existingConv.messages || []), messageToProcess],
            updated_at: message.created_at
          };
          return [updatedConv, ...prev.filter(c => Number(c.id) !== Number(existingConv.id))];
        }
        return prev;
      });

      const hasConv = conversations.some(c => Number(c.id) === convId)
      if (!hasConv && !isForActive) {
        fetchConversations()
      }
    }

    const handleMessagesRead = (data: { conversationId: number, readMessageIds: number[] }) => {
      if (activeConversation && Number(activeConversation.id) === Number(data.conversationId)) {
        setMessages(prev => prev.map(m =>
          data.readMessageIds.includes(m.id) ? { ...m, is_read: true } : m
        ))
      }
      setConversations(prev => prev.map(c =>
        Number(c.id) === Number(data.conversationId)
          ? { ...c, messages: c.messages?.map(m => data.readMessageIds.includes(m.id) ? { ...m, is_read: true } : m) }
          : c
      ))
    }

    socket.on('newMessage', handleNewMessage)
    socket.on('messagesRead', handleMessagesRead)

    return () => {
      socket.off('newMessage', handleNewMessage)
      socket.off('messagesRead', handleMessagesRead)
    }
  }, [socket, activeConversation, newChatUser, conversations, user, setUnreadMessagesCount, fetchConversations])

  // 🔄 URL-based selection logic
  useEffect(() => {
    if (nickname) {
      const conv = conversations.find(c =>
        c.user_one.nickname === nickname || c.user_two.nickname === nickname
      )
      if (conv) {
        if (activeConversation?.id !== conv.id) {
          handleSelectConversation(conv)
        }
      } else {
        if (newChatUser?.nickname !== nickname) {
          fetchNewChatUser(nickname)
        }
      }
    } else {
      setActiveConversation(null)
      setNewChatUser(null)
      setMessages([])
    }
  }, [nickname, conversations, activeConversation, newChatUser, fetchNewChatUser, handleSelectConversation])

  // 🔄 Auto-scroll on new messages
  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  return {
    conversations,
    friends,
    activeConversation,
    newChatUser,
    messages,
    loading,
    sending,
    onlineUsers,
    messagesEndRef,
    handleSelectConversation,
    handleSendMessage,
    setActiveConversation,
    setNewChatUser
  }
}
