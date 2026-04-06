import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { api } from '../../lib/api'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, ShieldCheck, Check, X } from 'lucide-react'
import TwoFactorSetup from '../auth/TwoFactorSetup'
import type { UserProfile } from '../../types/user'

interface SecuritySettingsProps {
  user: UserProfile | null;
  refreshUser: () => Promise<void>;
}

export default function SecuritySettings({ user, refreshUser }: SecuritySettingsProps) {
  const [is2FaEnabled, setIs2FaEnabled] = useState(user?.is_two_fa_enabled || false)
  const [showSetup, setShowSetup] = useState(false)
  const { t } = useTranslation()

  useEffect(() => {
    if (user) {
      setIs2FaEnabled(user.is_two_fa_enabled)
    }
  }, [user])

  async function handleTurnOff2FA() {
    if (!confirm(t('settings.two_fa_disable_confirm', { defaultValue: '2FA\'yı kapatmak istediğinize emin misiniz? Hesabınız daha az güvende olacaktır.' }))) return

    try {
      await api.post('/auth/2fa/turn-off')
      await refreshUser()
      setIs2FaEnabled(false)
      toast.success(t('settings.two_fa_success'))
    } catch (err) {
      toast.error(t('settings.two_fa_error'))
    }
  }

  const handleSetupSuccess = async () => {
    await refreshUser()
    setIs2FaEnabled(true)
    setShowSetup(false)
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[var(--color-surface-dark)]/80 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
      {/* Decorative Glow */}
      <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-emerald-500/10 blur-[80px] pointer-events-none" />

      <div className="relative z-10 w-full">
        <div className="flex items-center gap-4 mb-6">
          <div className={`p-3 rounded-2xl ${is2FaEnabled ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'} border shadow-inner`}>
            {is2FaEnabled ? <ShieldCheck size={28} /> : <Shield size={28} />}
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t('settings.two_fa_status')}</h2>
            <p className="text-sm font-medium text-slate-400">
              {t('settings.two_fa_desc')}
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {is2FaEnabled ? (
            <motion.div
              key="active"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col sm:flex-row items-center justify-between gap-6 p-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 shadow-[inset_0_0_20px_rgba(16,185,129,0.05)]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                  <Check size={24} strokeWidth={3} />
                </div>
                <div>
                  <p className="text-lg font-bold text-white">{t('settings.two_fa_active')}</p>
                  <p className="text-sm font-medium text-emerald-400/70">{t('settings.two_fa_safe')}</p>
                </div>
              </div>
              <button
                onClick={handleTurnOff2FA}
                type="button"
                className="group flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-6 py-3 text-sm font-bold text-red-400 transition-all hover:bg-red-500/20 hover:border-red-500/50"
              >
                <X size={18} className="group-hover:rotate-90 transition-transform" />
                {t('settings.two_fa_disable')}
              </button>
            </motion.div>
          ) : showSetup ? (
            <TwoFactorSetup
              key="setup-form"
              onSuccess={handleSetupSuccess}
              onCancel={() => setShowSetup(false)}
            />
          ) : (
            <motion.div
              key="inactive"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              className="bg-white/5 rounded-2xl p-8 border border-white/5 flex justify-center"
            >
              <button
                onClick={() => setShowSetup(true)}
                type="button"
                className="group flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-black uppercase tracking-widest text-white shadow-[0_0_30px_rgba(99,102,241,0.3)] transition-all hover:bg-indigo-500 hover:shadow-[0_0_40px_rgba(99,102,241,0.5)] active:scale-95 "
              >
                <span>{t('settings.two_fa_setup_start')}</span>
                <ShieldCheck size={20} className="group-hover:scale-110 transition-transform" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
