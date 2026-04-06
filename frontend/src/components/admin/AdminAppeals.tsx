import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { getMediaUrl } from '../../lib/api';
import type { Appeal } from '../../types/admin';

interface AdminAppealsProps {
  appeals: Appeal[];
  onResolveAppeal: (nickname: string, action: 'accept' | 'reject') => void;
}

const AdminAppeals: React.FC<AdminAppealsProps> = ({
  appeals,
  onResolveAppeal
}) => {
  const { t } = useTranslation();

  return (
    <motion.div
      key="appeals"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-1 lg:grid-cols-2 gap-8"
    >
      {appeals.length === 0 ? (
        <div className="col-span-full py-24 text-center glass-morphism rounded-[3rem] border border-white/5 glow-purple">
          <CheckCircle2 className="w-20 h-20 text-purple-500/30 mx-auto mb-6" />
          <p className="text-slate-500 font-bold uppercase tracking-[0.2em]">
            {t('admin.appeals.no_appeals')}
          </p>
        </div>
      ) : (
        appeals.map((appeal) => (
          <div
            key={appeal.id}
            className="glass-morphism rounded-[3rem] p-8 flex flex-col gap-6 relative overflow-hidden group border border-white/5"
          >
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <AlertTriangle size={80} className="text-amber-500" />
            </div>
            <div className="flex items-center gap-4 relative z-10">
              <img
                src={getMediaUrl(appeal.avatar_url)}
                className="w-16 h-16 rounded-3xl border border-white/10 object-cover"
                alt=""
              />
              <div className="flex-1 min-w-0">
                <div className="text-xl font-black text-white tracking-tight truncate">
                  {appeal.username}
                </div>
                <div className="text-slate-500 font-bold text-sm">@{appeal.nickname}</div>
              </div>
              <div className="text-[10px] font-black uppercase text-slate-500 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                {new Date(appeal.created_at).toLocaleDateString()}
              </div>
            </div>

            <div className="p-6 bg-white/5 rounded-2xl border border-white/5 text-slate-300 font-medium italic leading-relaxed text-sm break-words overflow-hidden">
              "{appeal.ban_appeal_text}"
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => onResolveAppeal(appeal.nickname, 'accept')}
                className="flex-1 flex items-center justify-center gap-3 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl transition-all font-black text-xs uppercase tracking-widest shadow-lg shadow-emerald-500/20"
              >
                <CheckCircle2 size={18} /> {t('admin.appeals.accept')}
              </button>
              <button
                onClick={() => onResolveAppeal(appeal.nickname, 'reject')}
                className="flex-1 flex items-center justify-center gap-3 py-4 bg-rose-600 hover:bg-rose-600 text-white rounded-2xl transition-all font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-500/20"
              >
                <XCircle size={18} /> {t('admin.appeals.reject')}
              </button>
            </div>
          </div>
        ))
      )}
    </motion.div>
  );
};

export default AdminAppeals;
