import { useState } from 'react'
import toast from 'react-hot-toast'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { TriangleAlert, Trash2, Loader2, LogOut } from 'lucide-react'
import ConfirmModal from '../common/ConfirmModal'

export default function DangerZone() {
  const { logout } = useAuth()
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false)

  async function handleDeleteAccount() {
    setLoading(true)
    try {
      await api.delete('/users/me/delete')
      toast.success(t('settings.delete_account_success'))
      logout()
    } catch (err) {
      toast.error(t('settings.delete_account_error'))
      setLoading(false)
    }
    setIsConfirmModalOpen(false)
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border border-red-500/10 bg-red-500/5 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
      {/* Decorative Glow */}
      <div className="absolute -right-20 -bottom-20 h-40 w-40 rounded-full bg-red-500/10 blur-[80px] pointer-events-none" />

      <div className="relative z-10 w-full">
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 rounded-2xl bg-red-500/10 text-red-500 border border-red-500/20 shadow-inner">
            <TriangleAlert size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t('settings.danger_zone')}</h2>
            <p className="text-sm font-medium text-slate-400">
              {t('settings.danger_zone_desc', { defaultValue: 'Bu işlemler geri alınamaz, lütfen dikkatli olun.' })}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="p-6 rounded-2xl border border-red-500/10 bg-red-500/5 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">{t('settings.delete_account_title')}</h3>
              <p className="text-sm text-slate-400 max-w-md">
                {t('settings.delete_account_warning', { defaultValue: 'Hesabınızı sildiğinizde tüm verileriniz, paylaşımlarınız ve arkadaşlıklarınız kalıcı olarak kaldırılır.' })}
              </p>
            </div>
            <button
              onClick={() => setIsConfirmModalOpen(true)}
              className="group flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/30 px-6 py-3.5 text-sm font-black uppercase tracking-widest text-red-400 transition-all hover:bg-red-500/20 hover:border-red-500/50 active:scale-95 disabled:opacity-50"
            >
              <Trash2 size={18} />
              <span>{t('settings.delete_account_button')}</span>
            </button>
          </div>

          <div className="flex justify-center sm:justify-start">
            <button
              onClick={() => logout()}
              className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-white transition-colors"
            >
              <LogOut size={16} />
              {t('common.logout')}
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        title={t('settings.delete_account_title')}
        message={t('settings.delete_account_confirm')}
        confirmText={t('settings.delete_yes')}
        onConfirm={handleDeleteAccount}
        onCancel={() => setIsConfirmModalOpen(false)}
        variant="danger"
        isLoading={loading}
      />
    </section>
  )
}
