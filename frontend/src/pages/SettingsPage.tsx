import { useAuth } from '../context/AuthContext'
import SidebarLayout from '../components/common/SidebarLayout'
import AvatarSettings from '../components/settings/AvatarSettings'
import BannerSettings from '../components/settings/BannerSettings'
import AccountSettings from '../components/settings/AccountSettings'
import SecuritySettings from '../components/settings/SecuritySettings'
import PasswordSettings from '../components/settings/PasswordSettings'
import LanguageSettings from '../components/settings/LanguageSettings'
import ApiKeySettings from '../components/settings/ApiKeySettings'
import DangerZone from '../components/settings/DangerZone'
import { useTranslation } from 'react-i18next'
import type { UserProfile } from '../types/user'

export default function SettingsPage() {
  const { user, refreshUser } = useAuth()
  const { t } = useTranslation()

  // user object from AuthContext can be treated as UserProfile in settings
  const profile = user as UserProfile | null

  return (
    <SidebarLayout>
      <div className="px-4 py-8 sm:py-12 relative min-h-screen">
        {/* Page Header */}
        <div className="max-w-4xl mx-auto mb-10">
          <h1 className="text-4xl font-black text-white tracking-tight mb-2">
            {t('common.settings')}
          </h1>
          <p className="text-slate-400 font-medium">
            {t('settings.subtitle')}
          </p>
        </div>

        <div className="space-y-8 relative z-10 w-full max-w-4xl mx-auto pb-20">
          {/* Avatar & Banner Section */}
          <div className="grid grid-cols-1 gap-8">
            <AvatarSettings user={profile} refreshUser={refreshUser} />
            <BannerSettings user={profile} refreshUser={refreshUser} />
          </div>

          {/* Account Details Section */}
          <AccountSettings user={profile} refreshUser={refreshUser} />

          {/* Language Section */}
          <LanguageSettings />

          {/* API Key Section */}
          <ApiKeySettings />

          {/* Security & Password Section */}
          <div className="grid grid-cols-1 gap-8">
            <PasswordSettings user={profile} refreshUser={refreshUser} />
            <SecuritySettings user={profile} refreshUser={refreshUser} />
          </div>

          {/* Danger Zone Section */}
          <DangerZone />
        </div>
      </div>
    </SidebarLayout>
  )
}
