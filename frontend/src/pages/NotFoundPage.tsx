import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { Home, Compass } from 'lucide-react'

export default function NotFoundPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-[var(--color-base)] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 text-center max-w-lg"
      >


        <motion.h2
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-2xl font-bold text-white mb-4"
        >
          {t('common.not_found_42')}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-slate-400 mb-10 leading-relaxed"
        >
          {t('common.error_details', { defaultValue: 'Görünüşe göre rotanı kaybettin. Endişelenme, ana sayfaya dönüp her şeye yeniden başlayabilirsin.' })}
        </motion.p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => navigate('/')}
            className="flex items-center justify-center gap-2 px-8 py-4 bg-white text-black font-bold rounded-2xl hover:bg-slate-200 transition-all shadow-[0_0_30px_rgba(255,255,255,0.1)] active:scale-95"
          >
            <Home className="w-5 h-5" />
            {t('common.back_home', { defaultValue: 'Ana Sayfaya Dön' })}
          </button>

          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 px-8 py-4 bg-[var(--color-surface)] text-white border border-[var(--color-border-glow)] font-bold rounded-2xl hover:bg-[var(--color-surface-hover)] transition-all active:scale-95"
          >
            <Compass className="w-5 h-5 text-blue-400" />
            {t('common.back')}
          </button>
        </div>
      </motion.div>

      {/* Decorative Matrix-like digits (Optional Easter Egg) */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] font-mono text-[10px] overflow-hidden select-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} className="flex justify-around mb-2">
            {Array.from({ length: 15 }).map((_, j) => (
              <span key={j}>42</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
