import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import SidebarLayout from '../common/SidebarLayout'

export default function ProfileSuspended() {
  const navigate = useNavigate()
  const { t } = useTranslation()

  return (
    <SidebarLayout>
      <div className="flex flex-col min-h-[60vh] items-center justify-center text-center px-4">
        <div className="w-20 h-20 bg-rose-500/10 rounded-full flex items-center justify-center mb-6 border border-rose-500/20">
          <X size={40} className="text-rose-500" />
        </div>
        <h2 className="text-2xl font-black text-white mb-2">{t('profile.user_banned_title')}</h2>
        <p className="text-slate-400 max-w-md leading-relaxed">
          {t('profile.user_banned_subtitle')}
        </p>
        <button
          onClick={() => navigate('/')}
          className="mt-8 px-6 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold text-white transition-all border border-white/10"
        >
          {t('common.back')}
        </button>
      </div>
    </SidebarLayout>
  )
}
