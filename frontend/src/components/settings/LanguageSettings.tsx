import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '../common/LanguageSwitcher'
import { Globe } from 'lucide-react'

export default function LanguageSettings() {
  const { t } = useTranslation()

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[var(--color-surface-dark)]/80 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
      {/* Decorative Glow */}
      <div className="absolute -right-20 -bottom-20 h-40 w-40 rounded-full bg-emerald-500/10 blur-[80px] pointer-events-none" />

      <div className="relative z-10 w-full">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-inner">
              <Globe size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tight text-white">{t('settings.language_title', { defaultValue: 'Dil Seçeneği' })}</h2>
              <p className="text-sm font-medium text-slate-400">
                {t('settings.language_desc', { defaultValue: 'Uygulama dilini buradan değiştirebilirsiniz.' })}
              </p>
            </div>
          </div>
          <div className="w-full sm:w-auto bg-white/5 p-2 rounded-2xl border border-white/10">
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </section>
  )
}
