import { useTranslation } from 'react-i18next'

export default function LanguageSwitcher() {
  const { i18n } = useTranslation()

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng)
  }

  const languages = [
    { code: 'tr', label: 'TR' },
    { code: 'en', label: 'EN' },
    { code: 'fr', label: 'FR' },
    { code: 'es', label: 'ES' }
  ]

  return (
    <div className="relative group">
      <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-slate-800/50 border border-slate-700 hover:border-blue-500/50 transition-all cursor-pointer">

        <select
          value={i18n.language.split('-')[0]}
          onChange={(e) => changeLanguage(e.target.value)}
          className="appearance-none bg-transparent text-xs font-bold text-slate-300 focus:outline-none cursor-pointer pr-1"
        >
          {languages.map((lng) => (
            <option key={lng.code} value={lng.code} className="bg-slate-900 text-slate-200">
              {lng.label}
            </option>
          ))}
        </select>

      </div>
    </div>
  )
}
