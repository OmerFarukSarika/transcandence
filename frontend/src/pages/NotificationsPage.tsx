import { Bell } from 'lucide-react'
import { AnimatePresence } from 'framer-motion'
import SidebarLayout from '../components/common/SidebarLayout'
import { useTranslation } from 'react-i18next'

// Hooks & Components
import { useNotifications } from '../hooks/useNotifications'
import NotificationsHeader from '../components/notification/NotificationsHeader'
import NotificationItem from '../components/notification/NotificationItem'

export default function NotificationsPage() {
  const { t } = useTranslation()
  const {
    notifications,
    loading,
    handleFriendAction,
    handleClearAll,
    getLocale
  } = useNotifications()

  return (
    <SidebarLayout>
      <NotificationsHeader 
        onClearAll={handleClearAll} 
        showClearButton={notifications.length > 0} 
      />

      <div className="min-h-screen">
        {loading ? (
          <div className="flex flex-col">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="animate-pulse p-4 border-b border-[var(--color-border-glow)] flex gap-4">
                <div className="w-12 h-12 bg-slate-800 rounded-full" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-slate-800 rounded w-3/4" />
                  <div className="h-3 bg-slate-800 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center px-4">
            <div className="w-20 h-20 bg-[var(--color-surface)] rounded-full flex items-center justify-center mb-6 border border-[var(--color-border-glow)]">
              <Bell className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">{t('notifications.empty')}</h3>
          </div>
        ) : (
          <div className="divide-y divide-[var(--color-border-glow)] overflow-hidden">
            <AnimatePresence>
              {notifications.map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  onFriendAction={handleFriendAction}
                  locale={getLocale()}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </SidebarLayout>
  )
}
