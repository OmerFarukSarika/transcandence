import { useEffect, useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import axios from 'axios'
import { useTranslation } from 'react-i18next'

export function useOAuthManager() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { t } = useTranslation()

  const hash = window.location.hash.substring(1)
  const urlParams = new URLSearchParams(hash)

  const status = urlParams.get('status')
  const token = urlParams.get('token')
  const usernameParam = urlParams.get('username')

  const [nickname, setNickname] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const hasNavigated = useRef(false)

  useEffect(() => {
    if (hasNavigated.current) return

    if (!status || !token) {
      hasNavigated.current = true
      navigate('/login', { replace: true })
      return
    }

    if (status === 'success') {
      hasNavigated.current = true
      login(token).then(() => navigate('/feed', { replace: true }))
    } else if (status === '2fa') {
      hasNavigated.current = true
      navigate('/login', {
        state: { requires2fa: true, temporaryToken: token, username: usernameParam },
        replace: true
      })
    }
  }, [status, token, usernameParam, navigate, login])

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/auth/complete-oauth', { nickname, temporaryToken: token })
      await login(data.access_token)
      navigate('/feed', { replace: true })
    } catch (err: any) {
      setError(axios.isAxiosError(err) ? (err.response?.data?.message || err.message) : t('common.error'))
    } finally {
      setLoading(false)
    }
  }, [nickname, token, login, navigate, t])

  return {
    status,
    nickname,
    setNickname,
    loading,
    error,
    handleSubmit
  }
}
