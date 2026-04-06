import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart2, 
  TrendingUp, 
  ShieldAlert, 
  History as HistoryIcon, 
  FileText, 
  MessageSquare, 
  X, 
  Loader2 
} from 'lucide-react';
import KPICard from '../Analytics/KPICard';
import type { 
  AdminContentPost, 
  AdminContentComment, 
  ContentHistory, 
  UserAnalytics 
} from '../../types/admin';

interface AdminModalsProps {
  // Analytics Modal
  isAnalyticsModalOpen: boolean;
  setIsAnalyticsModalOpen: (val: boolean) => void;
  selectedAnalyticsNickname: string | null;
  selectedUserPeriod: number;
  setSelectedUserPeriod: (val: number) => void;
  analyticsLoading: boolean;
  selectedUserAnalytics: UserAnalytics | null;
  
  // History Modal
  isHistoryModalOpen: boolean;
  setIsHistoryModalOpen: (val: boolean) => void;
  historyLoading: boolean;
  contentHistory: ContentHistory | null;
  
  // Handlers for cross-component navigation
  onModerate: (type: 'post' | 'comment', id: string) => void;
}

const AdminModals: React.FC<AdminModalsProps> = ({
  isAnalyticsModalOpen,
  setIsAnalyticsModalOpen,
  selectedAnalyticsNickname,
  selectedUserPeriod,
  setSelectedUserPeriod,
  analyticsLoading,
  selectedUserAnalytics,
  isHistoryModalOpen,
  setIsHistoryModalOpen,
  historyLoading,
  contentHistory,
  onModerate
}) => {
  const { t } = useTranslation();

  return (
    <>
      {/* ANALYTICS MODAL */}
      <AnimatePresence>
        {isAnalyticsModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => { setIsAnalyticsModalOpen(false); setSelectedUserPeriod(0); }} 
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 40 }} 
              animate={{ opacity: 1, scale: 1, y: 0 }} 
              exit={{ opacity: 0, scale: 0.95, y: 40 }} 
              className="relative bg-[#0d121d] border border-white/10 rounded-[3rem] w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl custom-scrollbar"
            >
              <div className="p-12">
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
                  <div className="flex items-center gap-6">
                    <div className="p-4 bg-purple-500/10 text-purple-400 rounded-3xl glow-purple">
                      <BarChart2 size={32} />
                    </div>
                    <div>
                      <h2 className="text-3xl font-black text-white tracking-tight">{t('admin.users.god_mode_title', 'User Analysis')}</h2>
                      <p className="text-slate-500 text-lg font-bold">@{selectedAnalyticsNickname}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center bg-white/5 border border-white/10 rounded-2xl p-1.5 backdrop-blur-md">
                      {[0, 7, 14, 30].map((p) => (
                        <button
                          key={p}
                          onClick={() => setSelectedUserPeriod(p)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                            selectedUserPeriod === p 
                              ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20' 
                              : 'text-slate-400 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {t(`analytics.period_${p}`)}
                        </button>
                      ))}
                    </div>
                    <button 
                      onClick={() => { setIsAnalyticsModalOpen(false); setSelectedUserPeriod(0); }} 
                      className="p-3 bg-white/5 hover:bg-white/10 rounded-full transition-all text-slate-400 hover:text-white border border-white/5"
                    >
                      <X size={24} />
                    </button>
                  </div>
                </header>

                {analyticsLoading ? (
                  <div className="py-24 text-center space-y-4">
                    <Loader2 className="w-12 h-12 animate-spin text-blue-500 mx-auto" />
                    <p className="text-slate-500 uppercase font-black tracking-widest animate-pulse">{t('common.loading')}</p>
                  </div>
                ) : selectedUserAnalytics && (
                  <div className="space-y-12">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <KPICard title={t('admin.stats.total_posts')} value={selectedUserAnalytics.kpi.new_posts} icon="Post" />
                      <KPICard title={t('admin.stats.total_likes')} value={selectedUserAnalytics.kpi.new_likes} icon="Heart" />
                      <KPICard title={t('admin.stats.total_friends')} value={selectedUserAnalytics.kpi.new_friends} icon="Users" />
                    </div>

                    <div className="glass-morphism p-10 rounded-[2.5rem]">
                      <h3 className="text-xl font-black text-white mb-8 flex items-center gap-3">
                        <TrendingUp className="text-indigo-400" /> {t('admin.stats.emotional_state')}
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                        {(selectedUserAnalytics.charts.sentiment || selectedUserAnalytics.charts.content_mix || []).map((item: any) => (
                          <div 
                            key={item.sentiment || item.type} 
                            className="p-6 bg-white/5 rounded-3xl border border-white/5 text-center"
                          >
                            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                              {item.sentiment || item.type}
                            </div>
                            <div className="text-2xl font-black text-white">{item.count || item.value}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-8 bg-purple-600/10 border border-purple-500/10 rounded-3xl flex items-start gap-5">
                      <ShieldAlert className="text-purple-500 shrink-0 mt-1" />
                      <p className="text-purple-300/80 font-medium leading-relaxed">
                        {t('admin.users.god_mode_desc', 'Advanced monitoring enabled.')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONTENT HISTORY MODAL */}
      <AnimatePresence>
        {isHistoryModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setIsHistoryModalOpen(false)} 
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 40 }} 
              animate={{ opacity: 1, scale: 1, y: 0 }} 
              exit={{ opacity: 0, scale: 0.95, y: 40 }} 
              className="relative bg-[#0d121d] border border-white/10 rounded-[3rem] w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl custom-scrollbar"
            >
              <div className="p-12">
                <header className="flex justify-between items-start mb-12">
                  <div className="flex items-center gap-6">
                    <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-3xl">
                      <HistoryIcon size={32} />
                    </div>
                    <div>
                      <h2 className="text-3xl font-black text-white tracking-tight">
                        {t('admin.content_history.title', { nickname: contentHistory?.nickname || '' })}
                      </h2>
                      <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-1">
                        {t('admin.moderation_explorer', 'Moderation Explorer')}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsHistoryModalOpen(false)} 
                    className="p-3 bg-white/5 hover:bg-white/10 rounded-full transition-all text-slate-400 hover:text-white border border-white/5"
                  >
                    <X size={24} />
                  </button>
                </header>

                {historyLoading ? (
                  <div className="py-24 text-center space-y-4">
                    <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mx-auto" />
                    <p className="text-slate-500 uppercase font-black tracking-widest">
                      {t('common.loading')}
                    </p>
                  </div>
                ) : contentHistory && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    {/* Posts List */}
                    <div className="space-y-6">
                      <h3 className="flex items-center gap-2 text-xl font-black text-white px-2">
                        <FileText size={20} className="text-blue-400" /> Posts ({contentHistory.total_posts})
                      </h3>
                      <div className="space-y-4 h-[500px] overflow-y-auto pr-4 custom-scrollbar">
                        {contentHistory.posts.length === 0 ? (
                          <p className="text-slate-500 italic p-10 text-center">
                            {t('admin.content_history.no_posts')}
                          </p>
                        ) : (
                          contentHistory.posts.map((p: AdminContentPost) => (
                            <div 
                              key={p.id} 
                              className="p-6 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all"
                            >
                              <div className="flex justify-between items-start mb-3">
                                <span className="text-[10px] font-mono text-slate-600 italic">ID: #{p.id}</span>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                                  p.sentiment === 'Positive' ? 'bg-emerald-500/10 text-emerald-400' : 
                                  p.sentiment === 'Negative' ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-500/10 text-slate-400'
                                }`}>
                                  {p.sentiment}
                                </span>
                              </div>
                              <p className="text-sm text-slate-200 leading-relaxed mb-4">{p.content}</p>
                              <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 border-t border-white/5 pt-3">
                                <span>{new Date(p.created_at).toLocaleString()}</span>
                                <span 
                                  className="uppercase text-indigo-400 hover:text-indigo-300 font-black cursor-pointer transition-colors" 
                                  onClick={() => onModerate('post', p.id.toString())}
                                >
                                  {t('admin.content.moderate', 'Moderate')}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Comments List */}
                    <div className="space-y-6">
                      <h3 className="flex items-center gap-2 text-xl font-black text-white px-2">
                        <MessageSquare size={20} className="text-amber-400" /> Comments ({contentHistory.total_comments})
                      </h3>
                      <div className="space-y-4 h-[500px] overflow-y-auto pr-4 custom-scrollbar">
                        {contentHistory.comments.length === 0 ? (
                          <p className="text-slate-500 italic p-10 text-center">
                            {t('admin.content_history.no_comments')}
                          </p>
                        ) : (
                          contentHistory.comments.map((c: AdminContentComment) => (
                            <div 
                              key={c.id} 
                              className="p-6 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all"
                            >
                              <div className="flex justify-between items-start mb-3">
                                <span className="text-[10px] font-mono text-slate-600 italic">ID: #{c.id}</span>
                                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-tighter">
                                  on post #{c.post_id}
                                </span>
                              </div>
                              <p className="text-sm text-slate-200 leading-relaxed mb-4">{c.content}</p>
                              <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 border-t border-white/5 pt-3">
                                <span>{new Date(c.created_at).toLocaleString()}</span>
                                <span 
                                  className="uppercase text-indigo-400 hover:text-indigo-300 font-black cursor-pointer transition-colors" 
                                  onClick={() => onModerate('comment', c.id.toString())}
                                >
                                  {t('admin.content.moderate', 'Moderate')}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AdminModals;
