import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/auth/ProtectedRoute'
import GuestRoute from './components/auth/GuestRoute'
import ScrollToTop from './components/common/ScrollToTop'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import FeedPage from './pages/FeedPage'
import OAuthCallbackPage from './pages/OAuthCallbackPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import PostPage from './pages/PostPage'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage'
import TermsOfServicePage from './pages/TermsOfServicePage'
import NotificationsPage from './pages/NotificationsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import FriendsPage from './pages/FriendsPage'
import AdminPage from './pages/AdminPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import VerifyEmailPage from './pages/VerifyEmailPage'
import BannedPage from './pages/BannedPage'
import NotFoundPage from './pages/NotFoundPage'
import ModeratorPage from './pages/ModeratorPage'
import RolesGuard from './components/auth/RolesGuard'

import { SocketProvider } from './context/SocketContext'
import ChatPage from './pages/ChatPage'
import ErrorBoundary from './components/common/ErrorBoundary'

// 🚨 YENİ: Kök rotaya girildiğinde token durumuna göre zekice yönlendirme yapar
function RootRedirect() {
  const { token, isLoading } = useAuth();
  if (isLoading) return null; // Yüklenirken beyaz ekran kalır, ProtectedRoute içindeki spinner devreye girer
  return token ? <Navigate to="/feed" replace /> : <Navigate to="/login" replace />;
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Toaster
              position="bottom-right"
              toastOptions={{
                style: {
                  background: '#1e293b',
                  color: '#f8fafc',
                  border: '1px solid rgba(99, 102, 241, 0.2)',
                  borderRadius: '12px',
                },
                success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
                error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
              }}
            />
            <Routes>
              {/* 🚨 YENİ: Kök Rota Yönlendiricisi */}
              <Route path="/" element={<RootRedirect />} />

              {/* Misafir rotaları: giriş yapmış kullanıcı giremez → /feed'e yönlendirilir */}
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/oauth-callback" element={<OAuthCallbackPage />} />
              </Route>

              {/* Korumalı rotalar: token olmazsa → /login'e yönlendirilir */}
              <Route element={<ProtectedRoute />}>
                <Route path="/feed" element={<FeedPage />} />
                <Route path="/post/:id" element={<PostPage />} />
                <Route path="/profile/:id" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/chat/:nickname" element={<ChatPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/friends" element={<FriendsPage />} />
              </Route>

              {/* 👑 ADMİN Rotaları */}
              <Route element={<RolesGuard allowedRoles={['admin']} />}>
                <Route path="/admin" element={<AdminPage />} />
              </Route>

              {/* 🛡️ MODERATÖR Rotaları */}
              <Route element={<RolesGuard allowedRoles={['moderator']} />}>
                <Route path="/moderator" element={<ModeratorPage />} />
              </Route>

              {/* Herkese açık sayfalar (Guest/Protected bağımsız) */}
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms-of-service" element={<TermsOfServicePage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/banned" element={<BannedPage />} />

              {/* Bilinmeyen path → 404 Sayfası */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App