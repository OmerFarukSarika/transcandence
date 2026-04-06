import { ArrowUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'

interface NewPostsNotificationProps {
  show: boolean
  onClick: () => void
}

export default function NewPostsNotification({ show, onClick }: NewPostsNotificationProps) {
  const { t } = useTranslation()

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.9 }}
          className="sticky top-20 z-20 flex justify-center mt-4 pointer-events-none"
        >
          <button
            onClick={onClick}
            className="pointer-events-auto flex items-center gap-3 px-6 py-3 bg-blue-600/90 text-white text-sm font-black uppercase tracking-widest rounded-full shadow-[0_4px_30px_rgba(59,130,246,0.3)] backdrop-blur-md hover:bg-blue-500 hover:scale-105 transition-all active:scale-95 border border-white/10 ring-2 ring-white/5"
          >
            <ArrowUp className="w-4 h-4" />
            {t('feed.new_posts_available', { defaultValue: 'New Posts Available' })}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
