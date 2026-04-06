import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { 
  ChevronDown, 
  ChevronUp, 
  Clock, 
  TrendingUp, 
  Eye, 
  Calendar, 
  Heart,
  Filter,
  Smile,
  Meh,
  Frown,
  Activity
} from 'lucide-react'

interface FilterBarProps {
  sortBy: string
  dateRange: string
  sentiment: string
  onSortChange: (val: string) => void
  onDateChange: (val: string) => void
  onSentimentChange: (val: string) => void
  isUserSearch?: boolean
}

export default function FilterBar({
  sortBy,
  dateRange,
  sentiment,
  onSortChange,
  onDateChange,
  onSentimentChange,
  isUserSearch
}: FilterBarProps) {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(false)

  const sortOptions = isUserSearch 
    ? [
        { value: 'newest', label: t('feed.sort_newest'), icon: Clock },
        { value: 'nickname', label: 'A-Z', icon: Activity },
        { value: 'level', label: 'XP / Level', icon: TrendingUp },
      ]
    : [
        { value: 'newest', label: t('feed.sort_newest'), icon: Clock },
        { value: 'popular', label: t('feed.sort_popular'), icon: Heart },
        { value: 'views', label: t('feed.sort_views'), icon: Eye },
        { value: 'oldest', label: t('feed.sort_oldest'), icon: Clock },
      ]

  const dateOptions = [
    { value: 'all', label: t('feed.filter_date_all') },
    { value: 'today', label: t('feed.filter_date_today') },
    { value: 'this_week', label: t('feed.filter_date_week') },
    { value: 'this_month', label: t('feed.filter_date_month') },
  ]

  const sentimentOptions = [
    { value: 'all', label: t('feed.filter_sentiment_all'), icon: Activity },
    { value: 'positive', label: t('feed.filter_sentiment_positive'), icon: Smile, color: 'text-emerald-400' },
    { value: 'neutral', label: t('feed.filter_sentiment_neutral'), icon: Meh, color: 'text-slate-400' },
    { value: 'negative', label: t('feed.filter_sentiment_negative'), icon: Frown, color: 'text-rose-400' },
  ]

  return (
    <div className="w-full bg-[var(--color-surface-dark)]/40 border-b border-white/5 backdrop-blur-md">
      {/* Primary Sort Bar */}
      <div className="flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {sortOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onSortChange(opt.value)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 whitespace-nowrap
                ${sortBy === opt.value 
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.2)]' 
                  : 'text-slate-400 hover:bg-white/5 border border-transparent'
                }`}
            >
              <opt.icon size={14} />
              {opt.label}
            </button>
          ))}
        </div>

        {!isUserSearch && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all
              ${isExpanded ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' : 'text-slate-400 hover:text-white'}
            `}
          >
            <Filter size={14} />
            <span className="hidden sm:inline">{t('feed.advanced_filters')}</span>
            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        )}
      </div>

      {/* Expanded Filters */}
      {isExpanded && !isUserSearch && (
        <div className="px-6 py-6 grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-white/5 bg-white/[0.02] animate-in slide-in-from-top duration-300">
          {/* Date Selection */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-slate-300 text-xs font-black uppercase tracking-wider opacity-60">
              <Calendar size={14} />
              {t('feed.filter_date')}
            </div>
            <div className="flex flex-wrap gap-2">
              {dateOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => onDateChange(opt.value)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all
                    ${dateRange === opt.value
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-white/5 text-slate-400 border border-transparent hover:border-white/10'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sentiment Selection */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-slate-300 text-xs font-black uppercase tracking-wider opacity-60">
              <Smile size={14} />
              {t('feed.filter_sentiment')}
            </div>
            <div className="flex flex-wrap gap-2">
              {sentimentOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => onSentimentChange(opt.value)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all
                    ${sentiment === opt.value
                      ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                      : 'bg-white/5 text-slate-400 border border-transparent hover:border-white/10'
                    }`}
                >
                  <opt.icon size={14} className={opt.color} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
