import { useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import axios from 'axios'
import { api } from '../lib/api'
import { useTranslation } from 'react-i18next'

type AvailabilityResponse = { isAvailable: boolean; mesaj: string }
type RegisterSuccess = { id: number; username: string; email: string }

const BG_IMAGES = [
  '/auth-bg.jpg',
  '/auth-bg2.jpg',
  '/auth-bg3.jpg',
  '/auth-bg4.jpg',
  '/auth-bg5.jpg',
]

export function useRegisterManager() {
  const navigate = useNavigate()
  const { t } = useTranslation()

  const bgImage = useMemo(() => BG_IMAGES[Math.floor(Math.random() * BG_IMAGES.length)], [])

  const [formData, setFormData] = useState({
    username: '',
    nickname: '',
    email: '',
    password: '',
    confirmPassword: '',
    birthDate: '',
    country: ''
  })

  const [countriesList, setCountriesList] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [nicknameStatus, setNicknameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')
  const [emailStatus, setEmailStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')

  // Fetch countries
  useMemo(() => {
    api.get<string[]>('/users/countries').then(res => {
      setCountriesList(res.data || [])
    }).catch(() => { })
  }, [])

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const checkNickname = useCallback(async (value: string) => {
    if (value.length < 3) {
      setNicknameStatus('idle')
      return
    }
    setNicknameStatus('checking')
    try {
      const { data } = await api.get<AvailabilityResponse>(`/auth/check-nickname/${value}`)
      setNicknameStatus(data.isAvailable ? 'available' : 'taken')
    } catch {
      setNicknameStatus('idle')
    }
  }, [])

  const checkEmail = useCallback(async (value: string) => {
    if (!value.includes('@')) {
      setEmailStatus('idle')
      return
    }
    setEmailStatus('checking')
    try {
      const { data } = await api.get<AvailabilityResponse>(`/auth/check-email/${value}`)
      setEmailStatus(data.isAvailable ? 'available' : 'taken')
    } catch {
      setEmailStatus('idle')
    }
  }, [])

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    const { username, nickname, email, password, confirmPassword, birthDate, country } = formData

    if (password !== confirmPassword) {
      toast.error('Şifreler eşleşmiyor.')
      return
    }
    if (nicknameStatus === 'taken') {
      toast.error('Bu takma ad zaten alınmış.')
      return
    }
    if (emailStatus === 'taken') {
      toast.error('Bu e-posta zaten kayıtlı.')
      return
    }

    // Password Policy Check
    const hasNumber = /\d/.test(password)
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>_]/.test(password)
    const hasLowercase = /[a-z]/.test(password)
    const hasUppercase = /[A-Z]/.test(password)
    const hasMinLength = password.length >= 8

    if (!hasMinLength || !hasNumber || !hasSpecial || !hasLowercase || !hasUppercase) {
      toast.error(t('auth.password_invalid_policy', { defaultValue: 'Şifreniz en az 8 karakter olmalı; büyük harf, küçük harf, rakam ve özel karakter içermelidir.' }))
      return
    }

    setLoading(true)
    try {
      const { data } = await api.post<RegisterSuccess>('/auth/register', {
        username: username.trim(),
        nickname: nickname.trim(),
        email: email.trim(),
        password,
        birth_date: birthDate,
        country
      })
      navigate('/login', { state: { registeredUsername: data.username } })
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const msg = err.response?.data?.message
        toast.error(Array.isArray(msg) ? msg.join(' ') : (msg ?? err.message))
      } else {
        toast.error('Beklenmedik bir hata oluştu.')
      }
    } finally {
      setLoading(false)
    }
  }

  return {
    bgImage,
    formData,
    updateField,
    countriesList,
    loading,
    nicknameStatus,
    emailStatus,
    checkNickname,
    checkEmail,
    handleRegister
  }
}
