import { useTranslation } from 'react-i18next'
import FeedSearchBar from '../FeedSearchBar'

interface FeedHeaderProps {
  searchQuery: string
  searchCategory: 'posts' | 'users' | 'tags'
  onSearch: (val: string) => void
  onClear: () => void
  onCategoryChange: (cat: 'posts' | 'users' | 'tags') => void
  showFilters: boolean
  onToggleFilters: () => void
}

import { SlidersHorizontal } from 'lucide-react'

export default function FeedHeader({
  searchQuery,
  searchCategory,
  onSearch,
  onClear,
  onCategoryChange,
  showFilters,
  onToggleFilters
}: FeedHeaderProps) {
  const { t } = useTranslation()

  return (
    <div className="sticky top-0 z-30 backdrop-blur-xl border-b border-white/5 bg-[var(--color-base)]/80 block shadow-sm">
      <div className="px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-4">
        <h1 className="text-xl font-black text-white tracking-tight shrink-0 hidden sm:block">{t('common.feed')}</h1>

        <div className="flex items-center gap-2 flex-1 justify-end">
          <FeedSearchBar
            initialValue={searchQuery}
            onSearch={onSearch}
            onClear={onClear}
          />

          <button
            onClick={onToggleFilters}
            className={`p-2 rounded-full border transition-all duration-300 ${
              showFilters 
                ? 'bg-blue-500/20 border-blue-500/50 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)]'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
            }`}
            title={t('feed.advanced_filters')}
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </div>

      {searchQuery && (
        <div className="flex px-6 pb-4 gap-2 animate-in slide-in-from-top-2 fade-in duration-300">
          {[
            { id: 'posts', label: t('feed.post_label') },
            { id: 'users', label: t('feed.user_label') },
            { id: 'tags', label: t('feed.tag_label') }
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => onCategoryChange(cat.id as any)}
              className={`flex-1 rounded-2xl py-2 text-xs font-black uppercase tracking-widest transition-all border ${
                searchCategory === cat.id
                  ? 'border-blue-500/50 bg-blue-500/10 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)]'
                  : 'border-white/5 bg-white/5 text-slate-500 hover:text-slate-300 hover:bg-white/10'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
