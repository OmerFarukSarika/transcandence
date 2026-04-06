import type { ReactNode } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import SuggestedUsers from '../widgets/SuggestedUsers'
import TrendingTopics from '../widgets/TrendingTopics'
import { useTranslation } from 'react-i18next'
import { Users, Menu, X, LogOut, Search } from 'lucide-react'
import { useSocket } from '../../context/SocketContext'
import { useState, useEffect } from 'react'
import { api, getMediaUrl } from '../../lib/api'

export function DefaultRightPanel() {
  const { t } = useTranslation()

  return (
    <div className="sticky top-4 space-y-4">
      <TrendingTopics />

      <SuggestedUsers />

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 px-2 mt-4">
        <Link to="/terms-of-service" className="hover:underline">{t('common.terms_of_service')}</Link>
        <Link to="/privacy-policy" className="hover:underline">{t('common.privacy_policy')}</Link>
        <span className="cursor-default">{t('common.cookies')}</span>
        <span>© 2026 42 Conn.</span>
      </div>
    </div>
  )
}

interface SidebarLayoutProps {
  children: ReactNode
  rightPanel?: ReactNode
}

export default function SidebarLayout({ children, rightPanel }: SidebarLayoutProps) {
  const { user, logout } = useAuth()
  const { socket } = useSocket()
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const [unreadCount, setUnreadCount] = useState(0)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { unreadMessagesCount } = useSocket()

  useEffect(() => {
    setIsMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    // İlk yüklemede bildirim sayısını çek (Backend endpoint'i henüz yoksa 0 kalır)
    fetchUnreadCount()

    const handleNewNotification = () => {
      setUnreadCount(prev => prev + 1)
    }

    window.addEventListener('notificationReceived', handleNewNotification)
    return () => {
      window.removeEventListener('notificationReceived', handleNewNotification)
    }
  }, [socket, t])

  async function fetchUnreadCount() {
    try {
      const { data } = await api.get('/notifications')
      const unread = data.filter((n: any) => !n.is_read).length
      setUnreadCount(unread)
    } catch (e) {
      console.warn('Bildirim sayısı alınamadı')
    }
  }

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }



  const navLinks = [
    {
      name: t('common.feed'), path: '/feed', icon: (
        <svg className="h-7 w-7 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
      )
    },
    {
      name: t('common.messages'), path: '/chat', icon: (
        <div className="relative">
          <svg className="h-7 w-7 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
          {unreadMessagesCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-white ring-2 ring-[var(--color-base)]">
              {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
            </span>
          )}
        </div>
      )
    },
    {
      name: t('common.friends'), path: '/friends', icon: (
        <Users className="h-7 w-7 transition-colors" />
      )
    },
    {
      name: t('common.notifications'), path: '/notifications', icon: (
        <div className="relative">
          <svg className="h-7 w-7 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-[var(--color-base)]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </div>
      )
    },
    {
      name: t('common.analytics'),
      path: '/analytics',
      icon: (
        <svg className="h-7 w-7 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      )
    },
    {
      name: t('common.settings'), path: '/settings', icon: (
        <svg className="h-7 w-7 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
      )
    }
  ]

  const adminLink = {
    name: t('common.admin'),
    path: '/admin',
    icon: (
      <svg className="h-7 w-7 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    )
  };

  const moderatorLink = {
    name: t('common.moderator', 'Moderasyon'),
    path: '/moderator',
    icon: (
      <svg className="h-7 w-7 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
      </svg>
    )
  };

  const finalLinks = (user?.role === 'admin')
    ? [...navLinks.slice(0, 5), adminLink, ...navLinks.slice(5)]
    : (user?.role === 'moderator')
      ? [...navLinks.slice(0, 5), moderatorLink, ...navLinks.slice(5)]
      : navLinks;

  return (
    <div className="flex w-full min-h-screen justify-center xl:justify-between bg-[var(--color-base)] font-sans text-slate-50 selection:bg-blue-500/30">

      {/* Ambient Background Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <motion.div
          animate={{ x: [0, 80, 0], y: [0, -40, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="absolute -top-32 -left-32 h-[500px] w-[500px] rounded-full bg-blue-600/5 blur-[120px]"
        />
        <motion.div
          animate={{ x: [0, -80, 0], y: [0, 60, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
          className="absolute top-1/4 -right-32 h-[600px] w-[600px] rounded-full bg-indigo-600/5 blur-[120px]"
        />
        <motion.div
          animate={{ x: [0, 50, 0], y: [0, 50, 0] }}
          transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
          className="absolute bottom-0 left-1/4 h-[400px] w-[400px] rounded-full bg-fuchsia-600/5 blur-[120px]"
        />
      </div>

      {/* ── 1. SOL KOLON (Sidebar) ── */}
      <header className="sticky top-0 z-10 hidden h-screen w-64 flex-col justify-between border-r border-[var(--color-border-glow)] bg-[var(--color-base)]/50 px-4 py-6 backdrop-blur-xl sm:flex xl:w-80 xl:px-6 shrink-0">
        <div>
          <Link
            to="/feed"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group flex w-full justify-center py-4 hover:opacity-90 transition-all hover:scale-105"
          >
            <span className="text-3xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">42 CONN.</span>
          </Link>


          {/* Menü */}
          <nav className="mt-10 flex flex-col gap-2">
            {finalLinks.map((item) => {
              const isActive = location.pathname.startsWith(item.path.split('?')[0])
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => {
                    if (location.pathname === item.path) {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`group flex w-fit items-center gap-4 rounded-full px-4 py-3 text-lg font-semibold transition-all hover:bg-[var(--color-surface-hover)] ${isActive ? 'text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  <div className={isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-blue-400'}>
                    {item.icon}
                  </div>
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Kullanıcı Kartı (Sol Alt) */}
        <div className="relative group/card cursor-pointer rounded-2xl p-3 transition-colors hover:bg-[var(--color-surface-hover)] border border-transparent hover:border-[var(--color-border-glow)]">
          <div className="flex items-center gap-3" onClick={() => navigate(`/profile/${user?.nickname}`)}>
            <img
              src={getMediaUrl(user?.avatar_url)}
              alt="Avatar"
              className="h-10 w-10 shrink-0 rounded-full border border-[var(--color-border-glow)] bg-slate-800 object-cover"
            />
            <div className="flex flex-col min-w-0 flex-1">
              <span className="truncate font-bold text-white leading-tight">{user?.username}</span>
              <span className="truncate text-sm text-slate-500">@{user?.nickname || user?.username?.toLowerCase()}</span>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); handleLogout() }}
              className="p-2 text-slate-500 hover:text-red-400 opacity-0 group-hover/card:opacity-100 transition-all rounded-full hover:bg-red-400/10"
              title={t('common.logout')}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </header>

      {/* ── 2. ORTA KOLON (Ana İçerik / children) ── */}
      <main className={`relative z-10 w-full flex-1 min-w-0 border-x border-[var(--color-border-glow)] bg-[var(--color-base)]/40 min-h-screen`}>

        {/* ── Mobil Top Navbar ── */}
        <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--color-border-glow)] bg-[var(--color-base)]/80 px-4 backdrop-blur-md sm:hidden">
          <button
            onClick={() => setIsMenuOpen(true)}
            className="p-2 text-slate-400 hover:text-white transition-colors"
          >
            <Menu size={24} />
          </button>

          <div
            className="font-bold tracking-widest text-white cursor-pointer"
            onClick={() => { navigate('/feed'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          >
            42 CONN
          </div>

          <Link to="/chat" className="relative p-2 text-slate-400 hover:text-blue-400 transition-colors">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {unreadMessagesCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-white ring-2 ring-[var(--color-base)]">
                {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
              </span>
            )}
          </Link>
        </div>

        {/* ── Mobile Drawer (Slide-out) ── */}
        <AnimatePresence>
          {isMenuOpen && (
            <>
              {/* Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMenuOpen(false)}
                className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm sm:hidden"
              />

              {/* Drawer Content */}
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed inset-y-0 left-0 z-[101] w-[280px] bg-[var(--color-base)] border-r border-[var(--color-border-glow)] flex flex-col sm:hidden shadow-2xl"
              >
                {/* Header with Close */}
                <div className="flex items-center justify-between p-4 border-b border-[var(--color-border-glow)]">
                  <span className="text-xl font-black tracking-widest text-white">42 CONN.</span>
                  <button onClick={() => setIsMenuOpen(false)} className="p-2 text-slate-400 hover:text-white">
                    <X size={24} />
                  </button>
                </div>

                {/* Profile Summary */}
                <div className="p-6 border-b border-[var(--color-border-glow)] bg-white/5">
                  <Link to={`/profile/${user?.nickname}`} className="flex items-center gap-4">
                    <img
                      src={getMediaUrl(user?.avatar_url)}
                      alt="Avatar"
                      className="h-12 w-12 rounded-full border border-[var(--color-border-glow)] bg-slate-800 object-cover"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="truncate font-bold text-white text-lg leading-tight">{user?.username}</span>
                      <span className="truncate text-sm text-slate-500">@{user?.nickname}</span>
                    </div>
                  </Link>
                </div>

                {/* Mobile Search */}
                <div className="p-4 border-b border-[var(--color-border-glow)]">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const formData = new FormData(e.currentTarget);
                      const q = formData.get('q');
                      if (q) navigate(`/feed?q=${encodeURIComponent(q.toString())}`);
                      setIsMenuOpen(false);
                    }}
                    className="relative group"
                  >
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                    <input
                      name="q"
                      type="text"
                      placeholder={t('common.search', 'Search...')}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all"
                    />
                  </form>
                </div>

                {/* Navigation Links */}
                <nav className="flex-1 overflow-y-auto p-4 space-y-2">
                  {finalLinks.map((item) => {
                    const isActive = location.pathname.startsWith(item.path.split('?')[0])
                    return (
                      <Link
                        key={item.name}
                        to={item.path}
                        className={`flex items-center gap-4 px-4 py-3 rounded-2xl font-bold transition-all ${isActive ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                      >
                        <div className={isActive ? 'text-blue-400' : 'text-slate-400'}>
                          {item.icon}
                        </div>
                        {item.name}
                      </Link>
                    )
                  })}
                </nav>

                {/* Footer / Logout */}
                <div className="p-4 border-t border-[var(--color-border-glow)]">
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-4 px-4 py-3 rounded-2xl font-bold text-rose-400 hover:bg-rose-500/10 transition-all"
                  >
                    <LogOut size={20} />
                    {t('common.logout')}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Çocuklar (İçerikler) buraya render edilecek */}
        {children}
      </main>

      {/* ── 3. SAĞ KOLON (Opsiyonel / Gündem vs.) ── */}
      {rightPanel !== null && (
        <aside className="hidden w-80 xl:w-96 lg:block px-6 py-4 shrink-0">
          {rightPanel || <DefaultRightPanel />}
        </aside>
      )}

    </div>
  )
}
