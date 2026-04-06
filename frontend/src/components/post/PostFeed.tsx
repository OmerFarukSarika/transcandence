import type { Post } from '../../types/post'
import PostCard from './PostCard'
import SkeletonPostCard from './SkeletonPostCard'
import { useTranslation } from 'react-i18next'

interface PostFeedProps {
  posts: Post[]
  loadingInitial: boolean
  loadingMore: boolean
  hasMore: boolean
  lastElementRef: (node: HTMLElement | null) => void
  onDelete?: (id: number) => void
  onLikeStatusChange?: (postId: number, isLiked: boolean) => void
  onRepostStatusChange?: (postId: number, isReposted: boolean) => void
  emptyState?: React.ReactNode
}

export default function PostFeed({
  posts,
  loadingInitial,
  loadingMore,
  hasMore,
  lastElementRef,
  onDelete,
  onLikeStatusChange,
  onRepostStatusChange,
  emptyState
}: PostFeedProps) {
  const { t } = useTranslation()

  if (loadingInitial) {
    return (
      <div className="flex flex-col">
        {[...Array(6)].map((_, i) => (
          <SkeletonPostCard key={i} />
        ))}
      </div>
    )
  }

  if (posts.length === 0) {
    return <>{emptyState}</>
  }

  return (
    <>
      {posts.map(post => (
        <PostCard
          key={post.id}
          post={post}
          onDelete={onDelete}
          onLikeStatusChange={onLikeStatusChange}
          onRepostStatusChange={onRepostStatusChange}
        />
      ))}

      {/* Infinite Scroll Sentinel */}
      <div
        ref={(node) => lastElementRef(node)}
        className="h-10 mt-4 flex items-center justify-center pointer-events-none"
      >
        {loadingMore && (
          <div className="flex items-center gap-2 text-blue-400 text-sm font-medium">
            <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
            {t('common.loading')}
          </div>
        )}
        {!hasMore && posts.length > 0 && (
          <span className="text-slate-500 text-sm">{t('feed.no_more_posts')}</span>
        )}
      </div>
    </>
  )
}
