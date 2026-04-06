import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { getMediaUrl } from '../../lib/api'
import type { ChatUser } from '../../types/chat'

interface ChatHeaderProps {
  otherUser: ChatUser;
  onBack: () => void;
}

export default function ChatHeader({ otherUser, onBack }: ChatHeaderProps) {
  const navigate = useNavigate()

  return (
    <div className="p-4 border-b border-[var(--color-border-glow)] flex items-center justify-between bg-[var(--color-surface-dark)]/50 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="sm:hidden p-1 text-slate-400">
          <ChevronLeft />
        </button>
        <img
          src={getMediaUrl(otherUser.avatar_url)}
          alt=""
          className="h-10 w-10 rounded-full border border-[var(--color-border-glow)] object-cover cursor-pointer"
          onClick={() => navigate(`/profile/${otherUser.nickname}`)}
        />
        <div>
          <h2
            className="font-bold text-white hover:underline cursor-pointer"
            onClick={() => navigate(`/profile/${otherUser.nickname}`)}
          >
            {otherUser.username}
          </h2>
        </div>
      </div>
    </div>
  )
}
