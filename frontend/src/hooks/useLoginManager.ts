import { useState, useMemo, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import axios from 'axios'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'

type LoginSuccess = {
  access_token?: string
  isTwoFactorRequired?: boolean
  username?: string
  temporaryToken?: string
  mesaj?: string
}

type TwoFaSuccess = {
  access_token: string
}

const BG_IMAGES = [
  '/auth-bg.jpg',
  '/auth-bg2.jpg',
  '/auth-bg3.jpg',
  '/auth-bg4.jpg',
  '/auth-bg5.jpg',
]

export function useLoginManager() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  // Background random choice
  const bgImage = useMemo(() => BG_IMAGES[Math.floor(Math.random() * BG_IMAGES.length)], [])

  // Standard login state
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  // 2FA login state
  const [requires2fa, setRequires2fa] = useState(() => location.state?.requires2fa || false)
  const [twoFaUsername, setTwoFaUsername] = useState(() => location.state?.username || '')
  const [twoFaCode, setTwoFaCode] = useState('')
  const [temporaryToken, setTemporaryToken] = useState(() => location.state?.temporaryToken || '')
  const [twoFaLoading, setTwoFaLoading] = useState(false)

  const handleLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post<LoginSuccess>('/auth/login', { 
        identifier: identifier.trim(), 
        password 
      })

      if (data.isTwoFactorRequired) {
        setTwoFaUsername(data.username ?? '')
        setTemporaryToken(data.temporaryToken ?? '')
        setRequires2fa(true)
        return
      }

      if (data.access_token) {
        await login(data.access_token)
        navigate('/feed', { replace: true })
      }
    } catch (err) {
      toast.error(
        axios.isAxiosError(err) 
          ? (err.response?.data?.message ?? err.message) 
          : 'Beklenmedik bir hata oluştu.'
      )
    } finally {
      setLoading(false)
    }
  }, [identifier, password, login, navigate])

  const handle2Fa = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    setTwoFaLoading(true)
    try {
      const { data } = await api.post<TwoFaSuccess>('/auth/2fa/authenticate', {
        temporaryToken,
        twoFactorAuthenticationCode: twoFaCode,
      })
      await login(data.access_token)
      navigate('/feed', { replace: true })
    } catch (err) {
      toast.error(
        axios.isAxiosError(err) 
          ? (err.response?.data?.message ?? err.message) 
          : '2FA kodu hatalı.'
      )
    } finally {
      setTwoFaLoading(false)
    }
  }, [temporaryToken, twoFaCode, login, navigate])

  const reset2fa = () => setRequires2fa(false)

  return {
    bgImage,
    // Normal Login
    identifier,
    setIdentifier,
    password,
    setPassword,
    loading,
    handleLogin,
    // 2FA
    requires2fa,
    reset2fa,
    twoFaUsername,
    twoFaCode,
    setTwoFaCode,
    twoFaLoading,
    handle2Fa
  }
}
