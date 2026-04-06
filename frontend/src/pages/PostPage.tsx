import { useParams, useNavigate } from 'react-router-dom'
import SidebarLayout from '../components/common/SidebarLayout'
import PostCard from '../components/post/PostCard'
import SkeletonPostCard from '../components/post/SkeletonPostCard'
import CommentSection from '../components/post/CommentSection'

// Hooks & Components
import { usePostDetail } from '../hooks/usePostDetail'
import PostHeader from '../components/post/PostHeader'
import LikersModal from '../components/post/LikersModal'

export default function PostPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const {
    post,
    loading,
    liveLikeCount,
    handleLikeCountChange,
    showLikersModal,
    likers,
    likersLoading,
    openLikersModal,
    closeLikersModal
  } = usePostDetail({ id })

  if (loading) {
    return (
      <SidebarLayout>
        <PostHeader />
        <SkeletonPostCard />
        <SkeletonPostCard />
      </SidebarLayout>
    )
  }

  if (!post) {
    return (
      <SidebarLayout>
        <PostHeader />
        <div className="py-16 text-center text-slate-400">Gönderi bulunamadı.</div>
      </SidebarLayout>
    )
  }

  return (
    <SidebarLayout>
      <PostHeader />

      {/* Ana Gönderi */}
      <div className="pointer-events-auto bg-[var(--color-surface-dark)]/80">
        <PostCard
          post={post}
          onDelete={() => navigate('/feed', { replace: true })}
          onLikeCountChange={handleLikeCountChange}
        />
      </div>

      {/* Like özet satırı — sadece like varsa göster */}
      {liveLikeCount > 0 && (
        <button
          onClick={openLikersModal}
          className="w-full flex items-center gap-2 border-b border-[var(--color-border-glow)] px-4 py-3 sm:px-6 text-slate-400 hover:bg-[var(--color-surface-hover)]/20 transition-colors text-sm"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/20 text-rose-400 text-xs">♥</span>
          <span>
            <span className="font-semibold text-white">{liveLikeCount.toLocaleString('tr-TR')}</span>
            {' '}beğeni
          </span>
          <span className="ml-auto text-xs text-slate-500">Kimlerin beğendiğini gör →</span>
        </button>
      )}

      {/* Yorum Alanı */}
      <CommentSection postId={post.id} postContent={post.content} />

      {/* "Kim Beğendi" Modal */}
      <LikersModal
        isOpen={showLikersModal}
        onClose={closeLikersModal}
        likers={likers}
        loading={likersLoading}
        count={liveLikeCount}
      />
    </SidebarLayout>
  )
}
