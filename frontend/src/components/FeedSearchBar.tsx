import { useState, useEffect } from 'react'
import { Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface FeedSearchBarProps {
  initialValue: string
  onSearch: (value: string) => void
  onClear: () => void
}

export default function FeedSearchBar({ 
  initialValue, 
  onSearch, 
  onClear
}: FeedSearchBarProps) {
  const { t } = useTranslation()
  const [localValue, setLocalValue] = useState(initialValue)

  // Sync with initialValue if it changes externally (e.g. URL change)
  useEffect(() => {
    setLocalValue(initialValue)
  }, [initialValue])

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localValue !== initialValue) {
        onSearch(localValue)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [localValue, onSearch, initialValue])

  return (
    <div className="relative flex-1 max-w-md group">
      <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-100 group-focus-within:text-blue-500 transition-colors">
        <Search className="w-4 h-4" />
      </div>
      <input
        type="text"
        placeholder={t('common.search')}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        className="w-full bg-[var(--color-surface-dark)] border border-[var(--color-border-glow)] focus:border-blue-500 focus:bg-[var(--color-base)] focus:shadow-[0_0_15px_rgba(59,130,246,0.15)] rounded-full py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition-all"
      />
      {localValue && (
        <button
          onClick={() => {
            setLocalValue('')
            onClear()
          }}
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4 bg-slate-800 rounded-full p-0.5" />
        </button>
      )}
    </div>
  )
}
