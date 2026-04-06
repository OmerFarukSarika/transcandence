import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Activity, ShieldCheck } from 'lucide-react';
import type { AdminLog } from '../../types/admin';

interface AdminLogsProps {
  logs: AdminLog[];
}

const AdminLogs: React.FC<AdminLogsProps> = ({ logs }) => {
  const { t } = useTranslation();

  return (
    <motion.div 
      key="logs" 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      className="space-y-6"
    >
      <div className="glass-morphism rounded-[2.5rem] p-8 border border-white/5">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl glow-indigo">
            <Activity size={24} />
          </div>
          <h2 className="text-2xl font-black text-white">{t('admin.logs.title')}</h2>
        </div>

        <div className="space-y-3">
          {logs.length === 0 ? (
            <div className="p-20 text-center text-slate-500 italic uppercase tracking-widest text-sm">
              {t('admin.logs.no_logs')}
            </div>
          ) : (
            logs.map((log) => (
              <div 
                key={log.id} 
                className="flex items-start gap-6 p-6 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 hover:bg-white/[0.07] transition-all group"
              >
                <div className="shrink-0 p-2 text-indigo-400 opacity-40 group-hover:opacity-100 transition-opacity">
                  <ShieldCheck size={20} />
                </div>
                <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                  <div className="col-span-1">
                    <span className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                      {t('admin.logs.table_admin')}
                    </span>
                    <span className="text-white font-bold truncate">@{log.admin_nickname}</span>
                  </div>
                  <div className="col-span-1">
                    <span className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                      {t('admin.logs.table_action')}
                    </span>
                    <span 
                      className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-tighter ${
                        log.action.includes('delete') ? 'bg-rose-500/10 text-rose-400' : 'bg-blue-500/10 text-blue-400'
                      }`}
                    >
                      {log.action.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="col-span-1">
                    <span className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                      {t('admin.logs.table_target')}
                    </span>
                    <span className="text-slate-300 font-medium truncate">{log.target}</span>
                  </div>
                  <div className="col-span-1 text-right">
                    <span className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                      {t('admin.logs.table_date')}
                    </span>
                    <span className="text-slate-500 text-xs font-mono">
                      {new Date(log.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                  </div>
                  <div className="col-span-full pt-3 mt-3 border-t border-white/5 text-sm text-slate-400 break-words overflow-hidden">
                    <span className="text-[10px] font-black uppercase text-slate-600 mr-2">
                      {t('admin.logs.table_details')}:
                    </span>
                    {log.details}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default AdminLogs;
