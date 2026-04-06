import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function PrivacyPolicyPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-[var(--color-base)] text-slate-300 font-sans p-6 md:p-12">
      <div className="max-w-3xl mx-auto bg-[var(--color-surface)] shadow-xl rounded-2xl border border-[var(--color-border-glow)] overflow-hidden">
        
        {/* Header */}
        <div className="border-b border-[var(--color-border-glow)] bg-[var(--color-surface-dark)] p-6 flex flex-col items-start gap-4">
          <button 
            onClick={() => navigate(-1)} 
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> {t('common.back')}
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{t('privacy.title')}</h1>
            <p className="text-sm text-slate-500 mt-1">{t('privacy.last_updated')}</p>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 md:p-10 space-y-8 text-[15px] leading-relaxed">
          
          <section>
            <h2 className="text-xl font-semibold text-white mb-3">{t('privacy.section1_title')}</h2>
            <p>
              {t('privacy.section1_content')}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">{t('privacy.section2_title')}</h2>
            <p>
              {t('privacy.section2_content')}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">{t('privacy.section3_title')}</h2>
            <p>
              {t('privacy.section3_content')}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">{t('privacy.section4_title')}</h2>
            <p>
              {t('privacy.section4_content')}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">{t('privacy.section5_title')}</h2>
            <p>
              {t('privacy.section5_content')}
            </p>
          </section>

        </div>

      </div>
    </div>
  )
}
