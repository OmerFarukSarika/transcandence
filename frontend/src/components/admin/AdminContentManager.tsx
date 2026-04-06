import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { FileText, MessageSquare, Trash2, Loader2 } from 'lucide-react';

interface AdminContentManagerProps {
  contentId: { post: string; comment: string };
  setContentId: (val: { post: string; comment: string }) => void;
  onDeletePost: (e: React.FormEvent) => void;
  onDeleteComment: (e: React.FormEvent) => void;
  contentDeleting: { post: boolean; comment: boolean };
}

const AdminContentManager: React.FC<AdminContentManagerProps> = ({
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
      className="grid grid-cols-1 md:grid-cols-2 gap-8"
    >
      <div className="glass-morphism p-10 rounded-[3rem] space-y-8 border border-white/5 hover:glow-purple transition-all group">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-purple-500/10 text-purple-400 rounded-2xl">
            <FileText size={24} />
          </div>
          <h3 className="text-xl font-black text-white">
            {t('feed.post_label')} {t('common.delete')}
          </h3>
        </div>
        <form onSubmit={onDeletePost} className="space-y-6">
          <div className="space-y-3">
            <label className="text-[10px] font-black uppercase text-slate-500 ml-2">
              {t('admin.content.post_id_placeholder')}
            </label>
            <input 
              type="number" 
              value={contentId.post} 
              onChange={(e) => setContentId({ ...contentId, post: e.target.value })} 
              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-bold outline-none focus:ring-2 focus:ring-indigo-500" 
              placeholder="ID..." 
            />
          </div>
          <button 
            type="submit" 
            disabled={!contentId.post || contentDeleting.post} 
            className="w-full py-4 rounded-2xl bg-rose-600/10 text-rose-500 border border-rose-500/20 font-black uppercase tracking-widest hover:bg-rose-600/20 transition-all disabled:opacity-20 flex items-center justify-center gap-3"
          >
            {contentDeleting.post ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Trash2 size={20} />
            )}
            {t('admin.content.delete_post')}
          </button>
        </form>
      </div>
      
      <div className="glass-morphism p-10 rounded-[3rem] space-y-8 border border-white/5 hover:glow-indigo transition-all group">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl">
            <MessageSquare size={24} />
          </div>
          <h3 className="text-xl font-black text-white">
            {t('common.comments')} {t('common.delete')}
          </h3>
        </div>
        <form onSubmit={onDeleteComment} className="space-y-6">
          <div className="space-y-3">
            <label className="text-[10px] font-black uppercase text-slate-500 ml-2">
              {t('admin.content.comment_id_placeholder')}
            </label>
            <input 
              type="number" 
              value={contentId.comment} 
              onChange={(e) => setContentId({ ...contentId, comment: e.target.value })} 
              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-bold outline-none focus:ring-2 focus:ring-indigo-500" 
              placeholder="ID..." 
            />
          </div>
          <button 
            type="submit" 
            disabled={!contentId.comment || contentDeleting.comment} 
            className="w-full py-4 rounded-2xl bg-rose-600/10 text-rose-500 border border-rose-500/20 font-black uppercase tracking-widest hover:bg-rose-600/20 transition-all disabled:opacity-20 flex items-center justify-center gap-3"
          >
            {contentDeleting.comment ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Trash2 size={20} />
            )}
            {t('admin.content.delete_comment')}
          </button>
        </form>
      </div>
    </motion.div>
  );
};

export default AdminContentManager;
