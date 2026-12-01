import { useCallback, useState } from 'react'
import { useQuery, type QueryKey } from '@tanstack/react-query'
import type { Paginated } from '@/types/common'

const PAGE_SIZE = 8

export function usePagedList<T>({ queryKey, filtersKey, fetchPage, enabled = true }: {
  queryKey: QueryKey
  filtersKey: string
  fetchPage(params: { page: number; limit: number }): Promise<Paginated<T>>
  enabled?: boolean
}) {
  const [pagination, setPagination] = useState({ filtersKey, page: 1 })
  // Reset during render so new filters never request the previous page.
  const page = pagination.filtersKey === filtersKey ? pagination.page : 1
  if (pagination.filtersKey !== filtersKey) setPagination({ filtersKey, page: 1 })

  const query = useQuery({
    queryKey: [...queryKey, 'paged', filtersKey, page],
    queryFn: () => fetchPage({ page, limit: PAGE_SIZE }),
    placeholderData: (previous) => previous,
    enabled,
  })
  const setPage = useCallback((next: number) => {
    setPagination({ filtersKey, page: Math.max(1, next) })
  }, [filtersKey])

  if (enabled && !query.isFetching && !query.isPlaceholderData && query.isSuccess && query.data.data.length === 0 && page > 1) {
    setPagination({ filtersKey, page: page - 1 })
  }

  return {
    items: query.data?.data ?? [],
    meta: query.data?.meta,
    isPending: query.isPending,
    isError: query.isError,
    setPage,
  }
}
