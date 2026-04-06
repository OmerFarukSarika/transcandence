import React from 'react'
import {
  ShieldAlert,
  ExternalLink
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useBanManager } from '../hooks/useBanManager'
import LanguageSwitcher from '../components/common/LanguageSwitcher'
import BanDetails from '../components/auth/BanDetails'
import AppealForm from '../components/auth/AppealForm'

const BannedPage: React.FC = () => {
  const { t } = useTranslation()
  const {
    nickname,
    reason,
    appealText,
    setAppealText,
    isSubmitting,
    isSuccess,
    hasToken,
    handleLogout,
    handleSubmitAppeal
  } = useBanManager()

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 flex flex-col items-center justify-center p-4 selection:bg-rose-500/30">
      {/* Background Decor */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -right-[10%] w-[40%] h-[40%] bg-rose-500/10 blur-[120px] rounded-full" />
        <div className="absolute -bottom-[10%] -left-[10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
      </div>

      <div className="fixed top-6 right-6 z-[100]">
        <LanguageSwitcher />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl relative z-10"
      >
        {/* Main Card */}
        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 sm:p-10 shadow-2xl shadow-black/50 overflow-hidden relative">

          {/* Header */}
          <div className="flex flex-col items-center text-center mb-8">
            <motion.div
              initial={{ rotate: -10, scale: 0.8 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="w-20 h-20 bg-rose-500/20 rounded-2xl flex items-center justify-center mb-6 border border-rose-500/30"
            >
              <ShieldAlert className="w-10 h-10 text-rose-500" />
            </motion.div>

            <h1 className="text-3xl font-bold text-white mb-2 leading-tight">
              {t('admin.banned_title', { defaultValue: 'Hesabınız Askıya Alındı' })}
            </h1>
            <p className="text-slate-400 text-lg">
              {t('admin.banned_subtitle', { defaultValue: 'Platform kurallarımızı ihlal ettiğiniz tespit edilmiştir.' })}
            </p>
          </div>

          {/* Ban Details Section */}
          <BanDetails nickname={nickname} reason={reason} />

          {/* Appeal Form Section */}
          <AppealForm
            appealText={appealText}
            setAppealText={setAppealText}
            isSubmitting={isSubmitting}
            isSuccess={isSuccess}
            hasToken={hasToken}
            onSubmit={handleSubmitAppeal}
            onLogout={handleLogout}
          />
        </div>

        {/* Footer Info */}
        <p className="text-center mt-8 text-slate-500 text-sm">
          {t('admin.banned_footer', { defaultValue: 'Platform kurallarımız için lütfen' })}
          <a href="/terms-of-service" className="text-blue-500 hover:underline mx-1 flex-inline items-center gap-1">
            {t('footer.tos')} <ExternalLink className="inline w-3 h-3" />
          </a>
          {t('admin.banned_footer_visit', { defaultValue: 'sayfasını ziyaret edin.' })}
        </p>
      </motion.div>
    </div>
  )
}

export default BannedPage
