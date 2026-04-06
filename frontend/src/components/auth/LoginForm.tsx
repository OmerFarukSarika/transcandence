import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import SocialLoginButtons from './SocialLoginButtons'

interface LoginFormProps {
  identifier: string
  setIdentifier: (val: string) => void
  password: string
  setPassword: (val: string) => void
  loading: boolean
  onSubmit: (e: React.FormEvent) => void
  registeredUsername?: string
}

export default function LoginForm({
  identifier,
  setIdentifier,
  password,
  setPassword,
  loading,
  onSubmit,
  registeredUsername
}: LoginFormProps) {
  const { t } = useTranslation()

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      {registeredUsername && (
        <div className="mb-8 animate-in zoom-in-95 duration-500 flex items-start gap-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 shadow-[0_0_30px_rgba(16,185,129,0.15)]">
          <div className="rounded-full bg-emerald-500/20 p-2">
            <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h3 className="font-bold text-emerald-400">{t('auth.login_success_title')}</h3>
            <p className="mt-1 text-sm text-emerald-200/80">
              {t('auth.login_success_subtitle', { name: registeredUsername })}
            </p>
          </div>
        </div>
      )}

      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight text-white">{t('common.login')}</h2>
        <p className="mt-2 text-sm text-slate-400">
          {t('auth.dont_have_account')}{' '}
          <Link to="/register" className="font-medium text-blue-400 transition-colors hover:text-blue-300">
            {t('common.register')}
          </Link>
        </p>
      </div>

      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-300" htmlFor="identifier">
            {t('auth.identifier_label')}
          </label>
          <input
            id="identifier"
            type="text"
            value={identifier}
            onChange={e => setIdentifier(e.target.value)}
            required
            placeholder="ornek: onurgokkaya"
            className="w-full rounded-xl border border-[var(--color-border-glow)] bg-[var(--color-surface)] px-4 py-3.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500 focus:bg-[var(--color-surface-hover)] focus:shadow-[0_0_15px_rgba(59,130,246,0.15)]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-300" htmlFor="password">
            {t('auth.password')}
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            placeholder="••••••••"
            className="w-full rounded-xl border border-[var(--color-border-glow)] bg-[var(--color-surface)] px-4 py-3.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500 focus:bg-[var(--color-surface-hover)] focus:shadow-[0_0_15px_rgba(59,130,246,0.15)]"
          />
        </div>

        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors">
            {t('auth.forgot_password_link')}
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="group relative w-full overflow-hidden rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all hover:bg-blue-500 hover:shadow-[0_0_25px_rgba(59,130,246,0.5)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="relative z-10">{loading ? t('common.loading') : t('common.login')}</span>
          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-1000 group-hover:translate-x-full group-hover:opacity-100" />
        </button>
      </form>

      <div className="my-8 flex items-center justify-center gap-4">
        <hr className="w-full border-[var(--color-border-glow)]" />
        <span className="text-xs font-medium text-slate-500 uppercase">{t('auth.or')}</span>
        <hr className="w-full border-[var(--color-border-glow)]" />
      </div>

      <SocialLoginButtons />
    </div>
  )
}
