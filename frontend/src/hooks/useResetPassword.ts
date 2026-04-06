import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { api } from '../lib/api'

export function useResetPassword() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { hash } = useLocation()
  
  const hashParams = new URLSearchParams(hash.replace('#', '?'))
  const token = searchParams.get('token') || hashParams.get('token')

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!token) {
      toast.error(t('common.error'))
      navigate('/login')
    }
  }, [token, navigate, t])

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      toast.error(t('auth.password_mismatch'))
      return
    }

    // Password Policy Check
    const hasNumber = /\d/.test(newPassword)
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>_]/.test(newPassword)
    const hasMinLength = newPassword.length >= 8

    if (!hasMinLength || !hasNumber || !hasSpecial) {
      toast.error(t('auth.password_invalid_policy', { defaultValue: 'Şifreniz en az 8 karakter olmalı, en az bir rakam ve en az bir özel karakter içermelidir.' }))
      return
    }

    setLoading(true)
    try {
      await api.post('/auth/reset-password', { token, newPassword })
      setSuccess(true)
      toast.success(t('auth.reset_password_success'))
      setTimeout(() => navigate('/login'), 3000)
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('common.error'))
    } finally {
      setLoading(false)
    }
  }, [newPassword, confirmPassword, token, navigate, t])

  const togglePasswordVisibility = () => setShowPassword(prev => !prev)

  return {
    token,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    togglePasswordVisibility,
    loading,
    success,
    handleSubmit
  }
}
