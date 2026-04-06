import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'

export function useBanManager() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()

  const [nickname, setNickname] = useState<string>('')
  const [reason, setReason] = useState<string>('')
  const [appealText, setAppealText] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [isSuccess, setIsSuccess] = useState<boolean>(false)
  const [hasToken] = useState<boolean>(!!localStorage.getItem('accessToken'))

  useEffect(() => {
    const urlNickname = searchParams.get('nickname')
    const urlReason = searchParams.get('reason')

    const savedNickname = urlNickname || localStorage.getItem('banNickname')
    const savedReason = urlReason || localStorage.getItem('banReason')

    if (!savedNickname) {
      navigate('/login')
      return
    }

    setNickname(savedNickname)
    setReason(savedReason || t('admin.ban_reasons.default', { defaultValue: 'Sistem kuralları ihlali.' }))
  }, [navigate, t, searchParams])

  const handleLogout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Sessizce yutuyoruz, zaten temizlik yapıp çıkacağız.
    } finally {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('banNickname')
      localStorage.removeItem('banReason')
      window.location.href = '/login'
    }
  }, [])

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!appealText.trim()) return

    setIsSubmitting(true)
    try {
      await api.post('/users/appeal', { appealText: appealText.trim() })
      toast.success(t('admin.appeals.submit_success', { defaultValue: 'İtirazınız başarıyla iletildi. Yöneticilerimiz inceleyecektir.' }))
      setIsSuccess(true)
    } catch (error: any) {
      const msg = error.response?.data?.message || t('common.error')
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    nickname,
    reason,
    appealText,
    setAppealText,
    isSubmitting,
    isSuccess,
    hasToken,
    handleLogout,
    handleSubmitAppeal
  }
}
