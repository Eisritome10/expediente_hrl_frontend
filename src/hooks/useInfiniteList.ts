import { useCallback, useMemo } from 'react'
import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query'
import { getNextListPage, LIST_PAGE_SIZE, uniqueById, type InfiniteListState } from '@/lib/infinite-list'
import type { Paginated } from '@/types/common'

export function useInfiniteList<T extends { id: string }>({ queryKey, fetchPage, enabled = true }: {
  queryKey: QueryKey
  fetchPage(params: { page: number; limit: number }): Promise<Paginated<T>>
  enabled?: boolean
}): InfiniteListState<T> {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage({ page: pageParam, limit: LIST_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: getNextListPage,
    gcTime: 0,
    enabled,
  })
  const { data, fetchNextPage } = query
  const items = useMemo(() => uniqueById(data?.pages ?? []), [data])
  const loadMore = useCallback(() => { void fetchNextPage({ cancelRefetch: false }) }, [fetchNextPage])
  return {
    items, total: data?.pages.at(-1)?.meta.total, hasData: Boolean(data),
    isPending: query.isPending, isError: query.isError, hasNextPage: query.hasNextPage,
    isFetching: query.isFetching, isFetchingNextPage: query.isFetchingNextPage,
    isFetchNextPageError: query.isFetchNextPageError, loadedPages: data?.pages.length ?? 0, loadMore,
  }
}
