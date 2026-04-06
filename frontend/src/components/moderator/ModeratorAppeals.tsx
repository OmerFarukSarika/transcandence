import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { getMediaUrl } from '../../lib/api';
import type { Appeal } from '../../types/admin';

interface ModeratorAppealsProps {
  appeals: Appeal[];
  onResolveAppeal: (nickname: string, action: 'accept' | 'reject') => void;
}

const ModeratorAppeals: React.FC<ModeratorAppealsProps> = ({ appeals, onResolveAppeal }) => {
  const { t } = useTranslation();

  return (
    <motion.div
      key="appeals"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20, transition: { duration: 0.1 } }}
      className="grid grid-cols-1 lg:grid-cols-2 gap-8"
    >
      {appeals.length === 0 ? (
        <div className="col-span-full py-24 text-center glass-morphism rounded-[2.5rem]">
          <CheckCircle2 className="w-20 h-20 text-slate-700/50 mx-auto mb-6" />
          <p className="text-slate-500 font-bold uppercase tracking-[0.2em]">{t('admin.appeals.no_appeals', 'Bekleyen İtiraz Yok')}</p>
        </div>
      ) : appeals.map((appeal) => (
        <div key={appeal.id} className="glass-morphism rounded-[2.5rem] p-8 flex flex-col gap-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <ShieldAlert size={80} className="text-emerald-500" />
          </div>
          <div className="flex items-center gap-4 relative z-10">
            <img src={getMediaUrl(appeal.avatar_url)} className="w-16 h-16 rounded-3xl border border-white/10 object-cover" alt="" />
            <div className="flex-1 min-w-0">
              <div className="text-xl font-black text-white tracking-tight truncate">{appeal.username}</div>
              <div className="text-slate-500 font-bold text-sm">@{appeal.nickname}</div>
            </div>
            <div className="text-[10px] font-black uppercase text-slate-500 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
              {new Date(appeal.created_at).toLocaleDateString()}
            </div>
          </div>

          <div className="p-6 bg-white/5 rounded-2xl border border-white/5 text-slate-300 font-medium italic leading-relaxed text-sm">
            "{appeal.ban_appeal_text}"
          </div>

          <div className="flex gap-4">
            <button onClick={() => onResolveAppeal(appeal.nickname, 'accept')} className="flex-1 flex items-center justify-center gap-3 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl transition-all font-black text-xs uppercase tracking-widest shadow-lg shadow-emerald-500/20">
              <CheckCircle2 size={18} /> {t('admin.appeals.accept', 'Kabul Et')}
            </button>
            <button onClick={() => onResolveAppeal(appeal.nickname, 'reject')} className="flex-1 flex items-center justify-center gap-3 py-4 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl transition-all font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-500/20">
              <XCircle size={18} /> {t('admin.appeals.reject', 'Reddet')}
            </button>
          </div>
        </div>
      ))}
    </motion.div>
  );
};

export default ModeratorAppeals;
