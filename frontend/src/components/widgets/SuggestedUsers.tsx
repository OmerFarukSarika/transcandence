import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { api, getMediaUrl } from '../../lib/api'
import { widgetCache } from '../../lib/widgetCache'
import { useAuth } from '../../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { UserPlus, UserMinus, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'

interface SuggestedUser {
  id: number
  username: string
  nickname: string
  avatar_url: string
  bio?: string
  mutual_friends?: number
}

export default function SuggestedUsers() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const [users, setUsers] = useState<SuggestedUser[]>([])
  const [loading, setLoading] = useState(true)
  const [requestedIds, setRequestedIds] = useState<Set<number>>(new Set())
  const [isToggleLoading, setIsToggleLoading] = useState(false)

  useEffect(() => {
    const cachedData = widgetCache.get<SuggestedUser[]>('suggestions')

    async function fetchUsers() {
      try {
        const { data } = await api.get('/users/suggestions')
        if (Array.isArray(data)) {
          setUsers(data)
          widgetCache.set('suggestions', data)
        } else {
          setUsers([])
        }
      } catch (err) {
        console.error('Suggested users could not be fetched', err)
      } finally {
        setLoading(false)
      }
    }

    if (cachedData) {
      setUsers(cachedData)
      setLoading(false)
    } else if (user) {
      fetchUsers()
    }
  }, [user])

  const handleAddFriend = async (u: SuggestedUser) => {
    const isPending = requestedIds.has(u.id)
    setIsToggleLoading(true)

    try {
      if (!isPending) {
        const { data } = await api.post(`/users/friends/request/${u.nickname}`)
        toast.success(data.message || t('profile.request_sent'))
        setRequestedIds(prev => new Set(prev).add(u.id))
      } else {
        const { data } = await api.delete(`/users/friends/${u.nickname}`)
        toast.success(data.message || t('profile.withdraw_request'))
        setRequestedIds(prev => {
          const next = new Set(prev)
          next.delete(u.id)
          return next
        })
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('common.error'))
    } finally {
      setIsToggleLoading(false)
    }
  }

  const displayedUsers = users.slice(0, 3)

  if (loading && users.length === 0) {
    return (
      <div className="rounded-[2.5rem] border border-white/5 bg-white/5 p-6 space-y-4 backdrop-blur-xl animate-pulse">
        <div className="h-6 w-1/3 bg-white/10 rounded-full mb-6" />
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex gap-4 items-center">
            <div className="h-12 w-12 bg-white/10 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 bg-white/10 rounded-full" />
              <div className="h-3 w-1/2 bg-white/10 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (!loading && users.length === 0) return null

  return (
    <div className="relative overflow-hidden rounded-[2.5rem] border border-white/5 bg-white/5 p-1 shadow-2xl backdrop-blur-xl">
      {/* Decorative Glow */}
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-500/10 blur-[60px] pointer-events-none" />

      <div className="relative z-10">
        <div className="px-6 py-5 flex items-center justify-between">
          <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
            {t('feed.suggested_title')}
            <Sparkles size={16} className="text-emerald-400" />
          </h2>
        </div>

        <div className="px-2 pb-2 space-y-1">
          <AnimatePresence mode='popLayout'>
            {displayedUsers.map(u => {
              if (!u) return null
              const isPending = requestedIds.has(u.id)
              return (
                <motion.div
                  key={u.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex items-center justify-between gap-3 p-4 rounded-3xl hover:bg-white/5 transition-all group/item border border-transparent hover:border-white/5"
                >
                  <Link to={`/profile/${u.nickname}`} className="flex items-center gap-3 min-w-0 group/link">
                    <div className="relative shrink-0">
                      <img
                        src={getMediaUrl(u.avatar_url)}
                        alt={u.username}
                        className="h-12 w-12 rounded-2xl border border-white/10 object-cover group-hover/link:border-emerald-500/50 transition-all shadow-lg"
                      />
                      <div className="absolute inset-0 rounded-2xl bg-emerald-500/0 group-hover/link:bg-emerald-500/10 transition-colors" />
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="truncate text-sm font-bold text-white group-hover/link:text-emerald-400 transition-colors">
                        {u.username}
                      </span>
                      <span className="truncate text-xs text-slate-500 font-medium lowercase">
                        @{u.nickname}
                      </span>
                      {Number(u.mutual_friends) > 0 && (
                        <span className="text-[10px] text-slate-600 font-bold mt-0.5 truncate">
                          {u.mutual_friends} {t('common.mutual_friends')}
                        </span>
                      )}
                    </div>
                  </Link>

                  <button
                    onClick={() => handleAddFriend(u)}
                    disabled={isToggleLoading}
                    className={`shrink-0 rounded-2xl p-3 transition-all active:scale-90 border ${isPending
                        ? 'bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/20'
                        : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                      }`}
                    title={isPending ? t('profile.withdraw_request') : t('profile.add_friend')}
                  >
                    {isPending ? <UserMinus size={18} /> : <UserPlus size={18} />}
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}