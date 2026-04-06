import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Radio, Send, AlertTriangle, Loader2 } from 'lucide-react';

interface AdminBroadcastProps {
  broadcast: { title: string; message: string };
  setBroadcast: (val: { title: string; message: string }) => void;
  sendingBroadcast: boolean;
  onSendBroadcast: (e: React.FormEvent) => void;
}

const AdminBroadcast: React.FC<AdminBroadcastProps> = ({
  broadcast,
  setBroadcast,
  sendingBroadcast,
  onSendBroadcast
}) => {
  const { t } = useTranslation();

  return (
    <motion.div 
      key="broadcast" 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      className="max-w-4xl mx-auto"
    >
      <div className="glass-morphism rounded-[3rem] p-10 md:p-14 relative overflow-hidden border border-white/5">
        <div className="absolute top-0 right-0 p-10 opacity-5">
          <Radio size={200} className="text-purple-500" />
        </div>

        <div className="relative z-10 space-y-10">
          <div className="flex items-center gap-6">
            <div className="p-4 bg-purple-600 text-white rounded-[1.5rem] glow-purple">
              <Radio size={32} />
            </div>
            <div>
              <h2 className="text-3xl font-black text-white tracking-tight">
                {t('admin.broadcast.title')}
              </h2>
              <p className="text-slate-400 font-medium">
                {t('admin.broadcast.success').split('.')[0] + '...'}
              </p>
            </div>
          </div>

          <form onSubmit={onSendBroadcast} className="space-y-8">
            <div className="space-y-3">
              <div className="flex justify-between items-center ml-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                  {t('admin.broadcast.label_title')}
                </label>
                <span 
                  className={`text-[10px] font-bold ${
                    broadcast.title.length > 190 ? 'text-rose-500' : 'text-slate-600'
                  }`}
                >
                  {broadcast.title.length} / 200
                </span>
              </div>
              <input 
                value={broadcast.title}
                onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })}
                placeholder={t('admin.broadcast.placeholder_title')}
                maxLength={200}
                className="w-full px-6 py-5 bg-white/5 border border-white/10 rounded-2xl text-white text-xl font-bold focus:ring-2 focus:ring-purple-500 outline-none transition-all placeholder:text-slate-700"
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center ml-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                  {t('admin.broadcast.label_message')}
                </label>
                <span 
                  className={`text-[10px] font-bold ${
                    broadcast.message.length > 1900 ? 'text-rose-500' : 'text-slate-600'
                  }`}
                >
                  {broadcast.message.length} / 2000
                </span>
              </div>
              <textarea 
                value={broadcast.message}
                onChange={(e) => setBroadcast({ ...broadcast, message: e.target.value })}
                placeholder={t('admin.broadcast.placeholder_message')}
                rows={6}
                maxLength={2000}
                className="w-full px-6 py-5 bg-white/5 border border-white/10 rounded-2xl text-white font-medium focus:ring-2 focus:ring-purple-500 outline-none transition-all placeholder:text-slate-700 resize-none"
              />
            </div>

            <div className="p-6 bg-blue-500/10 border border-blue-500/10 rounded-[1.5rem] flex items-start gap-4">
              <AlertTriangle className="text-amber-500 shrink-0 mt-1" size={20} />
              <p className="text-sm text-slate-400 leading-relaxed font-medium break-words overflow-hidden">
                {t('admin.broadcast.warning')}
              </p>
            </div>

            <button 
              type="submit"
              disabled={sendingBroadcast || !broadcast.title || !broadcast.message}
              className="w-full py-6 rounded-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:via-purple-500 hover:to-pink-500 text-white text-lg font-black tracking-widest uppercase transition-all shadow-2xl shadow-purple-500/30 flex items-center justify-center gap-4 group disabled:opacity-50 disabled:grayscale"
            >
              {sendingBroadcast ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Send className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" size={24} />
              )}
              {t('admin.broadcast.send')}
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  );
};

export default AdminBroadcast;
