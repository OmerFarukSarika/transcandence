import { useState } from 'react'
import toast from 'react-hot-toast'
import { api } from '../../lib/api'
import { useTranslation } from 'react-i18next'
import { KeyRound, ShieldAlert, Loader2 } from 'lucide-react'
import type { AuthUser } from '../../types/user'

interface PasswordSettingsProps {
  user: AuthUser | null;
  refreshUser: () => Promise<void>;
}

export default function PasswordSettings({ user, refreshUser }: PasswordSettingsProps) {
  const [password, setPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { t } = useTranslation()

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault()

    if (!password) {
      toast.error(t('settings.new_password_hint'))
      return
    }

    if (user?.hasPassword && !currentPassword) {
      toast.error(t('settings.current_password_hint'))
      return
    }

    // Classic Password Policy Check
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>_]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasUppercase = /[A-Z]/.test(password);
    const hasMinLength = password.length >= 8;

    if (!hasMinLength || !hasNumber || !hasSpecial || !hasLowercase || !hasUppercase) {
      toast.error(t('auth.password_invalid_policy', { defaultValue: 'Yeni şifreniz en az 8 karakter olmalı; büyük harf, küçük harf, rakam ve özel karakter içermelidir.' }));
      return
    }

    setLoading(true)
    try {
      await api.patch('/users/me/password', {
        currentPassword,
        newPassword: password
      })
      await refreshUser()
      toast.success(t('settings.password_success', { defaultValue: 'Şifreniz başarıyla güncellendi.' }))
      setPassword('')
      setCurrentPassword('')
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('settings.account_error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[var(--color-surface-dark)]/80 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
      {/* Decorative Glow */}
      <div className="absolute -left-20 -top-20 h-40 w-40 rounded-full bg-blue-500/10 blur-[80px] pointer-events-none" />

      <div className="relative z-10 w-full">
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-inner">
            <KeyRound size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t('settings.password_title', { defaultValue: 'Şifre İşlemleri' })}</h2>
            <p className="text-sm font-medium text-slate-400">
              {t('settings.password_desc', { defaultValue: 'Hesap güvenliğiniz için şifrenizi düzenli olarak güncelleyin.' })}
            </p>
          </div>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-5">
          {user?.hasPassword ? (
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">{t('settings.current_password_label')}</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder={t('settings.current_password_hint')}
                className="w-full rounded-2xl border border-white/5 bg-white/5 px-4 py-3.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500/50 focus:bg-white/10 focus:shadow-[0_0_20px_rgba(59,130,246,0.1)]"
              />
            </div>
          ) : (
            <div className="mb-4 p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex gap-3">
              <ShieldAlert className="text-blue-400 shrink-0" size={20} />
              <p className="text-xs text-blue-400 font-bold leading-relaxed">
                {t('settings.oauth_password_info', { provider: user?.provider === 'google' ? 'Google' : 'Intra 42' })}
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">
              {user?.hasPassword ? t('settings.new_password_label') : t('settings.set_new_password')}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={t('settings.new_password_hint')}
              className="w-full rounded-2xl border border-white/5 bg-white/5 px-4 py-3.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500/50 focus:bg-white/10 focus:shadow-[0_0_20px_rgba(59,130,246,0.1)]"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="group flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3.5 text-sm font-black uppercase tracking-widest text-white shadow-[0_0_30px_rgba(59,130,246,0.3)] transition-all hover:bg-blue-500 hover:shadow-[0_0_40px_rgba(59,130,246,0.5)] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? t('common.loading') : t('common.save')}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
