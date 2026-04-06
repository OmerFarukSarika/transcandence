import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { api } from '../../lib/api'
import { useTranslation } from 'react-i18next'
import { UserCircle, Loader2 } from 'lucide-react'
import EmailVerificationStatus from './EmailVerificationStatus'
import type { AuthUser } from '../../types/user'

interface AccountSettingsProps {
  user: AuthUser | null;
  refreshUser: () => Promise<void>;
}

export default function AccountSettings({ user, refreshUser }: AccountSettingsProps) {
  const [username, setUsername] = useState(user?.username || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [country, setCountry] = useState(user?.country || '')
  const [websiteUrl, setWebsiteUrl] = useState(user?.website_url || '')
  const [birthDate, setBirthDate] = useState(user?.birth_date ? new Date(user.birth_date).toISOString().split('T')[0] : '')
  const [showBirthDate, setShowBirthDate] = useState(user?.show_birth_date || false)
  const [countriesList, setCountriesList] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const { t } = useTranslation()

  // Sayfa yüklendiğinde ülkeleri backend'den çek
  useEffect(() => {
    api.get<string[]>('/users/countries').then(res => {
      setCountriesList(res.data)
    }).catch(() => { })
  }, [])

  useEffect(() => {
    if (user) {
      setUsername(user.username || '')
      setBio(user.bio || '')
      setCountry(user.country || '')
      setWebsiteUrl(user.website_url || '')
      if (user.birth_date) {
        setBirthDate(new Date(user.birth_date).toISOString().split('T')[0])
      }
      if (user.show_birth_date !== undefined) {
        setShowBirthDate(user.show_birth_date)
      }
    }
  }, [user])

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!username.trim()) {
      toast.error(t('auth.username_required'))
      return;
    }
    setLoading(true)
    try {
      const payload: any = {}
      if (username !== user?.username) payload.username = username
      if (bio !== (user?.bio || '')) payload.bio = bio
      if (country !== (user?.country || '')) payload.country = country
      if (websiteUrl !== (user?.website_url || '')) payload.website_url = websiteUrl
      if (birthDate && birthDate !== (user?.birth_date ? new Date(user.birth_date).toISOString().split('T')[0] : '')) payload.birth_date = birthDate
      if (showBirthDate !== user?.show_birth_date) payload.show_birth_date = showBirthDate

      if (Object.keys(payload).length > 0) {
        await api.patch('/users/me/update', payload)
        await refreshUser()
        toast.success(t('settings.account_success'))
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('settings.account_error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[var(--color-surface-dark)]/80 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
      {/* Decorative Glow */}
      <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-purple-500/10 blur-[80px] pointer-events-none" />

      <div className="relative z-10 w-full">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-inner">
            <UserCircle size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t('settings.account_title')}</h2>
            <p className="text-sm font-medium text-slate-400">
              {t('settings.profile_desc')}
            </p>
          </div>
        </div>

        <form onSubmit={handleUpdateProfile} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-1.5 md:col-span-2">
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">{t('auth.username')}</label>
            <input
              type="text"
              required
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full rounded-2xl border border-white/5 bg-white/5 px-4 py-3.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500/50 focus:bg-white/10 focus:shadow-[0_0_20px_rgba(59,130,246,0.1)]"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">{t('auth.email')}</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="flex-1 rounded-2xl border border-white/5 bg-white/3 px-4 py-3.5 text-sm text-slate-500 cursor-not-allowed outline-none"
              />
              <EmailVerificationStatus user={user} />
            </div>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">{t('settings.bio_label')}</label>
            <textarea
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder={t('feed.post_placeholder')}
              className="w-full rounded-2xl border border-white/5 bg-white/5 px-4 py-3.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500/50 focus:bg-white/10 focus:shadow-[0_0_20px_rgba(59,130,246,0.1)] min-h-[120px] resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">{t('settings.website_label')}</label>
            <input
              type="url"
              value={websiteUrl}
              onChange={e => setWebsiteUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-2xl border border-white/5 bg-white/5 px-4 py-3.5 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500/50 focus:bg-white/10 focus:shadow-[0_0_20px_rgba(59,130,246,0.1)]"
            />
          </div>

          <div className="space-y-1.5 relative">
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">{t('auth.country')}</label>
            <select
              value={country}
              onChange={e => setCountry(e.target.value)}
              className="w-full rounded-2xl border border-white/5 bg-white/5 px-4 py-3.5 text-sm text-white outline-none transition-all focus:border-blue-500/50 focus:bg-white/10 appearance-none cursor-pointer"
            >
              <option value="">{t('settings.country_select')}</option>
              {countriesList.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider">{t('auth.birth_date')}</label>
            <input
              type="date"
              value={birthDate}
              onChange={e => setBirthDate(e.target.value)}
              className="w-full rounded-2xl border border-white/5 bg-white/5 px-4 py-3.5 text-sm text-white outline-none transition-all focus:border-blue-500/50 focus:bg-white/10 appearance-none"
            />
          </div>

          <div className="flex items-center space-x-3 pt-6">
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={showBirthDate}
                onChange={e => setShowBirthDate(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-white/10 peer-focus:outline-none ring-0 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-400 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 peer-checked:after:bg-white peer-checked:after:border-white transition-colors shadow-inner"></div>
              <span className="ml-3 text-sm font-bold text-slate-300 uppercase tracking-wider">{t('settings.show_birth_date')}</span>
            </label>
          </div>

          <div className="md:col-span-2 pt-6 border-t border-white/5">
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
