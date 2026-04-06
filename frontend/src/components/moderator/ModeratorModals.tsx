import React from 'react';
import { useTranslation } from 'react-i18next';
import { X, History as HistoryIcon, Loader2, FileText, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ContentHistory } from '../../types/admin';

interface ModeratorModalsProps {
  isHistoryModalOpen: boolean;
  setIsHistoryModalOpen: (isOpen: boolean) => void;
  historyLoading: boolean;
  contentHistory: ContentHistory | null;
  onModerate: (type: 'post' | 'comment', id: string) => void;
}

const ModeratorModals: React.FC<ModeratorModalsProps> = ({
  isHistoryModalOpen,
  setIsHistoryModalOpen,
  historyLoading,
  contentHistory,
  onModerate
}) => {
  const { t } = useTranslation();

  return (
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
                  <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-3xl shadow-[0_0_20px_rgba(16,185,129,0.3)] border border-emerald-500/20">
                    <HistoryIcon size={32} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-white tracking-tight">{t('admin.content_history.title', { nickname: contentHistory?.nickname || '' })}</h2>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-1">{t('admin.moderation_explorer', 'Moderation Explorer')}</p>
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
                  <Loader2 className="w-12 h-12 animate-spin text-emerald-500 mx-auto" />
                  <p className="text-slate-500 uppercase font-black tracking-widest">{t('common.loading')}</p>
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
                        <p className="text-slate-500 italic p-10 text-center">{t('admin.content_history.no_posts', 'Gönderi bulunamadı.')}</p>
                      ) : contentHistory.posts.map((p: any) => (
                        <div key={p.id} className="p-6 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
                          <div className="flex justify-between items-start mb-3">
                            <span className="text-[10px] font-mono text-slate-600 italic">ID: #{p.id}</span>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${p.sentiment === 'Positive' ? 'bg-emerald-500/10 text-emerald-400' : p.sentiment === 'Negative' ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-500/10 text-slate-400'}`}>
                              {p.sentiment}
                            </span>
                          </div>
                          <p className="text-sm text-slate-200 leading-relaxed mb-4">{p.content}</p>
                          <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 border-t border-white/5 pt-3">
                            <span>{new Date(p.created_at).toLocaleString()}</span>
                            <span
                              className="uppercase text-emerald-500 hover:underline cursor-pointer"
                              onClick={() => onModerate('post', p.id.toString())}
                            >
                              {t('admin.content.moderate', 'Moderate')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Comments List */}
                  <div className="space-y-6">
                    <h3 className="flex items-center gap-2 text-xl font-black text-white px-2">
                      <MessageSquare size={20} className="text-amber-400" /> Comments ({contentHistory.total_comments})
                    </h3>
                    <div className="space-y-4 h-[500px] overflow-y-auto pr-4 custom-scrollbar">
                      {contentHistory.comments.length === 0 ? (
                        <p className="text-slate-500 italic p-10 text-center">{t('admin.content_history.no_comments', 'Yorum bulunamadı.')}</p>
                      ) : contentHistory.comments.map((c: any) => (
                        <div key={c.id} className="p-6 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
                          <div className="flex justify-between items-start mb-3">
                            <span className="text-[10px] font-mono text-slate-600 italic">ID: #{c.id}</span>
                            <span className="text-[9px] font-black text-emerald-400 uppercase tracking-tighter">on post #{c.post_id}</span>
                          </div>
                          <p className="text-sm text-slate-200 leading-relaxed mb-4">{c.content}</p>
                          <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 border-t border-white/5 pt-3">
                            <span>{new Date(c.created_at).toLocaleString()}</span>
                            <span
                              className="uppercase text-emerald-500 hover:underline cursor-pointer"
                              onClick={() => onModerate('comment', c.id.toString())}
                            >
                              {t('admin.content.moderate', 'Moderate')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ModeratorModals;
