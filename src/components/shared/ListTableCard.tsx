import { useEffect, useState, type MouseEventHandler, type ReactNode } from 'react'
import { Card, DataTable, Skeleton, type Column } from '@hrl/core-ui'
import { ListPagination } from '@/components/shared/ListPagination'
import type { PaginationMeta } from '@/types/common'

const MOBILE_QUERY = '(max-width: 640px)'

function useMobileCards() {
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches)
  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY)
    const update = () => setMobile(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return mobile
}

/** Conserva la tabla en escritorio y presenta los mismos campos como tarjetas en móvil. */
export function ListTableCard<T>({
  title, columns, rows, rowKey, loading, loadingRows = 5, empty, rowClass, onBodyClick, bodyClassName,
  pagination, editOnRowClick = false,
}: {
  title: string
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  loading?: boolean
  loadingRows?: number
  empty?: ReactNode
  rowClass?: (row: T) => string | undefined
  onBodyClick?: MouseEventHandler<HTMLDivElement>
  bodyClassName?: string
  editOnRowClick?: boolean
  pagination?: { meta: PaginationMeta; onPageChange: (page: number) => void }
}) {
  const mobile = useMobileCards()
  return (
    <Card title={title} total={pagination?.meta.total || undefined} flush>
      {mobile ? (
        <div className="ex-mobile-records">
          {loading ? Array.from({ length: loadingRows }, (_, index) => (
            <div className="ex-mobile-record" key={index}><Skeleton height="var(--space-6)" /></div>
          )) : rows.length === 0 ? <div className="ex-mobile-records-empty">{empty ?? 'Sin registros.'}</div> : rows.map((row) => (
            <article key={rowKey(row)} className="ex-mobile-record" onClick={(event) => {
              if (!(event.target instanceof Element) || event.target.closest('button, a, input, select, textarea, [role="button"]')) return
              if (editOnRowClick) event.currentTarget.querySelector<HTMLButtonElement>('button.ex-catalog-edit:not(:disabled)')?.click()
              else if (onBodyClick) event.currentTarget.querySelector<HTMLAnchorElement>('a')?.click()
            }}>
              <dl className="ex-mobile-record-fields">
                {columns.map((column) => {
                  const value = column.render ? column.render(row) : (row as Record<string, ReactNode>)[column.key]
                  if (value == null && column.key === 'actions') return null
                  return <div className={column.key === 'actions' ? 'ex-mobile-record-actions' : 'ex-mobile-record-field'} key={column.key}>
                    <dt>{column.label}</dt><dd>{value ?? '—'}</dd>
                  </div>
                })}
              </dl>
            </article>
          ))}
        </div>
      ) : (
        <div className={[bodyClassName, editOnRowClick ? 'ex-catalog-clickable' : ''].filter(Boolean).join(' ') || undefined} onClick={(event) => {
          onBodyClick?.(event)
          if (!editOnRowClick || !(event.target instanceof Element) || event.target.closest('button, a, input, select, textarea, [role="button"]')) return
          event.target.closest('tbody tr')?.querySelector<HTMLButtonElement>('button.ex-catalog-edit:not(:disabled)')?.click()
        }}>
          <DataTable columns={columns} rows={rows} rowKey={rowKey} loading={loading} loadingRows={loadingRows}
            empty={empty} rowClass={rowClass} />
        </div>
      )}
      {pagination && pagination.meta.total > 0 && (
        <div className="ex-list-table-foot"><ListPagination meta={pagination.meta} onPageChange={pagination.onPageChange} /></div>
      )}
    </Card>
  )
}
