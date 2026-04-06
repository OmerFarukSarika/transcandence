import { useState } from 'react'
import toast from 'react-hot-toast'
import { requestVerificationEmail } from '../../lib/api'
import { useTranslation } from 'react-i18next'
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import type { AuthUser } from '../../types/user'

interface EmailVerificationStatusProps {
  user: AuthUser | null;
}

export default function EmailVerificationStatus({ user }: EmailVerificationStatusProps) {
  const [loading, setLoading] = useState(false)
  const { t } = useTranslation()

  async function handleRequestVerification() {
    if (!user?.email) return
    setLoading(true)
    try {
      await requestVerificationEmail(user.email)
      toast.success(t('auth.request_verification_success', { defaultValue: 'Doğrulama e-postası gönderildi! Lütfen gelen kutunuzu kontrol edin.' }))
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('settings.account_error'))
    } finally {
      setLoading(false)
    }
  }

  if (user?.is_email_verified) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm font-medium">
        <CheckCircle className="w-4 h-4" />
        {t('auth.email_verified', { defaultValue: 'Doğrulandı' })}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={handleRequestVerification}
      disabled={loading}
      className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 text-sm font-medium hover:bg-amber-500/20 transition-all disabled:opacity-50"
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertCircle className="w-4 h-4" />}
      {t('auth.verify_now', { defaultValue: 'Şimdi Doğrula' })}
    </button>
  )
}
