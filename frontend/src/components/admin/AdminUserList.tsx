import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Filter, 
  ShieldAlert, 
  CheckCircle2, 
  BarChart2, 
  MoreVertical, 
  Ban, 
  Trash2, 
  X,
  Loader2
} from 'lucide-react';
import { getMediaUrl } from '../../lib/api';
import type { UserListItem } from '../../types/admin';
import type { AuthUser } from '../../types/user';

interface AdminUserListProps {
  users: UserListItem[];
  currentUser: AuthUser | null;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  handleSearch: (e: React.FormEvent) => void;
  userLoading: boolean;
  onChangeRole: (nickname: string, newRole: string) => void;
  onToggleBan: (nickname: string, isBanned: boolean) => void;
  onDeleteUser: (id: number, nickname: string) => void;
  fetchUserAnalytics: (nickname: string) => void;
  openMenuId: number | null;
  setOpenMenuId: (id: number | null) => void;
}

const AdminUserList: React.FC<AdminUserListProps> = ({
  users,
  currentUser,
  searchQuery,
  setSearchQuery,
  handleSearch,
  userLoading,
  onChangeRole,
  onToggleBan,
  onDeleteUser,
  fetchUserAnalytics,
  openMenuId,
  setOpenMenuId
}) => {
  const { t } = useTranslation();

  return (
    <motion.div 
      key="users" 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      className="glass-morphism rounded-[3rem] overflow-hidden border border-white/5"
    >
      <div className="p-8 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <form onSubmit={handleSearch} className="relative w-full md:max-w-xl">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder={t('admin.users.search_placeholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-14 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-500"
          />
        </form>
        <div className="flex items-center gap-3 px-6 py-2 rounded-full bg-blue-500/10 text-blue-400 text-sm font-bold uppercase tracking-widest border border-blue-500/10">
          <Filter size={14} />
          <span>{users.length} {t('admin.tabs.users')}</span>
        </div>
      </div>

      <div className="overflow-x-auto min-h-[400px]">
        <table className="w-full text-left">
          <thead className="bg-white/5 text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">
            <tr>
              <th className="px-8 py-6">{t('admin.users.table_user')}</th>
              <th className="px-8 py-6">{t('admin.users.table_role')}</th>
              <th className="px-8 py-6">{t('admin.users.table_status')}</th>
              <th className="px-8 py-6 text-right">{t('admin.users.table_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-white/[0.03] transition-colors group relative">
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <img 
                      src={getMediaUrl(u.avatar_url)} 
                      alt="" 
                      className="w-12 h-12 rounded-full border border-white/10 bg-slate-800 object-cover" 
                    />
                    <div>
                      <div className="text-white font-black tracking-tight">{u.username}</div>
                      <div className="text-slate-500 text-sm font-medium">@{u.nickname}</div>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <select
                    value={u.role}
                    onChange={(e) => onChangeRole(u.nickname, e.target.value)}
                    disabled={u.id === currentUser?.id}
                    className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-xs font-bold text-slate-300 outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-30 cursor-pointer hover:bg-white/10 transition-all uppercase tracking-wider"
                  >
                    <option value="user">{t('admin.users.role_user')}</option>
                    <option value="moderator">{t('admin.users.role_moderator')}</option>
                    <option value="admin">{t('admin.users.role_admin')}</option>
                  </select>
                </td>
                <td className="px-8 py-6">
                  {u.is_banned ? (
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest bg-rose-500/10 text-rose-400 border border-rose-500/10">
                      <ShieldAlert size={12} /> {t('admin.users.status_banned')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                      <CheckCircle2 size={12} /> {t('admin.users.status_active')}
                    </span>
                  )}
                </td>
                <td className="px-8 py-6 text-right relative">
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => fetchUserAnalytics(u.nickname)} 
                      className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 transition-all border border-indigo-500/10 hover:glow-indigo" 
                      title={t('admin.users.god_mode_title')}
                    >
                      <BarChart2 size={18} />
                    </button>
                    <div className="flex items-center gap-1.5 min-w-max">
                      <AnimatePresence mode="popLayout">
                        {openMenuId === u.id ? (
                          <motion.div 
                            key="menu"
                            initial={{ opacity: 0, x: 20, scale: 0.9 }} 
                            animate={{ opacity: 1, x: 0, scale: 1 }} 
                            exit={{ opacity: 0, x: 20, scale: 0.9 }}
                            className="flex items-center gap-1.5 p-1 bg-white/5 border border-white/10 rounded-xl backdrop-blur-xl"
                          >
                            <button 
                              onClick={() => onToggleBan(u.nickname, u.is_banned)} 
                              disabled={u.role === 'admin'}
                              className={`p-2 rounded-lg transition-all disabled:opacity-30 ${u.is_banned ? 'text-emerald-400 hover:bg-emerald-400/10' : 'text-amber-400 hover:bg-amber-400/10'}`}
                              title={u.is_banned ? t('admin.users.action_unban') : t('admin.users.action_ban')}
                            >
                              <Ban size={16} />
                            </button>
                            <button 
                              onClick={() => onDeleteUser(u.id, u.nickname)} 
                              disabled={u.id === currentUser?.id || u.role === 'admin'}
                              className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-all disabled:opacity-30"
                              title={t('admin.users.action_delete')}
                            >
                              <Trash2 size={16} />
                            </button>
                            <div className="w-[1px] h-4 bg-white/10 mx-1" />
                            <button 
                              onClick={() => setOpenMenuId(null)}
                              className="p-2 rounded-lg text-slate-500 hover:text-white"
                            >
                              <X size={16} />
                            </button>
                          </motion.div>
                        ) : (
                          <motion.button 
                            key="trigger"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            onClick={() => setOpenMenuId(u.id)}
                            className="p-2.5 rounded-xl bg-white/5 text-slate-400 border border-white/5 hover:bg-white/10 hover:text-white transition-all shadow-sm"
                          >
                            <MoreVertical size={18} />
                          </motion.button>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {userLoading && (
          <div className="p-20 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto" />
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default AdminUserList;
