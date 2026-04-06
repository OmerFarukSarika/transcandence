import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Loader2,
  ShieldHalf
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  getPendingAppeals,
  resolveBanAppeal,
  adminDeletePost,
  adminDeleteComment,
  api
} from '../lib/api';
import SidebarLayout from '../components/common/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmModal from '../components/common/ConfirmModal';
import ModeratorUserList from '../components/moderator/ModeratorUserList';
import ModeratorAppeals from '../components/moderator/ModeratorAppeals';
import ModeratorContentManager from '../components/moderator/ModeratorContentManager';
import ModeratorModals from '../components/moderator/ModeratorModals';
import type { UserListItem, Appeal, ContentHistory } from '../types/admin';

const ModeratorPage: React.FC = () => {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'appeals' | 'content'>('users');

  // State
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [userLoading, setUserLoading] = useState(false);
  const [contentId, setContentId] = useState({ post: '', comment: '' });
  const [contentDeleting, setContentDeleting] = useState({ post: false, comment: false });

  // Modals & Details
  const [contentHistory, setContentHistory] = useState<ContentHistory | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  // UI state
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Custom Confirm Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    onConfirm: (value?: string) => void | Promise<void>;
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
      const [appealsData] = await Promise.all([
        getPendingAppeals()
      ]);
      setAppeals(appealsData);

      const { data } = await api.get('/users/admin/list?limit=50');
      setUsers(data.users || data);
    } catch (error) {
      toast.error(t('common.error'));
    } finally {
      setLoading(false);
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

  const onToggleBan = (nickname: string) => {
    setConfirmModal({
      isOpen: true,
      title: t('admin.users.action_ban'),
      message: t('admin.users.banned_target_user') + ': @' + nickname,
      showInput: true,
      inputValue: '',
      inputPlaceholder: t('admin.users.ban_reason_placeholder'),
      variant: 'warning',
      confirmText: t('admin.users.action_ban'),
      onConfirm: async (reason: string | undefined) => {
        setConfirmModal(prev => ({ ...prev, isLoading: true }));
        try {
          const finalReason = reason || "Moderatör kararı";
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
      toast.success(t('admin.appeals.resolve_success', 'İtiraz sonuçlandırıldı'));
      setAppeals(appeals.filter(a => a.nickname !== nickname));
    } catch (error) {
      toast.error(t('common.error'));
    }
  };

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

  if (loading) {
    return (
      <SidebarLayout rightPanel={null}>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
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
              <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)] border border-emerald-500/20">
                <ShieldHalf size={32} />
              </div>
              <h1 className="text-4xl font-black text-white tracking-tight text-gradient-white">
                {t('common.moderator', 'Moderasyon Paneli')}
              </h1>
            </div>
            <p className="text-slate-400 text-lg">Topluluğun düzenini ve güvenliğini sağla.</p>
          </motion.div>

          <div className="flex flex-wrap gap-2 p-1.5 bg-[var(--color-surface-dark)]/50 rounded-2xl border border-white/5 backdrop-blur-md overflow-x-auto max-w-full">
            {(['users', 'appeals', 'content'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${activeTab === tab
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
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
            {activeTab === 'users' && (
              <ModeratorUserList
                users={users}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                handleSearch={handleSearch}
                userLoading={userLoading}
                onToggleBan={onToggleBan}
                openMenuId={openMenuId}
                setOpenMenuId={setOpenMenuId}
              />
            )}
            {activeTab === 'appeals' && (
              <ModeratorAppeals
                appeals={appeals}
                onResolveAppeal={onResolveAppeal}
              />
            )}
            {activeTab === 'content' && (
              <ModeratorContentManager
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
        <ModeratorModals
          isHistoryModalOpen={isHistoryModalOpen}
          setIsHistoryModalOpen={setIsHistoryModalOpen}
          historyLoading={historyLoading}
          contentHistory={contentHistory}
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

      <style>{`
        .text-gradient-white {
          background-image: linear-gradient(to right, #ffffff, #94a3b8);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }
      `}</style>
    </SidebarLayout>
  );
};

export default ModeratorPage;
