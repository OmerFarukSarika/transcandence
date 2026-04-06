import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { api, getMediaUrl } from '../../lib/api'
import { useTranslation } from 'react-i18next'
import ImageCropper from './ImageCropper'
import { Camera, Trash2, Image as ImageIcon } from 'lucide-react'
import type { AuthUser } from '../../types/user'

interface AvatarSettingsProps {
  user: AuthUser | null;
  refreshUser: () => Promise<void>;
}

export default function AvatarSettings({ user, refreshUser }: AvatarSettingsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imageToCrop, setImageToCrop] = useState<string | null>(null)
  const { t } = useTranslation()

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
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

    // İnputu temizle ki aynı dosyayı tekrar seçince tetiklensin
    e.target.value = ''
  }

  const onCropComplete = async (croppedBlob: Blob) => {
    setImageToCrop(null)
    const formData = new FormData()
    formData.append('file', croppedBlob, 'avatar.jpg')

    try {
      await api.post('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      await refreshUser()
      toast.success(t('settings.avatar_success'))
    } catch (err) {
      toast.error(t('settings.avatar_error'))
    }
  }

  async function handleDeleteAvatar() {
    try {
      await api.delete('/users/me/avatar')
      await refreshUser()
      toast.success(t('settings.avatar_remove_success'))
    } catch (err) {
      toast.error(t('settings.avatar_remove_error'))
    }
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[var(--color-surface-dark)]/80 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
      {/* Decorative Glow */}
      <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-indigo-500/10 blur-[80px] pointer-events-none" />

      <div className="relative z-10 w-full">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-inner">
            <Camera size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t('settings.avatar_title')}</h2>
            <p className="text-sm font-medium text-slate-400">
              {t('settings.avatar_desc')}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-8">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-tr from-blue-500 to-purple-500 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-500"></div>
            <img
              src={getMediaUrl(user?.avatar_url)}
              alt="Avatar"
              className="relative h-28 w-28 rounded-full border-2 border-white/10 object-cover bg-[var(--color-base)] shadow-2xl"
            />
          </div>

          <div className="flex flex-col items-center sm:items-start gap-4">
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              ref={fileInputRef}
              onChange={handleAvatarUpload}
            />
            <div className="flex flex-wrap justify-center sm:justify-start gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="group flex items-center gap-2 rounded-xl bg-indigo-600/20 border border-indigo-500/20 px-6 py-3 text-sm font-bold text-indigo-400 transition-all hover:bg-indigo-600/30 hover:border-indigo-500/50"
              >
                <ImageIcon size={18} />
                {t('settings.upload_new')}
              </button>
              {user?.avatar_url && !user.avatar_url.includes('default.png') && (
                <button
                  type="button"
                  onClick={handleDeleteAvatar}
                  className="group flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/20 px-6 py-3 text-sm font-bold text-red-400 transition-all hover:bg-red-500/20 hover:border-red-500/50"
                >
                  <Trash2 size={18} />
                  {t('settings.remove_avatar')}
                </button>
              )}
            </div>
            <p className="text-xs font-medium text-slate-500">{t('settings.max_size_hint')}</p>
          </div>
        </div>
      </div>

      {imageToCrop && (
        <ImageCropper
          image={imageToCrop}
          aspect={1}
          onCropComplete={onCropComplete}
          onCancel={() => setImageToCrop(null)}
        />
      )}
    </section>
  )
}
