import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Loader2,
  ShieldCheck
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  getAdminStats,
  getPendingAppeals,
  resolveBanAppeal,
  changeUserRole,
  adminDeletePost,
  adminDeleteComment,
  getAdminTargetUserAnalytics,
  getAdminLogs,
  sendBroadcast,
  api
} from '../lib/api';
import SidebarLayout from '../components/common/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmModal from '../components/common/ConfirmModal';
import AdminDashboard from '../components/admin/AdminDashboard';
import AdminUserList from '../components/admin/AdminUserList';
import AdminLogs from '../components/admin/AdminLogs';
import AdminAppeals from '../components/admin/AdminAppeals';
import AdminBroadcast from '../components/admin/AdminBroadcast';
import AdminContentManager from '../components/admin/AdminContentManager';
import AdminModals from '../components/admin/AdminModals';
import type {
  AdminStats,
  UserListItem,
  Appeal,
  AdminLog,
  UserAnalytics
} from '../types/admin';




const AdminPage: React.FC = () => {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'users' | 'appeals' | 'logs' | 'broadcast' | 'content'>('dashboard');

  // State
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [userLoading, setUserLoading] = useState(false);
  const [adminPeriod, setAdminPeriod] = useState<number>(0);
  const [contentId, setContentId] = useState({ post: '', comment: '' });
  const [contentDeleting, setContentDeleting] = useState({ post: false, comment: false });

  // Modals & Details
  const [selectedUserAnalytics, setSelectedUserAnalytics] = useState<UserAnalytics | null>(null);
  const [isAnalyticsModalOpen, setIsAnalyticsModalOpen] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [selectedAnalyticsNickname, setSelectedAnalyticsNickname] = useState<string | null>(null);
  const [selectedUserPeriod, setSelectedUserPeriod] = useState<number>(0);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // Broadcast state
  const [broadcast, setBroadcast] = useState({ title: '', message: '' });
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  // UI state
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Custom Confirm Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    onConfirm: (value?: string) => void | Promise<void>;
    onCancel?: () => void;
    variant: 'danger' | 'info' | 'warning' | 'success';
    showInput?: boolean;
    inputValue?: string;
    inputPlaceholder?: string;
    isLoading?: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => { },
    variant: 'danger',
    inputValue: ''
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [statsData, appealsData] = await Promise.all([
        getAdminStats(adminPeriod),
        getPendingAppeals()
      ]);
      setStats(statsData);
      setAppeals(appealsData);

      const { data } = await api.get('/users/admin/list?limit=50');
      setUsers(data.users || data);
    } catch (error) {
      toast.error(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const updateStats = async () => {
      try {
        const data = await getAdminStats(adminPeriod);
        setStats(data);
      } catch (_e) { }
    }
    if (!loading) updateStats();
  }, [adminPeriod]);

  useEffect(() => {
    if (activeTab === 'logs') {
      fetchLogs();
    }
  }, [activeTab]);

  const fetchLogs = async () => {
    try {
      const data = await getAdminLogs(1, 100);
      setLogs(data.logs);
    } catch (_err) {
      toast.error(t('common.error'));
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserLoading(true);
    try {
      const { data } = await api.get(`/users/admin/list?search=${searchQuery}&limit=100`);
      setUsers(data.users || data);
    } catch (error) {
      toast.error(t('common.error'));
    } finally {
      setUserLoading(false);
    }
  };

  const onToggleBan = (nickname: string, isBanned: boolean) => {
    setConfirmModal({
      isOpen: true,
      title: isBanned ? t('admin.users.action_unban') : t('admin.users.action_ban'),
      message: isBanned 
        ? t('admin.users.confirm_unban') + ': @' + nickname
        : t('admin.users.banned_target_user') + ': @' + nickname,
      showInput: !isBanned,
      inputValue: '',
      inputPlaceholder: t('admin.users.ban_reason_placeholder'),
      variant: isBanned ? 'success' : 'warning',
      confirmText: isBanned ? t('admin.users.action_unban') : t('admin.users.action_ban'),
      onConfirm: async (reason: string | undefined) => { 
        setConfirmModal(prev => ({ ...prev, isLoading: true }));
        try {
          const finalReason = reason || (isBanned ? "Engel kaldırıldı" : "Yönetici kararı");
          await api.patch(`/users/admin/ban/${nickname}`, { reason: finalReason });
          toast.success(t('admin.appeals.resolve_success'));
          setUsers(users.map(u => u.nickname === nickname ? { ...u, is_banned: !u.is_banned } : u));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (error) {
          toast.error(t('common.error'));
        } finally {
          setConfirmModal(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
    setOpenMenuId(null);
  };

  const onResolveAppeal = async (nickname: string, action: 'accept' | 'reject') => {
    try {
      await resolveBanAppeal(nickname, action);
      toast.success(t('admin.appeals.resolve_success'));
      setAppeals(appeals.filter(a => a.nickname !== nickname));
      const statsData = await getAdminStats();
      setStats(statsData);
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  const onChangeRole = async (nickname: string, newRole: string) => {
    try {
      await changeUserRole(nickname, newRole);
      toast.success(t('admin.users.edit_title'));
      setUsers(users.map(u => u.nickname === nickname ? { ...u, role: newRole as any } : u));
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

  const onDeleteUser = (id: number, nickname: string) => {
    setConfirmModal({
      isOpen: true,
      title: t('admin.users.confirm_delete_title'),
      message: t('admin.users.confirm_delete'),
      variant: 'danger',
      confirmText: t('common.delete'),
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isLoading: true }));
        try {
          await api.delete(`/users/admin/delete/${nickname}`);
          toast.success(t('common.success_message'));
          setUsers(users.filter(u => u.id !== id));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (error) {
          toast.error(t('common.error'));
        } finally {
          setConfirmModal(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
    setOpenMenuId(null);
  };

  const fetchUserAnalytics = async (nickname: string) => {
    setAnalyticsLoading(true);
    setIsAnalyticsModalOpen(true);
    setSelectedAnalyticsNickname(nickname);
    try {
      const data = await getAdminTargetUserAnalytics(nickname, selectedUserPeriod);
      setSelectedUserAnalytics(data);
    } catch (error) {
      toast.error(t('common.error'));
      setIsAnalyticsModalOpen(false);
    } finally {
      setAnalyticsLoading(false);
    }
    setOpenMenuId(null);
  };

  useEffect(() => {
    if (isAnalyticsModalOpen && selectedAnalyticsNickname) {
      fetchUserAnalytics(selectedAnalyticsNickname);
    }
  }, [selectedUserPeriod]);

  const onDeletePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentId.post) return;

    setConfirmModal({
      isOpen: true,
      title: t('admin.content.confirm_delete_post_title'),
      message: t('admin.content.confirm_delete_post'),
      variant: 'danger',
      confirmText: t('common.delete'),
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isLoading: true }));
        try {
          await adminDeletePost(parseInt(contentId.post));
          toast.success(t('admin.content.action_success'));
          setContentId(prev => ({ ...prev, post: '' }));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (error) {
          toast.error(t('common.error'));
        } finally {
          setConfirmModal(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
  };

  const onDeleteComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentId.comment) return;

    setConfirmModal({
      isOpen: true,
      title: t('admin.content.confirm_delete_comment_title'),
      message: t('admin.content.confirm_delete_comment'),
      variant: 'danger',
      confirmText: t('common.delete'),
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isLoading: true }));
        try {
          await adminDeleteComment(parseInt(contentId.comment));
          toast.success(t('admin.content.action_success'));
          setContentId(prev => ({ ...prev, comment: '' }));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (error) {
          toast.error(t('common.error'));
        } finally {
          setConfirmModal(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcast.title || !broadcast.message) return;

    if (broadcast.title.length > 200) {
      toast.error(t('admin.broadcast.err_title_too_long'));
      return;
    }
    if (broadcast.message.length > 2000) {
      toast.error(t('admin.broadcast.err_message_too_long'));
      return;
    }

    setSendingBroadcast(true);
    try {
      await sendBroadcast(broadcast.title, broadcast.message);
      toast.success(t('admin.broadcast.success'));
      setBroadcast({ title: '', message: '' });
    } catch (_err) {
      toast.error(t('common.error'));
    } finally {
      setSendingBroadcast(false);
    }
  };

  if (loading) {
    return (
      <SidebarLayout rightPanel={null}>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse">{t('common.loading')}</p>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout rightPanel={null}>
      <div className="p-4 md:p-8 lg:p-12 w-full mb-20 space-y-12">

        {/* Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-8 border-b border-white/5">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex items-center gap-4 mb-3">
              <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500 glow-blue">
                <ShieldCheck size={32} />
              </div>
              <h1 className="text-4xl font-black text-white tracking-tight text-gradient-white">
                {t('admin.title')}
              </h1>
            </div>
            <p className="text-slate-400 text-lg">{t('admin.subtitle')}</p>
          </motion.div>

          <div className="flex flex-wrap gap-2 p-1.5 bg-[var(--color-surface-dark)]/50 rounded-2xl border border-white/5 backdrop-blur-md overflow-x-auto max-w-full">
            {(['dashboard', 'users', 'appeals', 'logs', 'broadcast', 'content'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${activeTab === tab
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
              >
                {t(`admin.tabs.${tab}`)}
              </button>
            ))}
          </div>
        </header>

        {/* Tab Content Rendering */}
        <div className="min-h-[500px]">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <AdminDashboard
                stats={stats}
                adminPeriod={adminPeriod}
                setAdminPeriod={setAdminPeriod}
              />
            )}            {/* 2. USERS MANAGEMENT */}
            {activeTab === 'users' && (
              <AdminUserList
                users={users}
                currentUser={currentUser}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                handleSearch={handleSearch}
                userLoading={userLoading}
                onChangeRole={onChangeRole}
                onToggleBan={onToggleBan}
                onDeleteUser={onDeleteUser}
                fetchUserAnalytics={fetchUserAnalytics}
                openMenuId={openMenuId}
                setOpenMenuId={setOpenMenuId}
              />
            )}            {/* 3. LOGS EXPLORER */}
            {activeTab === 'logs' && (
              <AdminLogs logs={logs} />
            )}            {/* 4. BROADCAST PUBLISHER */}
            {activeTab === 'broadcast' && (
              <AdminBroadcast
                broadcast={broadcast}
                setBroadcast={setBroadcast}
                sendingBroadcast={sendingBroadcast}
                onSendBroadcast={handleSendBroadcast}
              />
            )}            {/* 5. APPEALS */}
            {activeTab === 'appeals' && (
              <AdminAppeals
                appeals={appeals}
                onResolveAppeal={onResolveAppeal}
              />
            )}

            {/* 6. CONTENT MANAGEMENT */}
            {activeTab === 'content' && (
              <AdminContentManager
                contentId={contentId}
                setContentId={setContentId}
                onDeletePost={onDeletePost}
                onDeleteComment={onDeleteComment}
                contentDeleting={contentDeleting}
              />
            )}

          </AnimatePresence>
        </div>

        {/* MODALS */}
        <AdminModals
          isAnalyticsModalOpen={isAnalyticsModalOpen}
          setIsAnalyticsModalOpen={setIsAnalyticsModalOpen}
          selectedAnalyticsNickname={selectedAnalyticsNickname}
          selectedUserPeriod={selectedUserPeriod}
          setSelectedUserPeriod={setSelectedUserPeriod}
          analyticsLoading={analyticsLoading}
          selectedUserAnalytics={selectedUserAnalytics}
          isHistoryModalOpen={isHistoryModalOpen}
          setIsHistoryModalOpen={setIsHistoryModalOpen}
          historyLoading={false}
          contentHistory={null}
          onModerate={(type, id) => {
            if (type === 'post') setContentId({ ...contentId, post: id });
            else setContentId({ ...contentId, comment: id });
            setActiveTab('content');
            setIsHistoryModalOpen(false);
          }}
        />

        {/* CUSTOM CONFIRM MODAL */}
        <ConfirmModal
          isOpen={confirmModal.isOpen}
          title={confirmModal.title}
          message={confirmModal.message}
          confirmText={confirmModal.confirmText}
          onConfirm={confirmModal.onConfirm}
          onValueChange={(v) => setConfirmModal(prev => ({ ...prev, inputValue: v }))}
          onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
          variant={confirmModal.variant}
          showInput={confirmModal.showInput}
          inputValue={confirmModal.inputValue}
          inputPlaceholder={confirmModal.inputPlaceholder}
          isLoading={confirmModal.isLoading}
        />

      </div>
    </SidebarLayout>
  );
};

export default AdminPage;
