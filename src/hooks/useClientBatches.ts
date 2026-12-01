import { useCallback, useState } from 'react'
import { LIST_PAGE_SIZE, takeBatches, type InfiniteListState } from '@/lib/infinite-list'

export function useClientBatches<T>(items: readonly T[], resetKey: string, { isPending, isError, hasData }: {
  isPending: boolean
  isError: boolean
  hasData: boolean
}): InfiniteListState<T> {
  const [state, setState] = useState({ resetKey, batches: 1 })
  if (state.resetKey !== resetKey) setState({ resetKey, batches: 1 })
  const batches = state.resetKey === resetKey ? state.batches : 1
  const visible = takeBatches(items, batches)
  const hasNextPage = hasData && visible.length < items.length
  const loadMore = useCallback(() => {
    if (isPending || isError || !hasNextPage) return
    setState((current) => ({ resetKey, batches: (current.resetKey === resetKey ? current.batches : 1) + 1 }))
  }, [resetKey, isPending, isError, hasNextPage])

  return {
    items: visible,
    total: hasData ? items.length : undefined,
    isPending, isError, hasData, hasNextPage,
    isFetching: isPending,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    loadedPages: hasData ? Math.min(batches, Math.max(1, Math.ceil(items.length / LIST_PAGE_SIZE))) : 0,
    loadMore,
  }
}
