import { Fragment, useState, type ReactNode } from 'react'
import { Alert, Button, Stack } from '@hrl/core-ui'
import { ScrollToTopButton } from '@/components/shared/list/ScrollToTopButton'
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll'
import type { InfiniteListState } from '@/lib/infinite-list'

export function InfiniteList<T extends { id: string }>({ list, renderItem, renderSkeleton, noun, loadingLabel, errorMessage, nextErrorMessage, empty }: {
  list: InfiniteListState<T>
  renderItem(item: T): ReactNode
  renderSkeleton(): ReactNode
  noun: string
  loadingLabel: string
  errorMessage: string
  nextErrorMessage: string
  empty: ReactNode
}) {
  const [sentinel, setSentinel] = useState<HTMLDivElement | null>(null)
  useInfiniteScroll(sentinel, {
    enabled: list.hasNextPage && !list.isFetching && !list.isFetchNextPageError,
    onIntersect: list.loadMore,
    resetKey: list.loadedPages,
  })
  return <>
    {list.isPending ? <>
      {Array.from({ length: 5 }, (_, index) => <Fragment key={index}>{renderSkeleton()}</Fragment>)}
      <span className="hrl-oculto-visual" role="status">{loadingLabel}</span>
    </> : list.isError && !list.hasData ? (
      <Alert tone="error">{errorMessage}</Alert>
    ) : list.items.length === 0 ? empty : (
      <Stack as="ul" gap={3} className="ex-list__items">
        {list.items.map((item) => <li key={item.id}>{renderItem(item)}</li>)}
      </Stack>
    )}
    {list.isFetchingNextPage && Array.from({ length: 3 }, (_, index) => <Fragment key={index}>{renderSkeleton()}</Fragment>)}
    {list.isFetchNextPageError && <Alert tone="error" action={
      <Button tone="ghost" size="sm" onClick={list.loadMore} disabled={list.isFetching}>Reintentar</Button>
    }>{nextErrorMessage}</Alert>}
    <div ref={setSentinel} className="ex-list__sentinel" aria-hidden="true" />
    {list.items.length > 0 && (list.hasNextPage || list.loadedPages > 1) && <p role="status" className="ex-list__status">
      {list.hasNextPage ? `Mostrando ${list.items.length} de ${list.total} ${noun}` : 'Fin de los resultados'}
    </p>}
    <ScrollToTopButton />
  </>
}
