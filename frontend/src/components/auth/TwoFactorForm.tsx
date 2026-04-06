import { useTranslation } from 'react-i18next'

interface TwoFactorFormProps {
  twoFaUsername: string
  twoFaCode: string
  setTwoFaCode: (val: string) => void
  twoFaLoading: boolean
  onSubmit: (e: React.FormEvent) => void
  onBack: () => void
}

export default function TwoFactorForm({
  twoFaUsername,
  twoFaCode,
  setTwoFaCode,
  twoFaLoading,
  onSubmit,
  onBack
}: TwoFactorFormProps) {
  const { t } = useTranslation()

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight text-white">{t('auth.two_fa_title')}</h2>
        <p className="mt-2 text-sm text-slate-400">
          {t('auth.two_fa_subtitle', { name: twoFaUsername })}
        </p>
      </div>

      <form className="space-y-6" onSubmit={onSubmit}>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-300" htmlFor="twoFaCode">
            {t('auth.two_fa_code_label')}
          </label>
          <input
            id="twoFaCode"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={twoFaCode}
            onChange={e => setTwoFaCode(e.target.value.replace(/\D/g, ''))}
            required
            placeholder="000000"
            className="w-full rounded-xl border border-[var(--color-border-glow)] bg-[var(--color-surface)] px-4 py-5 text-center text-3xl font-mono tracking-[0.6em] text-white outline-none transition-all placeholder:text-slate-600 focus:border-indigo-500 focus:bg-[var(--color-surface-hover)] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
          />
        </div>

        <button
          type="submit"
          disabled={twoFaLoading || twoFaCode.length !== 6}
          className="w-full rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(99,92,241,0.3)] transition-all hover:bg-indigo-500 hover:shadow-[0_0_25px_rgba(99,102,241,0.5)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {twoFaLoading ? t('common.loading') : t('auth.verify_and_login')}
        </button>

        <button
          type="button"
          onClick={onBack}
          className="w-full rounded-xl border border-[var(--color-border-glow)] bg-transparent py-3.5 text-sm font-medium text-slate-400 transition-all hover:bg-[var(--color-surface)] hover:text-white"
        >
          ← {t('common.back')}
        </button>
      </form>
    </div>
  )
}
