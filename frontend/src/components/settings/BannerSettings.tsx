import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { api, getMediaUrl } from '../../lib/api'
import { useTranslation } from 'react-i18next'
import ImageCropper from './ImageCropper'
import { Image as ImageIcon, Trash2, Camera } from 'lucide-react'
import type { UserProfile } from '../../types/user'

interface BannerSettingsProps {
  user: UserProfile | null;
  refreshUser: () => Promise<void>;
}

export default function BannerSettings({ user, refreshUser }: BannerSettingsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imageToCrop, setImageToCrop] = useState<string | null>(null)
  const { t } = useTranslation()

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    // 🛡️ Client-side validation for file type and extension
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp']
    const fileExtension = file.name.toLowerCase().slice(((file.name.lastIndexOf(".") - 1) >>> 0) + 2)
    
    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(`.${fileExtension}`)) {
      toast.error(t('settings.invalid_file_type'))
      e.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      const img = new Image()
      img.onload = () => {
        setImageToCrop(dataUrl)
      }
      img.onerror = () => {
        toast.error(t('settings.invalid_file_type') || 'Bu dosya geçerli bir resim formatı değil veya bozuk!')
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)

    e.target.value = ''
  }

  const onCropComplete = async (croppedBlob: Blob) => {
    setImageToCrop(null)
    const formData = new FormData()
    formData.append('file', croppedBlob, 'banner.jpg')

    try {
      await api.post('/users/me/banner', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      await refreshUser()
      toast.success(t('settings.banner_success'))
    } catch (err) {
      toast.error(t('settings.banner_error'))
    }
  }

  async function handleDeleteBanner() {
    try {
      await api.delete('/users/me/banner')
      await refreshUser()
      toast.success(t('settings.banner_remove_success'))
    } catch (err) {
      toast.error(t('settings.banner_remove_error'))
    }
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[var(--color-surface-dark)]/80 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
      {/* Decorative Glow */}
      <div className="absolute -left-20 -bottom-20 h-40 w-40 rounded-full bg-blue-500/10 blur-[80px] pointer-events-none" />

      <div className="relative z-10 w-full">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-inner">
            <ImageIcon size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t('settings.banner_title')}</h2>
            <p className="text-sm font-medium text-slate-400">
              {t('settings.banner_desc')}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="relative w-full aspect-[3/1] rounded-2xl overflow-hidden border border-white/10 bg-[var(--color-base)]/50 group">
            <img
              src={getMediaUrl(user?.banner_url)}
              alt="Banner"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 duration-300">
               <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 transition-all hover:scale-110"
              >
                <Camera size={32} />
              </button>
            </div>
          </div>

          <div className="flex justify-center sm:justify-start gap-4">
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              ref={fileInputRef}
              onChange={handleBannerUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="group flex items-center gap-2 rounded-xl bg-blue-600/20 border border-blue-500/20 px-6 py-3 text-sm font-bold text-blue-400 transition-all hover:bg-blue-600/30 hover:border-blue-500/50"
            >
              <ImageIcon size={18} />
              {t('settings.upload_new')}
            </button>
            {user?.banner_url && !user.banner_url.includes('default_banner.png') && (
              <button
                type="button"
                onClick={handleDeleteBanner}
                className="group flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/20 px-6 py-3 text-sm font-bold text-red-400 transition-all hover:bg-red-500/20 hover:border-red-500/50"
              >
                <Trash2 size={18} />
                {t('settings.remove_banner')}
              </button>
            )}
          </div>
          <p className="text-xs font-medium text-slate-500">{t('settings.max_size_hint')}</p>
        </div>
      </div>

      {imageToCrop && (
        <ImageCropper
          image={imageToCrop}
          aspect={3 / 1}
          onCropComplete={onCropComplete}
          onCancel={() => setImageToCrop(null)}
        />
      )}
    </section>
  )
}
