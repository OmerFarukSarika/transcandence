import { useState } from 'react'
import toast from 'react-hot-toast'
import { api } from '../../lib/api'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { Smartphone, Loader2, ArrowRight, ShieldCheck } from 'lucide-react'

interface TwoFactorSetupProps {
  onSuccess: () => Promise<void>
  onCancel: () => void
}

export default function TwoFactorSetup({ onSuccess, onCancel }: TwoFactorSetupProps) {
  const { t } = useTranslation()
  const [qrCodeUrl, setQrCodeUrl] = useState('')
  const [twoFaCode, setTwoFaCode] = useState('')
  const [twoFaLoading, setTwoFaLoading] = useState(false)

  async function handleGenerate2FA() {
    try {
      const { data } = await api.get('/auth/2fa/generate')
      setQrCodeUrl(data.qrCodeDataUrl || data.qrCode)
    } catch (err) {
      toast.error(t('settings.two_fa_error'))
    }
  }

  async function handleTurnOn2FA(e: React.FormEvent) {
    if (e) e.preventDefault()
    setTwoFaLoading(true)
    try {
      await api.post('/auth/2fa/turn-on', { twoFactorAuthenticationCode: twoFaCode })
      await onSuccess()
      toast.success(t('settings.two_fa_success'))
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('settings.invalid_code_error'))
    } finally {
      setTwoFaLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="w-full"
    >
      {!qrCodeUrl ? (
        <div className="bg-white/5 rounded-3xl p-8 border border-white/5 text-center flex flex-col items-center">
          <div className="p-4 bg-indigo-500/10 rounded-2xl text-indigo-400 mb-6">
            <Smartphone size={40} />
          </div>
          <h3 className="text-xl font-bold text-white mb-2 ">{t('settings.two_fa_setup_start')}</h3>
          <p className="text-sm text-slate-400 leading-relaxed mb-8 max-w-sm">
            {t('settings.two_fa_instr', { defaultValue: 'Hesabınıza ekstra bir güvenlik katmanı eklemek için Google Authenticator gibi bir uygulama kullanın.' })}
          </p>
          <button
            onClick={handleGenerate2FA}
            className="group flex items-center gap-3 rounded-2xl bg-indigo-600 px-8 py-4 text-sm font-black uppercase tracking-widest text-white shadow-[0_0_30px_rgba(99,102,241,0.3)] transition-all hover:bg-indigo-500 hover:shadow-[0_0_40px_rgba(99,102,241,0.5)] active:scale-95"
          >
            <span>{t('settings.two_fa_setup_start')}</span>
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      ) : (
        <div className="space-y-8 bg-white/5 rounded-3xl p-6 sm:p-10 border border-indigo-500/20 shadow-inner overflow-hidden flex flex-col items-center w-full">
          <div className="relative shrink-0 group">
            <div className="absolute inset-0 bg-indigo-500/30 blur-3xl group-hover:bg-indigo-500/40 transition-all rounded-full" />
            <div className="relative p-6 bg-white rounded-[2.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.4)] transform transition-transform group-hover:scale-105">
              <img
                src={qrCodeUrl}
                alt="2FA QR Code"
                className="w-48 h-48 sm:w-64 sm:h-64 object-contain"
                onError={() => { toast.error('QR Kod yüklenemedi, lütfen tekrar deneyin.'); setQrCodeUrl(''); }}
              />
            </div>
          </div>

          <div className="w-full max-w-lg space-y-8">
            <div className="grid grid-cols-1 gap-4">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-400 text-sm font-black">1</div>
                <p className="text-sm font-bold text-slate-200 leading-relaxed">{t('settings.two_fa_step1')}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-400 text-sm font-black">2</div>
                <p className="text-sm font-bold text-slate-200 leading-relaxed">{t('settings.two_fa_step2')}</p>
              </div>
            </div>

            <form onSubmit={handleTurnOn2FA} className="space-y-4">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={twoFaCode}
                onChange={e => setTwoFaCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000 000"
                className="w-full rounded-2xl border border-white/10 bg-black/40 px-6 py-5 text-center text-3xl font-black tracking-[0.5em] text-white outline-none transition-all focus:border-indigo-500 focus:shadow-[0_0_30px_rgba(99,102,241,0.3)] placeholder:text-slate-800"
                required
              />
              <button
                type="submit"
                disabled={twoFaLoading || twoFaCode.length !== 6}
                className="w-full rounded-2xl bg-indigo-600 py-4 text-sm font-black uppercase tracking-widest text-white shadow-[0_0_30px_rgba(99,102,241,0.3)] transition-all hover:bg-indigo-500 disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {twoFaLoading ? <Loader2 className="animate-spin" size={24} /> : (
                  <>
                    <span>{t('settings.activate')}</span>
                    <ShieldCheck size={20} />
                  </>
                )}
              </button>
            </form>

            <div className="text-center">
              <button
                type="button"
                onClick={onCancel}
                className="text-xs font-bold text-slate-500 hover:text-slate-300 transition-colors uppercase tracking-[0.2em]"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}
