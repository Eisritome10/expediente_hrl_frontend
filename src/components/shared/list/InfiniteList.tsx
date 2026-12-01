import { Fragment, useState, type ReactNode } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
      <span className="sr-only" role="status">{loadingLabel}</span>
    </> : list.isError && !list.hasData ? (
      <Alert variant="destructive"><AlertDescription>{errorMessage}</AlertDescription></Alert>
    ) : list.items.length === 0 ? empty : (
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {list.items.map((item) => <li key={item.id}>{renderItem(item)}</li>)}
      </ul>
    )}
    {list.isFetchingNextPage && Array.from({ length: 3 }, (_, index) => <Fragment key={index}>{renderSkeleton()}</Fragment>)}
    {list.isFetchNextPageError && <Alert variant="destructive"><AlertDescription>
      {nextErrorMessage}
      <Button variant="outline" size="sm" onClick={list.loadMore} disabled={list.isFetching}>Reintentar</Button>
    </AlertDescription></Alert>}
    <div ref={setSentinel} className="h-px" aria-hidden="true" />
    {list.items.length > 0 && <p role="status" className="m-0 text-xs text-muted-foreground">
      {list.hasNextPage ? `Mostrando ${list.items.length} de ${list.total} ${noun}` : 'Fin de los resultados'}
    </p>}
    <ScrollToTopButton />
  </>
}
