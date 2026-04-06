import { useState, useEffect, useRef, useCallback } from 'react'

interface UseInfiniteScrollOptions {
  fetchData: (page: number) => Promise<boolean> // returns hasMore
  initialPage?: number
}

export function useInfiniteScroll({ fetchData, initialPage = 1 }: UseInfiniteScrollOptions) {
  const [page, setPage] = useState(initialPage)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const observerRef = useRef<IntersectionObserver | null>(null)

  // Sayfa değiştikçe veri çek
  useEffect(() => {
    if (page > initialPage) {
      const triggerFetch = async () => {
        setLoadingMore(true)
        const more = await fetchData(page)
        setHasMore(more)
        setLoadingMore(false)
      }
      triggerFetch()
    }
  }, [page, fetchData, initialPage])

  const lastElementRef = useCallback((node: HTMLElement | null) => {
    if (loadingMore) return
    if (observerRef.current) observerRef.current.disconnect()

    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setPage(prev => prev + 1)
      }
    })

    if (node) observerRef.current.observe(node)
  }, [loadingMore, hasMore])

  const resetPagination = useCallback(() => {
    setPage(initialPage)
    setHasMore(true)
    setLoadingMore(false)
  }, [initialPage])

  return {
    page,
    setPage,
    hasMore,
    setHasMore,
    loadingMore,
    setLoadingMore,
    lastElementRef,
    resetPagination
  }
}
