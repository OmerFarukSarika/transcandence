import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Mail, ArrowLeft, Send } from 'lucide-react'
import { motion } from 'framer-motion'
import LanguageSwitcher from '../common/LanguageSwitcher'

interface ForgotPasswordFormProps {
  email: string
  setEmail: (val: string) => void
  loading: boolean
  submitted: boolean
  onSubmit: (e: React.FormEvent) => void
}

export default function ForgotPasswordForm({
  email,
  setEmail,
  loading,
  submitted,
  onSubmit
}: ForgotPasswordFormProps) {
  const { t } = useTranslation()

  return (
    <div className="relative z-10">
      <header className="flex justify-between items-center mb-8">
        <Link to="/login" className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-all text-slate-400 hover:text-white border border-white/5">
          <ArrowLeft size={20} />
        </Link>
        <LanguageSwitcher />
      </header>

      <div className="text-center mb-10">
        <div className="w-20 h-20 bg-blue-500/10 rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-blue-400 border border-blue-500/20 shadow-[0_0_30px_rgba(59,130,246,0.15)]">
          <Mail size={40} />
        </div>
        <h2 className="text-3xl font-black tracking-tight mb-3">{t('auth.forgot_password_title')}</h2>
        <p className="text-slate-400 text-sm font-medium leading-relaxed px-4">
          {t('auth.forgot_password_subtitle')}
        </p>
      </div>

      {!submitted ? (
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">
              {t('auth.email')}
            </label>
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors">
                <Mail size={18} />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="example@mail.com"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold text-white outline-none transition-all focus:border-blue-500/50 focus:bg-white/10 placeholder:font-normal placeholder:text-slate-600 shadow-inner"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group relative w-full overflow-hidden rounded-2xl bg-blue-600 px-6 py-4 text-sm font-black uppercase tracking-widest text-white shadow-[0_0_30px_rgba(59,130,246,0.3)] transition-all hover:bg-blue-500 hover:shadow-[0_0_40px_rgba(59,130,246,0.5)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center justify-center gap-2">
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <>
                  <span>{t('auth.send_reset_link')}</span>
                  <Send size={16} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </>
              )}
            </div>
            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-1000 group-hover:translate-x-full group-hover:opacity-100" />
          </button>
        </form>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-emerald-500/10 border border-emerald-500/20 rounded-3xl p-8 text-center"
        >
          <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-400">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-black text-emerald-400 mb-2">{t('common.success_message')}</h3>
          <p className="text-slate-400 font-medium text-sm">
            {t('auth.reset_link_sent')}
          </p>
          <Link
            to="/login"
            className="mt-8 inline-block text-blue-400 font-black uppercase tracking-widest text-xs hover:text-blue-300 transition-colors"
          >
            {t('common.back')}
          </Link>
        </motion.div>
      )}

      <div className="mt-12 text-center">
        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">
          {t('auth.have_account')}{' '}
          <Link to="/login" className="text-blue-400 hover:text-blue-300 ml-1 transition-colors">
            {t('common.login')}
          </Link>
        </p>
      </div>
    </div>
  )
}
