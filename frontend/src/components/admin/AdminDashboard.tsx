import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { TrendingUp, Award } from 'lucide-react';
import KPICard from '../Analytics/KPICard';
import type { AdminStats } from '../../types/admin';

interface AdminDashboardProps {
  stats: AdminStats | null;
  adminPeriod: number;
  setAdminPeriod: (period: number) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  stats, 
  adminPeriod, 
  setAdminPeriod 
}) => {
  const { t } = useTranslation();

  if (!stats) return null;

  return (
    <motion.div 
      key="dashboard" 
      initial={{ opacity: 0, scale: 0.98 }} 
      animate={{ opacity: 1, scale: 1 }} 
      exit={{ opacity: 0, scale: 0.98 }} 
      className="space-y-12"
    >
      <div className="flex justify-end mb-4">
        <div className="flex items-center bg-[var(--color-surface-dark)]/50 border border-white/5 rounded-2xl p-1.5 backdrop-blur-md">
          {[0, 7, 14, 30].map((p) => (
            <button
              key={p}
              onClick={() => setAdminPeriod(p)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                adminPeriod === p 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {t(`analytics.period_${p}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        <KPICard title={t('admin.stats.total_users')} value={stats.kpi.total_users} icon="Users" />
        <KPICard title={t('admin.stats.banned_users')} value={stats.kpi.banned_users} icon="Ban" />
        <KPICard title={t('admin.stats.total_posts')} value={stats.kpi.total_posts} icon="Post" />
        <KPICard title={t('admin.stats.total_comments')} value={stats.kpi.total_comments} icon="Comment" />
        <KPICard title={t('admin.stats.total_likes')} value={stats.kpi.total_likes} icon="Heart" />
        <KPICard title={t('admin.stats.total_friends')} value={stats.kpi.total_friends || 0} icon="Award" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 glass-morphism p-10 rounded-[3rem] relative overflow-hidden group border border-white/5">
          <div className="absolute top-0 right-0 p-10 opacity-5 group-hover:opacity-10 transition-opacity">
            <TrendingUp size={120} className="text-indigo-400" />
          </div>
          <div className="relative z-10 mb-10">
            <h2 className="text-2xl font-black text-white mb-2">{t('admin.stats.emotional_state')}</h2>
            <p className="text-slate-500 font-medium">{t('admin.stats.sentiment_desc')}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {stats.emotional_map.map((item) => (
              <div 
                key={item.sentiment} 
                className="p-6 bg-white/5 rounded-[2rem] border border-white/5 text-center transition-transform hover:scale-105"
              >
                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2">
                  {item.sentiment || 'Neutral'}
                </div>
                <div className="text-3xl font-black text-white tabular-nums">{item.count}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-10 rounded-[3rem] bg-gradient-to-br from-indigo-600/20 via-purple-600/20 to-pink-600/20 border border-purple-500/20 glow-purple flex flex-col justify-center relative overflow-hidden group">
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl group-hover:bg-purple-500/20 transition-colors" />
          <div className="relative z-10 space-y-6">
            <div className="w-16 h-16 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-3xl flex items-center justify-center shadow-lg shadow-purple-500/30">
              <Award size={32} className="text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-white mb-2 tracking-tight">{t('admin.dashboard_card.title')}</h3>
              <p className="text-blue-200/70 font-medium">{t('admin.dashboard_card.subtitle')}</p>
            </div>
            <p className="text-slate-300 leading-relaxed text-sm">
              {t('admin.dashboard_card.desc')}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default AdminDashboard;
