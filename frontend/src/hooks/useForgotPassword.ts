import { useState, useCallback } from 'react'
import { api } from '../lib/api'
import toast from 'react-hot-toast'
import axios from 'axios'
import { useTranslation } from 'react-i18next'

export function useForgotPassword() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setSubmitted(true)
      toast.success(t('auth.reset_link_sent'))
    } catch (err: any) {
      toast.error(
        axios.isAxiosError(err) 
          ? (err.response?.data?.message || err.message) 
          : t('common.error')
      )
    } finally {
      setLoading(false)
    }
  }, [email, t])

  return {
    email,
    setEmail,
    loading,
    submitted,
    handleSubmit
  }
}
