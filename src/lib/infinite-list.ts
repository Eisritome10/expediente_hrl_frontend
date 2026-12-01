import type { Paginated } from '../types/common'

export const LIST_PAGE_SIZE = 20

export function takeBatches<T>(items: readonly T[], batches: number): T[] {
  return items.slice(0, Math.max(0, Math.floor(batches)) * LIST_PAGE_SIZE)
}

export function toSearchParam(input: string): string | undefined {
  return input.trim().slice(0, 150) || undefined
}

export function getNextListPage({ data, meta }: Paginated<unknown>): number | undefined {
  return data.length > 0 && meta.page * meta.limit < meta.total ? meta.page + 1 : undefined
}

export function uniqueById<T extends { id: string }>(pages: { data: T[] }[]): T[] {
  const seen = new Set<string>()
  return pages.flatMap((page) => page.data).filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

export interface InfiniteListState<T> {
  items: T[]
  total?: number
  isPending: boolean
  isError: boolean
  hasData: boolean
  hasNextPage: boolean
  isFetching: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  loadedPages: number
  loadMore(): void
}
