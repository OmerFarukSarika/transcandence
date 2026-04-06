import { useEffect } from 'react'
import ReactDOM from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Info, CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface ConfirmModalProps {
  isOpen: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  onConfirm: (value?: string) => void
  onCancel: () => void
  isLoading?: boolean
  variant?: 'danger' | 'info' | 'success' | 'warning'
  showInput?: boolean
  inputValue?: string
  onValueChange?: (v: string) => void
  inputPlaceholder?: string
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
  isLoading = false,
  variant = 'danger',
  showInput = false,
  inputValue = '',
  onValueChange,
  inputPlaceholder
}: ConfirmModalProps) {
  const { t } = useTranslation()

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
      if (e.key === 'Enter' && !showInput) onConfirm()
    }
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [isOpen, onCancel, onConfirm, showInput])

  const getIcon = () => {
    switch (variant) {
      case 'danger': return <AlertTriangle className="w-8 h-8 text-rose-500" />
      case 'warning': return <AlertTriangle className="w-8 h-8 text-amber-500" />
      case 'success': return <CheckCircle2 className="w-8 h-8 text-emerald-500" />
      case 'info': return <Info className="w-8 h-8 text-blue-500" />
      default: return <Info className="w-8 h-8 text-blue-500" />
    }
  }

  const getVariantStyles = () => {
    switch (variant) {
      case 'danger': return 'bg-rose-500/10 border-rose-500/20 text-rose-500'
      case 'warning': return 'bg-amber-500/10 border-amber-500/20 text-amber-500'
      case 'success': return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
      case 'info': return 'bg-blue-500/10 border-blue-500/20 text-blue-500'
      default: return 'bg-blue-500/10 border-blue-500/20 text-blue-500'
    }
  }

  const getButtonStyles = () => {
    switch (variant) {
      case 'danger': return 'bg-rose-600 hover:bg-rose-500 shadow-rose-500/20'
      case 'warning': return 'bg-amber-600 hover:bg-amber-500 shadow-amber-500/20'
      case 'success': return 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20'
      case 'info': return 'bg-blue-600 hover:bg-blue-500 shadow-blue-500/20'
      default: return 'bg-blue-600 hover:bg-blue-500 shadow-blue-500/20'
    }
  }

  return ReactDOM.createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 md:p-6 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-lg bg-[#0f172a] border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header / Icon */}
            <div className="p-8 pt-10 text-center space-y-6">
              <div className={`mx-auto w-20 h-20 rounded-3xl flex items-center justify-center border ${getVariantStyles()} glow-pulse`}>
                {getIcon()}
              </div>
              
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-white tracking-tight leading-tight">
                  {title}
                </h3>
                <p className="text-slate-400 font-medium leading-relaxed max-w-sm mx-auto">
                  {message}
                </p>
              </div>

              {showInput && (
                <div className="mt-6 text-left space-y-2">
                  <input
                    autoFocus
                    type="text"
                    value={inputValue}
                    onChange={(e) => onValueChange?.(e.target.value)}
                    placeholder={inputPlaceholder || t('common.search')}
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-slate-600"
                  />
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex p-8 pt-0 gap-4">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-4 px-6 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-300 font-bold transition-all border border-white/5"
              >
                {cancelText || t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => onConfirm(showInput ? inputValue : undefined)}
                disabled={isLoading}
                className={`flex-1 py-4 px-6 rounded-2xl text-white font-black uppercase tracking-widest text-sm transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${getButtonStyles()}`}
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  confirmText || t('common.save')
                )}
              </button>
            </div>

            {/* Decorative line */}
            <div className="h-1 w-full bg-gradient-to-r from-transparent via-blue-500/20 to-transparent opacity-50" />
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
