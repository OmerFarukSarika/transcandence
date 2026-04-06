import React, { useState, useRef, useEffect } from 'react'
import { Send, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface MessageInputProps {
  onSend: (message: string) => void
  disabled?: boolean
  sending?: boolean
}

export default function MessageInput({ onSend, disabled, sending }: MessageInputProps) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || disabled || sending) return
    onSend(text)
    setText('')
    setTimeout(() => {
      textareaRef.current?.focus()
    }, 50)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`
    }
  }, [text])

  // Retain focus when sending finishes
  useEffect(() => {
    if (!sending && !disabled) {
      textareaRef.current?.focus()
    }
  }, [sending, disabled])

  return (
    <form onSubmit={handleSubmit} className="p-4 bg-[var(--color-base)]/40 border-t border-[var(--color-border-glow)]">
      <div className="flex items-end gap-3 max-w-5xl mx-auto">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('chat.placeholder')}
          className="flex-1 bg-[var(--color-surface-dark)] border border-[var(--color-border-glow)] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-all resize-none max-h-32 min-h-[44px]"
          disabled={disabled || sending}
          maxLength={2000}
          rows={1}
        />
        <button
          type="submit"
          disabled={!text.trim() || disabled || sending}
          className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 text-white p-3 rounded-2xl transition-all shadow-lg shadow-blue-500/20 disabled:shadow-none flex-shrink-0"
        >
          {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send size={20} />}
        </button>
      </div>
    </form>
  )
}
