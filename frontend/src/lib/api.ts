import axios from 'axios'
import toast from 'react-hot-toast'
import i18n from '../i18n/config'

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? `${window.location.origin}/api`

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

//// (Rate limit handling removed)

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// (Removed User interface as it was unused and causing lint warnings)

// =========================================================================
// 🌐 GLOBAL RESPONSE INTERCEPTOR
// =========================================================================
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    // 🚫 İptal edilmiş (cancelled) veya durdurulmuş (aborted) istekleri görmezden gel
    // Bu, sayfa geçişlerinde veya yönlendirmelerde oluşan hayalet hataları engeller.
    if (axios.isCancel(error) || error.code === 'ECONNABORTED' || error.message === 'canceled') {
      return Promise.reject(error);
    }

    // 🔌 Sunucu Çöktü / Docker Restart (Network Error veya 5xx)
    // Sadece gerçekten cevap alınamadığında veya sunucu hatası olduğunda çalışmalı.
    const isNetworkError = !error.response && error.code !== 'ERR_CANCELED';
    const isServerError = error.response && error.response.status >= 500 && error.response.status <= 504;

    if (isNetworkError || isServerError) {
      const isLoginRequest = error.config?.url?.includes('/auth/login') || error.config?.url?.includes('/auth/complete-oauth');

      // Eğer kullanıcı zaten giriş sayfasında değilse ve hata login isteği değilse
      if (!isLoginRequest && window.location.pathname !== '/login') {
        console.warn('Sunucuya bağlantı koptu veya Backend hatası:', error.message);

        // Sadece bir kere toast göster (id: network-error)
        toast.error(i18n.t('common.network_error'), { id: 'network-error' });

        // Token silip login'e atma mantığını sadece 5xx hatalarında veya kalıcı kopuklukta yapalım
        if (isServerError) {
          localStorage.removeItem('accessToken');
          setTimeout(() => {
            window.location.href = '/login?server_down=true';
          }, 2000);
        }
      }
    }

    // 🚨 Yetkisiz veya süresi dolmuş token (401/403) durumunda temizlik yap
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      const isLoginRequest =
        error.config.url.includes('/auth/login') ||
        error.config.url.includes('/auth/complete-oauth') ||
        error.config.url.includes('/auth/2fa/authenticate');
      const isAppealRequest = error.config.url.includes('/users/appeal');
      
      const isBannedMessage = error.response.data && error.response.data.message === 'BANNED';

      // 🚨 403 BANNED Durumu (Yasaklı Kullanıcı)
      if (error.response.status === 403 && isBannedMessage) {
        const nickname = error.response.data.nickname || '';
        const reason = error.response.data.reason || 'Bilinmiyor';

        // 🚨 KRİTİK: Token'ı silmiyoruz çünkü kullanıcının itiraz (appeal) etmesi için token lazım!
        // Backend'deki AuthGuard artık /users/appeal ve /auth/logout rotalarına banlıyken de izin veriyor.

        if (window.location.pathname !== '/banned') {
          window.alert(`Erişim Engellendi!\n\nSebep: ${reason}`);
          const encodedNick = encodeURIComponent(nickname);
          const encodedReason = encodeURIComponent(reason);
          window.location.href = `/banned?nickname=${encodedNick}&reason=${encodedReason}`;
        }
        return Promise.reject(error);
      }

      // 🚨 401 Yetkisiz veya geçersiz token (Şifre değişmiş, oturum dolmuş, vb.)
      if (error.response.status === 401 && !isLoginRequest && !isAppealRequest) {
        toast.error('Oturum süreniz doldu, lütfen tekrar giriş yapın', { id: 'session-expired' });
        
        localStorage.removeItem('accessToken');
        if (window.location.pathname !== '/login') {
          setTimeout(() => {
            window.location.href = '/login?session_expired=true';
          }, 1000); // Kullanıcının toast mesajını görebilmesi için küçük bir bekleme
        }
      }
    }// ⏳ Çok fazla istek (429) durumunda sadece uyarı ver, bloklama yapma
    if (error.response && error.response.status === 429) {
      toast.error(i18n.t('common.rate_limit_backend'), {
        id: 'rate-limit-error',
        duration: 4000
      })
    }
    return Promise.reject(error)
  }
)

// =========================================================================
// 👑 ADMİN / MODERATÖR İŞLEMLERİ
// =========================================================================

export const getAdminStats = async (period: number = 0) => {
  const { data } = await api.get(`/users/admin/stats?period=${period}`);
  return data;
};

export const getPendingAppeals = async () => {
  const { data } = await api.get('/users/admin/appeals');
  return data;
};

export const resolveBanAppeal = async (nickname: string, action: 'accept' | 'reject') => {
  const { data } = await api.patch(`/users/admin/appeals/${nickname}/resolve`, { action });
  return data;
};

export const toggleBanUser = async (nickname: string) => {
  const { data } = await api.patch(`/users/admin/ban/${nickname}`);
  return data;
};

export const changeUserRole = async (nickname: string, role: string) => {
  const { data } = await api.patch(`/users/admin/role/${nickname}`, { role });
  return data;
};

export const adminDeleteUser = async (id: number) => {
  const { data } = await api.delete(`/users/admin/user/${id}`);
  return data;
};

export const getAdminTargetUserAnalytics = async (nickname: string, period: number = 0) => {
  const { data } = await api.get(`/users/admin/analytics/${nickname}?period=${period}`);
  return data;
};

export const adminDeletePost = async (id: number) => {
  const { data } = await api.delete(`/posts/admin/${id}`);
  return data;
};

export const adminDeleteComment = async (id: number) => {
  const { data } = await api.delete(`/posts/admin/comment/${id}`);
  return data;
};

export const getAdminLogs = async (page: number = 1, limit: number = 50) => {
  const { data } = await api.get(`/users/admin/logs?page=${page}&limit=${limit}`);
  return data;
};

export const sendBroadcast = async (title: string, message: string) => {
  const { data } = await api.post('/users/admin/broadcast', { title, message });
  return data;
};

export const getUserContentHistory = async (nickname: string, page: number = 1, limit: number = 20) => {
  const { data } = await api.get(`/users/admin/content-history/${nickname}?page=${page}&limit=${limit}`);
  return data;
};

export const getMyAnalytics = async (period: number = 7, startDate?: string, endDate?: string) => {
  const params: any = { period };
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  
  const response = await api.get('/users/analytics/me', { params });
  return response.data;
};

export const requestVerificationEmail = async (email: string) => {
  const { data } = await api.post('/auth/request-verification', { email });
  return data;
};

export const verifyEmail = async (token: string) => {
  const { data } = await api.post('/auth/verify-email', { token });
  return data;
};

export const getMediaUrl = (url: string | null | undefined): string => {
  if (!url) return `${API_BASE_URL}/uploads/avatars/default.png`;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};
