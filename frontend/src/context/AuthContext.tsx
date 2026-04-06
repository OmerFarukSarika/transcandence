import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { api } from '../lib/api'

import type { AuthUser } from '../types/user'

type AuthContextType = {
  user: AuthUser | null
  token: string | null
  isLoading: boolean
  login: (token: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

/** JWT payload'undan user id'sini çözer (Güvenli Unicode ve Base64URL Decode) */
function parseTokenNickname(accessToken: string): string | null {
  try {
    const base64Url = accessToken.split('.')[1];
    if (!base64Url) return null;
    
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    return payload.nickname ?? null;
  } catch (e) {
    console.error('Token ayrıştırma hatası:', e);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(localStorage.getItem('accessToken'))
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const savedToken = localStorage.getItem('accessToken')
    if (savedToken) {
      void fetchProfile(savedToken)
    } else {
      setIsLoading(false)
    }
  }, [])

  async function fetchProfile(accessToken: string) {
    const nickname = parseTokenNickname(accessToken)

    if (!nickname) {
      console.warn('Geçersiz Token Formatı. Çıkış yapılıyor.');
      logout()
      setIsLoading(false)
      return
    }

    try {
      // 🚨 Taktik: Türkçe/Boşluklu nickname'lerde API çökmesin diye URL formatına kodluyoruz
      const safeNickname = encodeURIComponent(nickname);
      const { data } = await api.get<AuthUser>(`/users/${safeNickname}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      setUser(data)
      setToken(accessToken)
      // ✅ Başarılı girişte eski ban verilerini temizle
      localStorage.removeItem('banNickname')
      localStorage.removeItem('banReason')
    } catch (error: any) {
      console.error('Profil çekme hatası (Detay):', error?.response?.status, error?.response?.data?.message);
      
      // 🚨 KRİTİK DÜZELTME: SADECE 401/403 (Yetkisiz) ise token'ı sil ve çıkış yap!
      // Eğer kullanıcı BANLIYSA token silinmez, BannedPage'e yönlendirilir (api.ts interceptor sayesinde)
      const isBanned = error?.response?.data?.message === 'BANNED' || (error?.response?.status === 403 && error?.response?.data?.error === 'Forbidden');
      
      if ((error?.response?.status === 401 || error?.response?.status === 403) && !isBanned) {
         console.warn("Token süresi dolmuş veya geçersiz. Sistemden atılıyorsunuz.");
         logout()
      } else {
         // Token sağlam (veya banlı), sadece sunucuya şu an ulaşılamadı veya itiraz gerekiyor. Token'ı kaybetme!
         setToken(accessToken);
      }
    } finally {
      setIsLoading(false)
    }
  }

  async function login(accessToken: string) {
    localStorage.setItem('accessToken', accessToken)
    setToken(accessToken)
    await fetchProfile(accessToken)
  }

  async function logout() {
    try {
      const currentToken = localStorage.getItem('accessToken');
      if (currentToken) {
        await api.post('/auth/logout');
      }
    } catch (e) {
      console.warn('Revoke token işlemi başarısız:', e);
    } finally {
      localStorage.removeItem('accessToken');
      setToken(null);
      setUser(null);
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
  }

  async function refreshUser() {
    const t = localStorage.getItem('accessToken')
    if (t) await fetchProfile(t)
  }

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}