import type { MouseEventHandler, ReactNode } from 'react'
import { Card, DataTable, type Column } from '@hrl/core-ui'
import { ListPagination } from '@/components/shared/ListPagination'
import type { PaginationMeta } from '@/types/common'

/**
 * Envuelve DataTable en una Card del kit (la forma en que design.md agrupa contenido
 * tabular) para que las listas tengan la misma superficie blanca y cabecera con
 * contador que el resto de las secciones, en vez de flotar sueltas sobre la página.
 */
export function ListTableCard<T>({
  title, columns, rows, rowKey, loading, loadingRows, empty, rowClass, onBodyClick, bodyClassName,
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
  return (
    <Card title={title} total={pagination?.meta.total || undefined} flush>
      <div className={[bodyClassName, editOnRowClick ? 'ex-catalog-clickable' : ''].filter(Boolean).join(' ') || undefined} onClick={(event) => {
        onBodyClick?.(event)
        if (!editOnRowClick || !(event.target instanceof Element) || event.target.closest('button, a, input, select, textarea, [role="button"]')) return
        event.target.closest('tbody tr')?.querySelector<HTMLButtonElement>('button.ex-catalog-edit:not(:disabled)')?.click()
      }}>
        <DataTable columns={columns} rows={rows} rowKey={rowKey} loading={loading} loadingRows={loadingRows}
          empty={empty} rowClass={rowClass} />
      </div>
      {pagination && pagination.meta.total > 0 && (
        <div className="ex-list-table-foot">
          <ListPagination meta={pagination.meta} onPageChange={pagination.onPageChange} />
        </div>
      )}
    </Card>
  )
}
