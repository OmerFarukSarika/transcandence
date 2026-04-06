import { Link } from 'react-router-dom'
import { useTranslation, Trans } from 'react-i18next'

interface RegisterFormProps {
  formData: any
  updateField: (field: string, value: string) => void
  countriesList: string[]
  loading: boolean
  nicknameStatus: 'idle' | 'checking' | 'available' | 'taken'
  emailStatus: 'idle' | 'checking' | 'available' | 'taken'
  checkNickname: (val: string) => void
  checkEmail: (val: string) => void
  onSubmit: (e: React.FormEvent) => void
}

export default function RegisterForm({
  formData,
  updateField,
  countriesList,
  loading,
  nicknameStatus,
  emailStatus,
  checkNickname,
  checkEmail,
  onSubmit
}: RegisterFormProps) {
  const { t } = useTranslation()

  const statusBadge = (status: typeof nicknameStatus) => {
    if (status === 'checking') return <span className="text-xs text-slate-400">Kontrol ediliyor...</span>
    if (status === 'available') return <span className="text-xs text-emerald-400">✓ Müsait</span>
    if (status === 'taken') return <span className="text-xs text-rose-400">✗ Kullanımda</span>
    return null
  }

  const inputClass = (status?: typeof nicknameStatus) =>
    `w-full rounded-xl border px-4 py-3.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:bg-[var(--color-surface-hover)] ${status === 'taken' ? 'border-rose-500 flex-1 bg-rose-500/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.15)]' :
      status === 'available' ? 'border-emerald-500 flex-1 bg-[var(--color-surface)] focus:shadow-[0_0_15px_rgba(16,185,129,0.15)]' :
        'border-[var(--color-border-glow)] flex-1 bg-[var(--color-surface)] focus:border-blue-500 focus:shadow-[0_0_15px_rgba(59,130,246,0.15)]'
    }`

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight text-white">{t('auth.create_account')}</h2>
        <p className="mt-2 text-sm text-slate-400">
          {t('auth.have_account')}{' '}
          <Link to="/login" className="font-medium text-blue-400 transition-colors hover:text-blue-300">
            {t('common.login')}
          </Link>
        </p>
      </div>

      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-300" htmlFor="username">{t('auth.username')}</label>
          </div>
          <input
            id="username"
            type="text"
            value={formData.username}
            onChange={e => updateField('username', e.target.value)}
            required
            minLength={2}
            maxLength={30}
            placeholder="Örn: Onur Gökkaya"
            className={inputClass()}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-300" htmlFor="nickname">{t('auth.nickname')}</label>
            {statusBadge(nicknameStatus)}
          </div>
          <input
            id="nickname"
            type="text"
            value={formData.nickname}
            onChange={e => { updateField('nickname', e.target.value); void checkNickname(e.target.value) }}
            required
            minLength={3}
            maxLength={15}
            placeholder="Örn: onurg"
            className={inputClass(nicknameStatus)}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-300" htmlFor="email">{t('auth.email')}</label>
            {statusBadge(emailStatus)}
          </div>
          <input
            id="email"
            type="email"
            value={formData.email}
            onChange={e => { updateField('email', e.target.value); void checkEmail(e.target.value) }}
            required
            placeholder="ornek@mail.com"
            className={inputClass(emailStatus)}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 space-y-1.5">
            <label className="block text-sm font-medium text-slate-300" htmlFor="birthDate">{t('auth.birth_date')}</label>
            <input
              id="birthDate"
              type="date"
              value={formData.birthDate}
              onChange={e => updateField('birthDate', e.target.value)}
              required
              className={inputClass()}
            />
          </div>
          <div className="flex-1 space-y-1.5">
            <label className="block text-sm font-medium text-slate-300" htmlFor="country">{t('auth.country')}</label>
            <select
              id="country"
              value={formData.country}
              onChange={e => updateField('country', e.target.value)}
              className={inputClass()}
            >
              <option value="" disabled>{t('common.search')}</option>
              {countriesList.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-300" htmlFor="password">{t('auth.password')}</label>
          <input
            id="password"
            type="password"
            value={formData.password}
            onChange={e => updateField('password', e.target.value)}
            required
            minLength={8}
            placeholder="Min. 8 karakter"
            className={inputClass()}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-300" htmlFor="confirmPassword">{t('auth.confirm_password')}</label>
            {formData.confirmPassword && (
              formData.password === formData.confirmPassword
                ? <span className="text-xs text-emerald-400">✓</span>
                : <span className="text-xs text-rose-400">✗</span>
            )}
          </div>
          <input
            id="confirmPassword"
            type="password"
            value={formData.confirmPassword}
            onChange={e => updateField('confirmPassword', e.target.value)}
            required
            minLength={8}
            placeholder={t('auth.confirm_password')}
            className={inputClass(formData.confirmPassword && formData.password !== formData.confirmPassword ? 'taken' : 'idle')}
          />
        </div>

        <p className="text-xs text-slate-400 mt-2 mb-4 leading-relaxed text-center sm:text-left">
          <Trans
            i18nKey="auth.register_consent"
            components={{
            tos: <Link key="tos-link" to="/terms-of-service" className="text-blue-400 hover:underline" />,
            pp: <Link key="pp-link" to="/privacy-policy" className="text-blue-400 hover:underline" />
  }}
/>
        </p>

        <button
          type="submit"
          disabled={loading || nicknameStatus === 'taken' || emailStatus === 'taken'}
          className="group relative w-full overflow-hidden rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all hover:bg-blue-500 hover:shadow-[0_0_25px_rgba(59,130,246,0.5)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="relative z-10">{loading ? t('common.loading') : t('auth.create_account')}</span>
          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-1000 group-hover:translate-x-full group-hover:opacity-100" />
        </button>
      </form>
    </div>
  )
}
