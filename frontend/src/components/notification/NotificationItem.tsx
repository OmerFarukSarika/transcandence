import { motion } from 'framer-motion'
import { Bell, Heart, UserPlus, Repeat, MessageCircle } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { getMediaUrl } from '../../lib/api'
import type { Notification, NotificationCategory } from '../../types/notification'

interface NotificationItemProps {
  notification: Notification
  onFriendAction: (requestId: number, action: 'accept' | 'decline', notificationId: number) => void
  locale: any
}

export default function NotificationItem({ notification, onFriendAction, locale }: NotificationItemProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const getIcon = (type: NotificationCategory) => {
    switch (type) {
      case 'LIKE': return <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
      case 'FOLLOW': return <UserPlus className="w-5 h-5 text-blue-500" />
      case 'FRIEND_REQUEST': return <UserPlus className="w-5 h-5 text-indigo-500" />
      case 'FRIEND_ACCEPT': return <UserPlus className="w-5 h-5 text-emerald-500" />
      case 'REPOST': return <Repeat className="w-5 h-5 text-emerald-500" />
      case 'COMMENT': return <MessageCircle className="w-5 h-5 text-sky-500" />
      case 'SYSTEM': return <Bell className="w-5 h-5 text-blue-400 glow-blue shadow-lg" />
      default: return <Bell className="w-5 h-5 text-slate-400" />
    }
  }

  const handleClick = () => {
    if (notification.type === 'FOLLOW' || notification.type === 'FRIEND_REQUEST' || notification.type === 'FRIEND_ACCEPT') {
      navigate(`/profile/${notification.sender.nickname}`)
    } else if (notification.post_id) {
      navigate(`/post/${notification.post_id}`)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`flex items-start gap-4 p-4 hover:bg-[var(--color-surface-hover)]/30 transition-colors cursor-pointer overflow-hidden ${!notification.is_read ? 'bg-blue-500/5' : ''}`}
      onClick={handleClick}
    >
      <div className="mt-1 shrink-0">
        {getIcon(notification.type)}
      </div>
      <div className="flex gap-3 min-w-0 flex-1">
        <img
          src={getMediaUrl(notification.sender.avatar_url)}
          alt={notification.sender.username}
          className="w-10 h-10 rounded-full object-cover border border-[var(--color-border-glow)] bg-slate-800"
        />
        <div className="flex flex-col min-w-0 overflow-hidden">
          <p className="text-sm text-slate-300 leading-relaxed break-words overflow-hidden word-break-break-all">
            <span className="font-bold text-white mr-1">{notification.sender.username}</span>
            {notification.type === 'SYSTEM' ? (
              <span className="text-blue-400 font-bold break-words">{notification.message}</span>
            ) : (
              t(`notifications.type_${notification.type.toLowerCase()}`, { name: '' }).trim()
            )}
          </p>
          {notification.type === 'FRIEND_REQUEST' && notification.friend_request_id && (
            <div className="flex gap-2 mt-3" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => onFriendAction(notification.friend_request_id!, 'accept', notification.id)}
                className="text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-full transition-colors"
              >
                {t('profile.accept_request')}
              </button>
              <button
                onClick={() => onFriendAction(notification.friend_request_id!, 'decline', notification.id)}
                className="text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-1.5 rounded-full transition-colors border border-slate-700"
              >
                {t('common.decline')}
              </button>
            </div>
          )}
          <span className="text-xs text-slate-500 mt-1">
            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true, locale: locale })}
          </span>
        </div>
      </div>
    </motion.div>
  )
}
