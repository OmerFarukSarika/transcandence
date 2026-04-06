import { motion, AnimatePresence } from 'framer-motion'
import { Clock, LogOut, Send, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface AppealFormProps {
  appealText: string
  setAppealText: (val: string) => void
  isSubmitting: boolean
  isSuccess: boolean
  hasToken: boolean
  onSubmit: (e: React.FormEvent) => void
  onLogout: () => void
}

export default function AppealForm({
  appealText,
  setAppealText,
  isSubmitting,
  isSuccess,
  hasToken,
  onSubmit,
  onLogout
}: AppealFormProps) {
  const { t } = useTranslation()

  return (
    <AnimatePresence mode="wait">
      {!isSuccess ? (
        <motion.div
          key="appeal-form"
          initial={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
        >
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-400 ml-1">
                {t('admin.appeals.form_label', { defaultValue: 'İtiraz Dilekçesi' })}
              </label>

              {!hasToken && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-4 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-200/80">
                    <p className="font-bold text-amber-400 mb-1">Oturum Bulunamadı</p>
                    İtiraz gönderebilmek için sisteme giriş yapmış olmanız gerekmektedir. Lütfen önce giriş yapın.
                  </div>
                </div>
              )}

              <textarea
                value={appealText}
                onChange={(e) => setAppealText(e.target.value)}
                placeholder={t('admin.appeals.placeholder', { defaultValue: 'Neden bir hata olduğunu düşünüyorsunuz? Lütfen detaylıca açıklayın...' })}
                disabled={isSubmitting}
                className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 min-h-[140px] transition-all"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                type="submit"
                disabled={isSubmitting || !appealText.trim()}
                className="flex-1 bg-white text-slate-950 font-bold py-4 px-6 rounded-2xl hover:bg-blue-400 hover:text-blue-950 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:grayscale group"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                    {t('admin.appeals.send_button', { defaultValue: 'İtirazı Gönder' })}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="px-6 py-4 rounded-2xl bg-slate-800 text-slate-400 font-semibold hover:bg-slate-700 hover:text-white transition-all flex items-center justify-center gap-2"
              >
                <LogOut className="w-5 h-5" />
                {t('common.logout')}
              </button>
            </div>
          </form>
        </motion.div>
      ) : (
        <motion.div
          key="success-message"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-6"
        >
          <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-blue-500/30">
            <Clock className="w-8 h-8 text-blue-400" />
          </div>
          <h3 className="text-xl font-bold text-white mb-3">İtirazınız İletildi</h3>
          <p className="text-slate-400 mb-8 leading-relaxed">
            İtiraz dilekçeniz başarıyla yöneticilerimize ulaştırıldı. Ortalama 24-48 saat içerisinde hesabınızın durumuna karar verilecektir.
          </p>
          <button
            onClick={onLogout}
            className="w-full bg-slate-800 text-white font-bold py-4 px-6 rounded-2xl hover:bg-slate-700 transition-all flex items-center justify-center gap-2"
          >
            <LogOut className="w-5 h-5" />
            Şimdilik Çıkış Yap
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
