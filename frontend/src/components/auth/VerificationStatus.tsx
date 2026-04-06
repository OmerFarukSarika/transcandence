import { motion } from 'framer-motion'
import { CheckCircle, XCircle, Loader2, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

interface VerificationStatusProps {
  status: 'loading' | 'success' | 'error'
  message: string
}

export default function VerificationStatus({ status, message }: VerificationStatusProps) {
  const navigate = useNavigate()
  const { t } = useTranslation()

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative z-10 w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-border-glow)] rounded-3xl p-8 shadow-2xl backdrop-blur-xl text-center"
    >
      <div className="flex justify-center mb-6">
        {status === 'loading' && (
          <div className="p-4 bg-blue-500/10 rounded-2xl">
            <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
          </div>
        )}
        {status === 'success' && (
          <div className="p-4 bg-emerald-500/10 rounded-2xl">
            <CheckCircle className="w-12 h-12 text-emerald-500" />
          </div>
        )}
        {status === 'error' && (
          <div className="p-4 bg-red-500/10 rounded-2xl">
            <XCircle className="w-12 h-12 text-red-500" />
          </div>
        )}
      </div>

      <h1 className="text-2xl font-bold text-white mb-2">
        {status === 'loading' && t('auth.verify_email_loading', { defaultValue: 'Doğrulanıyor...' })}
        {status === 'success' && t('auth.verify_email_success_title', { defaultValue: 'Tebrikler!' })}
        {status === 'error' && t('auth.verify_email_error_title', { defaultValue: 'Hata oluştu' })}
      </h1>

      <p className="text-slate-400 mb-8">
        {message || t('auth.verify_email_subtitle', { defaultValue: 'Lütfen bekleyiniz...' })}
      </p>

      {status !== 'loading' && (
        <button
          onClick={() => navigate('/settings')}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold py-4 rounded-2xl hover:opacity-90 transition-all active:scale-95 shadow-lg shadow-blue-500/20"
        >
          {t('auth.verify_email_button', { defaultValue: 'Ayarlara Git' })}
          <ArrowRight className="w-5 h-5" />
        </button>
      )}
    </motion.div>
  )
}
