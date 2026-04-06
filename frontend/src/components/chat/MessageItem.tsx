import { memo } from 'react'
import { getMediaUrl } from '../../lib/api'

interface User {
  id: number
  username: string
  nickname: string
  avatar_url: string
}

interface Message {
  id: number
  content: string
  sender_id: number
  sender: User
  is_read: boolean
  created_at: string
}

interface MessageItemProps {
  message: Message
  isMe: boolean
}

function MessageItem({ message, isMe }: MessageItemProps) {
  return (
    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-4 px-4`}>
      <div className={`flex min-w-0 max-w-[85%] sm:max-w-[70%] ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end gap-2`}>
        {!isMe && (
          <img
            src={getMediaUrl(message.sender?.avatar_url)}
            alt="Avatar"
            className="w-8 h-8 rounded-full border border-[var(--color-border-glow)] object-cover mb-1"
          />
        )}
        <div className="flex flex-col">
          <div className={`rounded-2xl px-4 py-2 text-sm shadow-lg ${isMe
              ? 'bg-blue-600 text-white rounded-br-none'
              : 'bg-[var(--color-surface)] text-slate-100 border border-[var(--color-border-glow)] rounded-bl-none'
            }`}>
            <p className="whitespace-pre-wrap break-words [word-break:break-word] [overflow-wrap:anywhere]">{message.content}</p>
          </div>
          <div className={`flex items-center gap-1.5 mt-1 px-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
            <span className="text-[10px] text-slate-500 font-medium">
              {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            {isMe && (
              <span className={`text-[10px] font-bold ${message.is_read ? 'text-emerald-400' : 'text-slate-600'}`}>
                {message.is_read ? '✓✓' : '✓'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default memo(MessageItem)
