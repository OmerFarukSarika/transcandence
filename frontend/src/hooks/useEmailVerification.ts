import { useEffect, useState, useRef, useCallback } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'
import { verifyEmail } from '../lib/api'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export function useEmailVerification() {
  const [searchParams] = useSearchParams()
  const { hash } = useLocation()
  const { t } = useTranslation()
  const { refreshUser } = useAuth()
  
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const hasCalled = useRef(false)

  const hashParams = new URLSearchParams(hash.replace('#', '?'))
  const token = searchParams.get('token') || hashParams.get('token')

  const performVerification = useCallback(async () => {
    if (!token) {
      setStatus('error')
      setMessage(t('auth.verify_email_error_no_token', { defaultValue: 'Geçersiz doğrulama bağlantısı.' }))
      return
    }

    if (hasCalled.current) return
    hasCalled.current = true

    try {
      await verifyEmail(token)
      setStatus('success')
      setMessage(t('auth.verify_email_success', { defaultValue: 'E-posta adresiniz başarıyla doğrulandı!' }))
      toast.success(t('auth.verify_email_success'))
      await refreshUser()
    } catch (error: any) {
      // Handle potential race condition
      setStatus(prev => prev === 'success' ? 'success' : 'error')
      
      const errMsg = error.response?.data?.message || t('auth.verify_email_error')
      
      if (status !== 'success') {
        setMessage(errMsg)
        toast.error(errMsg)
      }
    }
  }, [token, t, refreshUser, status])

  useEffect(() => {
    performVerification()
  }, [performVerification])

  return {
    status,
    message,
    token
  }
}
