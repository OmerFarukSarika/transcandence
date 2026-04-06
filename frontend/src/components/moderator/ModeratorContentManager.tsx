import React from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, MessageSquare, Trash2, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface ModeratorContentManagerProps {
  contentId: { post: string; comment: string };
  setContentId: (contentId: { post: string; comment: string }) => void;
  onDeletePost: (e: React.FormEvent) => void;
  onDeleteComment: (e: React.FormEvent) => void;
  contentDeleting: { post: boolean; comment: boolean };
}

const ModeratorContentManager: React.FC<ModeratorContentManagerProps> = ({
  contentId,
  setContentId,
  onDeletePost,
  onDeleteComment,
  contentDeleting
}) => {
  const { t } = useTranslation();

  return (
    <motion.div
      key="content"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20, transition: { duration: 0.1 } }}
      className="grid grid-cols-1 md:grid-cols-2 gap-8"
    >
      <div className="glass-morphism p-10 rounded-[2.5rem] space-y-8">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20">
            <FileText size={24} />
          </div>
          <h3 className="text-xl font-black text-white">{t('feed.post_label', 'Gönderi')} {t('common.delete', 'Sil')}</h3>
        </div>
        <form onSubmit={onDeletePost} className="space-y-6">
          <div className="space-y-3">
            <label className="text-[10px] font-black uppercase text-slate-500 ml-2">{t('admin.content.post_id_placeholder', 'Gönderi ID')}</label>
            <input
              type="number"
              value={contentId.post}
              onChange={(e) => setContentId({ ...contentId, post: e.target.value })}
              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-bold outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="ID..."
            />
          </div>
          <button
            type="submit"
            disabled={!contentId.post || contentDeleting.post}
            className="w-full py-4 rounded-2xl bg-rose-600/10 text-rose-500 border border-rose-500/20 font-black uppercase tracking-widest hover:bg-rose-600/20 transition-all disabled:opacity-20 flex items-center justify-center gap-3"
          >
            {contentDeleting.post ? <Loader2 className="animate-spin" /> : <Trash2 size={20} />}
            {t('admin.content.delete_post', 'Gönderiyi Sil')}
          </button>
        </form>
      </div>

      <div className="glass-morphism p-10 rounded-[2.5rem] space-y-8">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
            <MessageSquare size={24} />
          </div>
          <h3 className="text-xl font-black text-white">{t('common.comments', 'Yorumlar')} {t('common.delete', 'Sil')}</h3>
        </div>
        <form onSubmit={onDeleteComment} className="space-y-6">
          <div className="space-y-3">
            <label className="text-[10px] font-black uppercase text-slate-500 ml-2">{t('admin.content.comment_id_placeholder', 'Yorum ID')}</label>
            <input
              type="number"
              value={contentId.comment}
              onChange={(e) => setContentId({ ...contentId, comment: e.target.value })}
              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-bold outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="ID..."
            />
          </div>
          <button
            type="submit"
            disabled={!contentId.comment || contentDeleting.comment}
            className="w-full py-4 rounded-2xl bg-rose-600/10 text-rose-500 border border-rose-500/20 font-black uppercase tracking-widest hover:bg-rose-600/20 transition-all disabled:opacity-20 flex items-center justify-center gap-3"
          >
            {contentDeleting.comment ? <Loader2 className="animate-spin" /> : <Trash2 size={20} />}
            {t('admin.content.delete_comment', 'Yorumu Sil')}
          </button>
        </form>
      </div>
    </motion.div>
  );
};

export default ModeratorContentManager;
