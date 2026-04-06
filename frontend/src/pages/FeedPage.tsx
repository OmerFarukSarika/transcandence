import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import SidebarLayout, { DefaultRightPanel } from '../components/common/SidebarLayout'
import PostFeed from '../components/post/PostFeed'
import UserCard from '../components/user/UserCard'
import CreatePostForm from '../components/post/CreatePostForm'
import { useTranslation } from 'react-i18next'

// Hooks & Components
import { useFeedManager } from '../hooks/useFeedManager'
import FeedHeader from '../components/feed/FeedHeader'
import FilterBar from '../components/feed/FilterBar'
import NewPostsNotification from '../components/feed/NewPostsNotification'
import FeedEmptyState from '../components/feed/FeedEmptyState'

export default function FeedPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '')
  const [searchCategory, setSearchCategory] = useState<'posts' | 'users' | 'tags'>(
    (searchParams.get('type') as any) || 'posts'
  )

  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'newest')
  const [dateRange, setDateRange] = useState(searchParams.get('date') || 'all')
  const [sentimentFilter, setSentimentFilter] = useState(searchParams.get('sentiment') || 'all')

  const [showFilters, setShowFilters] = useState(false)

  const {
    posts,
    users,
    loadingPosts,
    loadingMore,
    hasMore,
    totalMatches,
    hasNewPosts,
    lastElementRef,
    fetchInitialFeed,
    handleDeleteCallback,
    handleLikeStatusChange,
    handleRepostStatusChange,
    resetNewPostsNotification
  } = useFeedManager({ 
    searchQuery, 
    searchCategory, 
    sortBy, 
    dateRange, 
    sentiment: sentimentFilter 
  })

  // Synchronize state with URL if it changes (e.g. forward/back buttons)
  useEffect(() => {
    const q = searchParams.get('q') || ''
    const type = searchParams.get('type') || 'posts'
    const sort = searchParams.get('sort') || 'newest'
    const date = searchParams.get('date') || 'all'
    const sentiment = searchParams.get('sentiment') || 'all'

    if (q !== searchQuery) setSearchQuery(q)
    if (type !== searchCategory) setSearchCategory(type as 'posts' | 'users' | 'tags')
    if (sort !== sortBy) setSortBy(sort)
    if (date !== dateRange) setDateRange(date)
    if (sentiment !== sentimentFilter) setSentimentFilter(sentiment)
  }, [searchParams])

  const handleSearch = (val: string) => {
    setSearchQuery(val)
    if (val.trim()) {
      setSearchParams({ q: val, type: searchCategory }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  const handleClear = () => {
    setSearchQuery('')
    setSearchCategory('posts')
    setSearchParams({}, { replace: true })
  }

  const handleCategoryChange = (cat: 'posts' | 'users' | 'tags') => {
    setSearchCategory(cat)
    setSearchParams({ 
      q: searchQuery, 
      type: cat, 
      sort: sortBy, 
      date: dateRange, 
      sentiment: sentimentFilter 
    }, { replace: true })
  }

  const handleSortChange = (val: string) => {
    setSortBy(val)
    const newParams: any = { q: searchQuery, type: searchCategory, sort: val }
    if (dateRange !== 'all') newParams.date = dateRange
    if (sentimentFilter !== 'all') newParams.sentiment = sentimentFilter
    setSearchParams(newParams, { replace: true })
  }

  const handleDateChange = (val: string) => {
    setDateRange(val)
    const newParams: any = { q: searchQuery, type: searchCategory, sort: sortBy, date: val }
    if (sentimentFilter !== 'all') newParams.sentiment = sentimentFilter
    setSearchParams(newParams, { replace: true })
  }

  const handleSentimentChange = (val: string) => {
    setSentimentFilter(val)
    setSearchParams({ 
      q: searchQuery, 
      type: searchCategory, 
      sort: sortBy, 
      date: dateRange, 
      sentiment: val 
    }, { replace: true })
  }

  const handleRefreshNewPosts = () => {
    resetNewPostsNotification()
    window.scrollTo({ top: 0, behavior: 'smooth' })
    fetchInitialFeed()
  }

  return (
    <SidebarLayout rightPanel={<DefaultRightPanel />}>
      <FeedHeader
        searchQuery={searchQuery}
        searchCategory={searchCategory}
        onSearch={handleSearch}
        onClear={handleClear}
        onCategoryChange={handleCategoryChange}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
      />

      {showFilters && (
        <FilterBar 
          sortBy={sortBy}
          dateRange={dateRange}
          sentiment={sentimentFilter}
          onSortChange={handleSortChange}
          onDateChange={handleDateChange}
          onSentimentChange={handleSentimentChange}
          isUserSearch={searchCategory === 'users'}
        />
      )}

      <NewPostsNotification 
        show={hasNewPosts} 
        onClick={handleRefreshNewPosts} 
      />

      {!searchQuery && <CreatePostForm onSuccess={fetchInitialFeed} />}

      {searchQuery && (
        <div className="border-b border-blue-500/10 bg-blue-500/5 px-6 py-4">
          <p className="text-sm font-bold text-blue-300">
            {t('feed.search_results_count', { query: searchQuery, count: totalMatches })}
          </p>
        </div>
      )}

      <div className="pb-24">
        {searchQuery && searchCategory === 'users' ? (
          users.length === 0 && !loadingPosts ? (
            <FeedEmptyState searchQuery={searchQuery} isUserSearch />
          ) : (
            <div className="flex flex-col">
              {users.map((u, index) => (
                <UserCard
                  key={u.id}
                  user={u}
                  ref={index === users.length - 1 ? lastElementRef : null}
                />
              ))}
              {loadingMore && (
                <div className="p-12 flex justify-center">
                  <div className="animate-spin h-8 w-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full" />
                </div>
              )}
            </div>
          )
        ) : (
          <PostFeed
            posts={posts}
            loadingInitial={loadingPosts}
            loadingMore={loadingMore}
            hasMore={hasMore}
            lastElementRef={lastElementRef}
            onDelete={handleDeleteCallback}
            onLikeStatusChange={handleLikeStatusChange}
            onRepostStatusChange={handleRepostStatusChange}
            emptyState={<FeedEmptyState searchQuery={searchQuery} />}
          />
        )}
      </div>
    </SidebarLayout>
  )
}
