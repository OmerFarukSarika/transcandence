import { useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import Cropper from 'react-easy-crop'
import getCroppedImg from '../../utils/cropImage'
import { useTranslation } from 'react-i18next'
import { X, Check, Minus, Plus } from 'lucide-react'

interface ImageCropperProps {
  image: string
  aspect: number
  onCropComplete: (croppedBlob: Blob) => void
  onCancel: () => void
}

export default function ImageCropper({ image, aspect, onCropComplete, onCancel }: ImageCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null)
  const { t } = useTranslation()

  const onCropChange = (crop: { x: number; y: number }) => {
    setCrop(crop)
  }

  const onZoomChange = (zoom: number) => {
    setZoom(zoom)
  }

  const onCropCompleteInternal = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels)
  }, [])

  const handleSave = async () => {
    try {
      const croppedBlob = await getCroppedImg(image, croppedAreaPixels)
      if (croppedBlob) {
        onCropComplete(croppedBlob)
      }
    } catch (e) {
      console.error(e)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300 font-sans">
      <div className="bg-[var(--color-surface-dark)] border border-[var(--color-border-glow)] w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--color-border-glow)] flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">{t('settings.crop_title', { defaultValue: 'Resmi Kırp' })}</h3>
          <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Cropper Area */}
        <div className="relative flex-1 bg-slate-900 min-h-[300px] sm:min-h-[400px]">
          <Cropper
            image={image}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={onCropChange}
            onCropComplete={onCropCompleteInternal}
            onZoomChange={onZoomChange}
            classes={{
              containerClassName: "bg-slate-900",
              mediaClassName: "max-w-none",
            }}
          />
        </div>

        {/* Controls */}
        <div className="px-6 py-4 bg-[var(--color-base)] space-y-4">
          <div className="flex items-center gap-4">
            <Minus className="w-4 h-4 text-slate-500" />
            <input
              type="range"
              value={zoom}
              min={1}
              max={3}
              step={0.1}
              aria-labelledby="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <Plus className="w-4 h-4 text-slate-500" />
          </div>

          <div className="flex gap-3 justify-end">
            <button
              onClick={onCancel}
              className="px-6 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-semibold hover:bg-slate-800 transition-colors"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-8 py-2.5 rounded-xl bg-blue-600 text-white font-bold shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all hover:scale-[1.02] active:scale-95"
            >
              <Check className="w-4 h-4" />
              {t('common.save')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
