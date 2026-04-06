import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import LanguageSwitcher from '../common/LanguageSwitcher'

interface NicknameStepProps {
  nickname: string
  setNickname: (val: string) => void
  loading: boolean
  error: string
  onSubmit: (e: React.FormEvent) => void
}

export default function NicknameStep({
  nickname,
  setNickname,
  loading,
  error,
  onSubmit
}: NicknameStepProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-base)] p-4 text-white">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[var(--color-border-glow)] bg-[var(--color-surface-dark)] p-8 shadow-2xl backdrop-blur-md">

        {/* Glow Effects */}
        <div className="pointer-events-none absolute -left-20 -top-20 z-0 h-40 w-40 rounded-full bg-indigo-500/20 blur-[80px]" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 z-0 h-40 w-40 rounded-full bg-blue-500/20 blur-[80px]" />

        <div className="relative z-10">
          <div className="flex justify-between items-center mb-6">
            <button
              onClick={() => navigate('/login')}
              className="group flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white transition-colors"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-surface)] border border-[var(--color-border-glow)] group-hover:border-blue-500/50 transition-all">
                <ArrowLeft className="h-4 w-4" />
              </div>
              {t('common.back', { defaultValue: 'Geri' })}
            </button>
            <LanguageSwitcher />
          </div>

          <h2 className="mb-2 text-center text-3xl font-bold tracking-tight text-white drop-shadow-md">
            {t('auth.oauth_welcome_title', { defaultValue: 'Hoş Geldiniz!' })}
          </h2>
          <p className="mb-8 text-center text-sm font-light leading-relaxed text-slate-300">
            {t('auth.oauth_welcome_subtitle', { defaultValue: 'İlk girişinizde kendinize benzersiz bir kullanıcı adı belirlemeniz gerek.' })}
          </p>

          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-300">{t('auth.nickname')}</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-500">@</span>
                <input
                  type="text"
                  value={nickname}
                  onChange={e => setNickname(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  required
                  minLength={3}
                  maxLength={15}
                  placeholder="kullanici_adi"
                  className="w-full rounded-xl border border-[var(--color-border-glow)] bg-[var(--color-surface)] py-3.5 pl-10 pr-4 text-sm font-semibold text-white outline-none transition-all placeholder:font-normal placeholder:text-slate-600 focus:border-blue-500 focus:bg-[var(--color-surface-hover)] focus:shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                />
              </div>
              <p className="text-[11px] text-slate-500">{t('auth.nickname_hint', { defaultValue: 'Sadece küçük harf, rakam ve alt çizgi kullanabilirsiniz.' })}</p>
            </div>

            {error && (
              <div className="animate-in fade-in slide-in-from-top-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || nickname.length < 3}
              className="group relative w-full overflow-hidden rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all hover:bg-blue-500 hover:shadow-[0_0_25px_rgba(59,130,246,0.5)] disabled:cursor-not-allowed disabled:opacity-50 mt-4"
            >
              <span className="relative z-10">{loading ? t('common.loading') : t('common.save')}</span>
              <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-1000 group-hover:translate-x-full group-hover:opacity-100" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
