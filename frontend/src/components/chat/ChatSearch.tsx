import { useState, useEffect } from 'react'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface ChatSearchProps {
  onSearch: (value: string) => void
  placeholder?: string
}

export default function ChatSearch({ onSearch, placeholder }: ChatSearchProps) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(value)
    }, 300)
    return () => clearTimeout(timer)
  }, [value, onSearch])

  return (
    <div className="p-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
        <input
          type="text"
          placeholder={placeholder || t('common.search')}
          value={value}
          onChange={e => setValue(e.target.value)}
          className="w-full bg-[var(--color-surface-dark)] border border-[var(--color-border-glow)] rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-blue-500/50 transition-all"
        />
      </div>
    </div>
  )
}
