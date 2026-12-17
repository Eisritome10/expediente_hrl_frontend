import { useCallback, useState } from 'react'
import { useQuery, type QueryKey } from '@tanstack/react-query'
import type { Paginated } from '@/types/common'

const PAGE_SIZE = 8

export function usePagedList<T>({ queryKey, filtersKey, fetchPage, enabled = true, initialLimit = PAGE_SIZE }: {
  queryKey: QueryKey
  filtersKey: string
  fetchPage(params: { page: number; limit: number }): Promise<Paginated<T>>
  enabled?: boolean
  initialLimit?: number
}) {
  const [pagination, setPagination] = useState({ filtersKey, page: 1, limit: initialLimit })
  // Reset during render so new filters never request the previous page.
  const page = pagination.filtersKey === filtersKey ? pagination.page : 1
  const limit = pagination.limit
  if (pagination.filtersKey !== filtersKey) setPagination({ filtersKey, page: 1, limit })

  const query = useQuery({
    queryKey: [...queryKey, 'paged', filtersKey, page, limit],
    queryFn: () => fetchPage({ page, limit }),
    placeholderData: (previous) => previous,
    enabled,
  })
  const setPage = useCallback((next: number) => {
    setPagination((current) => ({ ...current, filtersKey, page: Math.max(1, next) }))
  }, [filtersKey])
  const setLimit = useCallback((next: number) => {
    setPagination({ filtersKey, page: 1, limit: Math.max(1, next) })
  }, [filtersKey])

  if (enabled && !query.isFetching && !query.isPlaceholderData && query.isSuccess && query.data.data.length === 0 && page > 1) {
    setPagination((current) => ({ ...current, filtersKey, page: page - 1 }))
  }

  return {
    items: query.data?.data ?? [],
    meta: query.data?.meta,
    isPending: query.isPending,
    isError: query.isError,
    setPage,
    setLimit,
  }
}
