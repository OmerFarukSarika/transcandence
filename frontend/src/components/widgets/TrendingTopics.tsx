import { useState, useEffect, useRef } from 'react'
import { api } from '../../lib/api'
import { widgetCache } from '../../lib/widgetCache'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useSocket } from '../../context/SocketContext'
import { motion, AnimatePresence } from 'framer-motion'
import { TrendingUp, Hash, ChevronRight } from 'lucide-react'

interface Trend {
  tag: string
  count: number
}

export default function TrendingTopics() {
  const [trends, setTrends] = useState<Trend[]>([])
  const [loading, setLoading] = useState(true)
  const [showAll, setShowAll] = useState(false)
  const [hasNewUpdate, setHasNewUpdate] = useState(false)
  const [isIntersecting, setIsIntersecting] = useState(false)
  
  const containerRef = useRef<HTMLDivElement>(null)
  
  const { t } = useTranslation()
  const { socket } = useSocket()

  const fetchTrends = async (force: boolean = false) => {
    if (!force) {
      const cachedData = widgetCache.get<Trend[]>('trends')
      if (cachedData) {
        setTrends(cachedData)
        setLoading(false)
        return
      }
    }

    try {
      const { data } = await api.get<Trend[]>('/posts/trends')
      if (Array.isArray(data)) {
        setTrends(data)
        widgetCache.set('trends', data)
      } else {
        setTrends([])
      }
    } catch (err) {
      console.warn('Trendler alınamadı', err)
    } finally {
      setLoading(false)
      setHasNewUpdate(false)
    }
  }

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setIsIntersecting(entry.isIntersecting)
    }, { threshold: 0.1 })

    if (containerRef.current) {
      observer.observe(containerRef.current)
    }
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    fetchTrends()
  }, [])

  useEffect(() => {
    if (!socket) return

    const handlePostCreated = () => {
      const isWindowVisible = document.visibilityState === 'visible'
      
      if (isWindowVisible && isIntersecting) {
        fetchTrends()
      } else {
        setHasNewUpdate(true)
      }
    }

    socket.on('postCreated', handlePostCreated)

    return () => {
      socket.off('postCreated', handlePostCreated)
    }
  }, [socket, isIntersecting])

  if (loading) {
    return (
      <div className="rounded-[2.5rem] border border-white/5 bg-white/5 p-6 space-y-5 backdrop-blur-xl animate-pulse">
        <div className="h-6 w-1/2 bg-white/10 rounded-full mb-6" />
        {[...Array(3)].map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="h-3 w-1/4 bg-white/10 rounded-full" />
            <div className="h-5 w-3/4 bg-white/10 rounded-full" />
            <div className="h-3 w-1/2 bg-white/10 rounded-full" />
          </div>
        ))}
      </div>
    )
  }

  const visibleTrends = showAll ? trends : trends.slice(0, 4)

  if (trends.length === 0) return null

  return (
    <div 
      ref={containerRef}
      onMouseEnter={() => { if (hasNewUpdate) fetchTrends(); }}
      className="relative overflow-hidden rounded-[2.5rem] border border-white/5 bg-white/5 p-1 shadow-2xl backdrop-blur-xl transition-all duration-500"
    >
      {/* Decorative Glow */}
      <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-blue-500/10 blur-[80px] pointer-events-none" />

      <div className="relative z-10">
        <div className="px-6 py-5 flex items-center justify-between">
          <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
            {t('feed.trending_title')}
            <TrendingUp size={18} className="text-blue-400" />
          </h2>
          
          <AnimatePresence>
            {hasNewUpdate && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
                </span>
                <span className="text-[10px] uppercase font-black tracking-widest text-blue-400">
                  {t('feed.trending_new', 'New')}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className={`px-2 pb-2 space-y-1 ${showAll ? 'max-h-[400px] overflow-y-auto pr-1' : ''}`}>
          <AnimatePresence mode="popLayout">
            {visibleTrends.map((trend, index) => (
              <motion.div
                key={trend.tag}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
                <Link 
                  to={`/feed?q=${encodeURIComponent(trend.tag)}&type=tags`}
                  className="group flex items-center justify-between p-4 rounded-3xl hover:bg-white/5 transition-all border border-transparent hover:border-white/5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-xs font-bold text-slate-500 uppercase tracking-widest">
                      <Hash size={10} />
                      {t('feed.trending_label', 'Trending')}
                    </div>
                    <p className="font-black text-slate-100 mt-1 text-base group-hover:text-blue-400 transition-colors">
                      {trend.tag}
                    </p>
                    <span className="text-xs text-slate-500 font-medium">
                      {t('feed.trending_tag_line', { count: trend.count })}
                    </span>
                  </div>
                  
                  <div className="p-2 rounded-2xl bg-white/0 group-hover:bg-blue-500/10 transition-all">
                    <ChevronRight size={18} className="text-slate-600 group-hover:text-blue-400 transition-colors" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        
        {trends.length > 4 && (
          <div className="px-6 pb-6 pt-2">
            <button 
              onClick={() => setShowAll(!showAll)}
              className="w-full py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-white transition-all border border-white/5"
            >
              {showAll ? t('common.show_less') : t('feed.show_more')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
