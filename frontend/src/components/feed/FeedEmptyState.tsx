import { Search, PenLine } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'

interface FeedEmptyStateProps {
  searchQuery?: string
  isUserSearch?: boolean
}

export default function FeedEmptyState({ searchQuery, isUserSearch }: FeedEmptyStateProps) {
  const { t } = useTranslation()

  const isSearch = !!searchQuery?.trim()

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="py-24 mt-8 flex flex-col items-center justify-center text-center px-4"
    >
      <div className="relative group mb-8">
        {/* Decorative Glow Background */}
        <div className="absolute inset-0 rounded-full bg-blue-500/20 blur-[40px] group-hover:bg-blue-500/30 transition-all duration-500" />
        
        <div className="relative w-24 h-24 bg-white/5 rounded-[2.5rem] border border-white/10 flex items-center justify-center shadow-2xl backdrop-blur-xl group-hover:scale-105 transition-transform duration-500">
          {isSearch 
            ? <Search className="w-10 h-10 text-blue-400 group-hover:text-blue-300 transition-colors" /> 
            : <PenLine className="w-10 h-10 text-emerald-400 group-hover:text-emerald-300 transition-colors" />
          }
        </div>
      </div>

      <h3 className="text-2xl font-black text-white mb-2 tracking-tight">
        {isSearch 
          ? (isUserSearch ? t('feed.no_user_found') : t('feed.no_results_found'))
          : t('feed.empty_feed_title')
        }
      </h3>
      
      <p className="text-slate-400 max-w-sm mt-3 leading-relaxed font-medium">
        {isSearch
          ? (isUserSearch 
              ? t('feed.no_user_found_subtitle', { query: searchQuery }) 
              : t('feed.no_results_found_subtitle', { query: searchQuery }))
          : t('feed.empty_feed_subtitle')
        }
      </p>
    </motion.div>
  )
}
