import { Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface FriendsHeaderProps {
  friendsCount: number
}

export default function FriendsHeader({ friendsCount }: FriendsHeaderProps) {
  const { t } = useTranslation()

  return (
    <div className="sticky top-0 z-20 backdrop-blur-xl border-b border-[var(--color-border-glow)] bg-[var(--color-base)]/80 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Users className="w-6 h-6 text-blue-500" />
        <h1 className="text-xl font-bold text-white uppercase tracking-tight">{t('common.friends')}</h1>
        <span className="bg-blue-500/10 text-blue-400 text-xs font-bold px-2 py-0.5 rounded-full border border-blue-500/20">
          {friendsCount}
        </span>
      </div>
    </div>
  )
}
