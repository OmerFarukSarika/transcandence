import { useTranslation } from 'react-i18next'

interface NotificationsHeaderProps {
  onClearAll: () => void
  showClearButton: boolean
}

export default function NotificationsHeader({ onClearAll, showClearButton }: NotificationsHeaderProps) {
  const { t } = useTranslation()

  return (
    <div className="sticky top-0 z-20 backdrop-blur-xl border-b border-[var(--color-border-glow)] bg-[var(--color-base)]/80 px-6 py-4 flex items-center justify-between">
      <h1 className="text-xl font-bold text-white uppercase tracking-tight">{t('notifications.title')}</h1>
      {showClearButton && (
        <button
          onClick={onClearAll}
          className="text-xs font-semibold text-slate-400 hover:text-red-400 transition-colors uppercase tracking-widest px-3 py-1.5 rounded-full hover:bg-red-400/10 border border-transparent hover:border-red-400/20"
        >
          {t('notifications.clear_all')}
        </button>
      )}
    </div>
  )
}
