import { useId, useRef, useLayoutEffect, useSyncExternalStore, type MouseEvent, type KeyboardEvent, type ReactNode } from 'react'
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type ColumnMeta, type Row, type RowData } from '@tanstack/react-table'
import { Alert, Button, DataTable as KitTable, DropdownMenu, Skeleton, Stack, Grid, cx } from '@hrl/core-ui'
import { DataTablePagination, type DataTablePaginationProps } from '@/components/shared/data-table/data-table-pagination'

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    label: string
    align?: 'left' | 'right'
    mono?: boolean
    width?: string
    className?: string
  }
}

export interface DataTableProps<T> {
  title: string
  columns: ColumnDef<T>[]
  data: T[]
  getRowId(row: T): string
  loading?: boolean
  loadingRows?: number
  empty?: ReactNode
  error?: ReactNode
  pagination?: DataTablePaginationProps
  onRowClick?(row: T): void
  enableColumnVisibility?: boolean
  initialColumnVisibility?: Record<string, boolean>
  headerActions?: ReactNode
  toolbar?: ReactNode
  hideHeaderTitle?: boolean
}

const MOBILE_QUERY = '(max-width: 640px)'
const INTERACTIVE = 'button, a, input, select, textarea, label, summary, [role="button"], [role="link"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="checkbox"], [role="switch"], [role="combobox"], [role="textbox"], [contenteditable]:not([contenteditable="false"]), [data-slot^="dropdown-menu"], [tabindex]'

function subscribeMobile(callback: () => void) {
  const media = window.matchMedia(MOBILE_QUERY)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function getMobileSnapshot() { return window.matchMedia(MOBILE_QUERY).matches }
function getServerSnapshot() { return false }

function canActivate(event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>, row: HTMLElement) {
  if (event.defaultPrevented) return false
  const target = event.target
  if (!(target instanceof Node) || !row.contains(target)) return false
  const element = target instanceof Element ? target : target.parentElement
  const interactive = element?.closest(INTERACTIVE)
  if (interactive && row.contains(interactive) && interactive !== row) return false
  const selection = window.getSelection()
  if (selection && !selection.isCollapsed) {
    for (let index = 0; index < selection.rangeCount; index++) {
      if (selection.getRangeAt(index).intersectsNode(row)) return false
    }
  }
  return true
}

function rowTabStop(element: HTMLElement | null) {
  if (!element) return
  const accessibleAction = element.querySelector('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [role="button"][tabindex="0"], [tabindex="0"]')
  element.tabIndex = accessibleAction ? -1 : 0
}

function metaClasses<T>(meta?: ColumnMeta<T, unknown>) {
  return cx(meta?.align === 'right' ? 'ex-data-table__right' : 'ex-data-table__left', meta?.mono && 'ex-data-table__mono', meta?.className)
}

export function DataTable<T>({ title, columns, data, getRowId, loading = false, loadingRows = 8,
  empty = 'Sin registros.', error, pagination, onRowClick, enableColumnVisibility = false,
  initialColumnVisibility, headerActions, toolbar, hideHeaderTitle = false }: DataTableProps<T>) {
  // La instancia de TanStack Table muta y no debe memoizarse.
  'use no memo'

  const titleId = useId()
  const desktopRef = useRef<HTMLDivElement>(null)
  const mobile = useSyncExternalStore(subscribeMobile, getMobileSnapshot, getServerSnapshot)
  const table = useReactTable({
    data, columns, getRowId, getCoreRowModel: getCoreRowModel(), manualPagination: true,
    defaultColumn: { header: ({ column }) => column.columnDef.meta?.label ?? '' },
    initialState: initialColumnVisibility ? { columnVisibility: initialColumnVisibility } : undefined,
    rowCount: pagination?.meta.total,
    state: pagination ? { pagination: { pageIndex: pagination.meta.page - 1, pageSize: pagination.meta.limit } } : {},
  })
  const visibleColumns = table.getVisibleLeafColumns()
  const rows = table.getRowModel().rows
  const rowEvents = (original: T) => onRowClick ? {
    ref: (element: HTMLElement | null) => rowTabStop(element),
    onClick: (event: MouseEvent<HTMLElement>) => { if (canActivate(event, event.currentTarget)) onRowClick(original) },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget || event.currentTarget.tabIndex !== 0) return
      if ((event.key === 'Enter' || event.key === ' ') && canActivate(event, event.currentTarget)) {
        event.preventDefault()
        onRowClick(original)
      }
    },
    className: 'ex-data-table__clickable',
  } : {}

  useLayoutEffect(() => {
    const element = desktopRef.current?.querySelector('table')
    if (!element) return
    element.setAttribute('aria-labelledby', titleId)
    element.querySelectorAll('th').forEach((th) => th.setAttribute('scope', 'col'))
    element.querySelectorAll<HTMLTableRowElement>('tbody tr').forEach((tr) => {
      if (onRowClick && !loading && rows.length > 0) {
        rowTabStop(tr)
        tr.setAttribute('data-clickable', '')
      } else {
        tr.removeAttribute('tabindex')
        tr.removeAttribute('data-clickable')
      }
    })
  })

  const delegatedRow = (event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => {
    const target = event.target
    const container = desktopRef.current
    if (!(target instanceof Element) || !container?.contains(target) || loading || !onRowClick) return
    const tr = target.closest('tbody tr')
    if (!(tr instanceof HTMLTableRowElement) || tr.parentElement !== container.querySelector('table')?.tBodies[0]) return
    const row = rows[tr.sectionRowIndex]
    if (!row || !canActivate(event, tr)) return
    return { tr, row }
  }

  const kitColumns = visibleColumns.map((column) => {
    const meta = column.columnDef.meta
    const header = table.getLeafHeaders().find((item) => item.column.id === column.id)!
    return {
      key: column.id,
      label: header.isPlaceholder ? null : flexRender(column.columnDef.header ?? meta?.label, header.getContext()),
      align: meta?.align,
      width: meta?.width,
      render: (row: Row<T>) => {
        const cell = row.getVisibleCells().find((item) => item.column.id === column.id)!
        const content = flexRender(cell.column.columnDef.cell, cell.getContext())
        return meta?.mono || meta?.className
          ? <span className={cx('ex-data-table__cell', meta.mono && 'ex-data-table__mono', meta.className)}>{content}</span>
          : content
      },
    }
  })

  return (
    // hrl-nativo: Card sin titulo agrega un titulo visible por defecto.
    <section className="ex-surface ex-data-table" data-slot="card" aria-busy={loading}>
      <div data-slot="card-header" className="ex-data-table__header">
        {hideHeaderTitle ? (
          <h2 data-slot="data-table-title" id={titleId} className="ex-data-table__title ex-data-table__title--sr">{title}</h2>
        ) : (
          <Stack direction="row" align="center" gap={2} data-slot="data-table-heading">
            <h2 data-slot="data-table-title" id={titleId} className="ex-data-table__title">{title}</h2>
            {pagination && <span data-slot="data-table-total" className="ex-data-table__total">{pagination.meta.total}</span>}
          </Stack>
        )}
        {toolbar && <div className="ex-data-table__toolbar-slot">{toolbar}</div>}
        {(enableColumnVisibility || headerActions) && (
          <Stack direction="row" wrap align="center" gap={2} className="ex-data-table__header-actions">
            {headerActions}
            {enableColumnVisibility && <DropdownMenu
              label="Columnas visibles"
              align="right"
              trigger={<Button type="button" tone="ghost" icon="sh-table">Columnas</Button>}
              items={table.getAllLeafColumns().filter((column) => column.id !== 'actions' && column.getCanHide()).map((column) => ({
                id: column.id, label: column.columnDef.meta?.label ?? column.id,
                icon: column.getIsVisible() ? 'sh-check' : undefined,
                onSelect: () => { column.toggleVisibility(!column.getIsVisible()) },
              }))}
            />}
          </Stack>
        )}
      </div>
      {error && !loading ? (
        <div data-slot="data-table-error" className="ex-data-table__error">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : mobile ? (
        <div data-slot="data-table-cards" role="region" aria-labelledby={titleId} className="ex-data-table__cards">
          {loading ? Array.from({ length: loadingRows }, (_, index) => (
            <div data-slot="data-table-card-loading" key={index} className="ex-data-table__loading"><Skeleton height="calc(var(--space-4) * 5)" /></div>
          )) : rows.length === 0 ? <div data-slot="data-table-empty" className="ex-data-table__empty">{empty}</div> : rows.map((row) => (
            <article key={row.id} {...rowEvents(row.original)} data-slot="data-table-card"
              className={cx('ex-data-table__card', onRowClick && rowEvents(row.original).className)}>
              <Grid as="dl" columns={1} gap={3} data-slot="data-table-fields" className="ex-data-table__fields">
                {row.getVisibleCells().filter((cell) => cell.column.id !== 'actions').map((cell) => {
                  const meta = cell.column.columnDef.meta
                  const content = flexRender(cell.column.columnDef.cell, cell.getContext())
                  return (
                    <div data-slot="data-table-field" key={cell.id} className="ex-data-table__field">
                      <dt data-slot="data-table-field-label" className={cx('ex-data-table__label', metaClasses(meta))}>{meta?.label ?? cell.column.id}</dt>
                      <dd data-slot="data-table-field-value" className={cx('ex-data-table__value', metaClasses(meta))}>
                        {content === null || content === undefined || content === '' || typeof content === 'boolean' ? '—' : content}
                      </dd>
                    </div>
                  )
                })}
              </Grid>
              {row.getVisibleCells().filter((cell) => cell.column.id === 'actions').map((cell) => (
                <div data-slot="data-table-card-actions" key={cell.id}
                  className={cx('ex-data-table__actions', metaClasses(cell.column.columnDef.meta))}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </div>
              ))}
            </article>
          ))}
        </div>
      ) : (
        <div ref={desktopRef} className="ex-data-table__desktop"
          onClick={(event) => { const match = delegatedRow(event); if (match) onRowClick?.(match.row.original) }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            const match = delegatedRow(event)
            if (!match || event.target !== match.tr || match.tr.tabIndex !== 0) return
            event.preventDefault()
            onRowClick?.(match.row.original)
          }}>
          <KitTable columns={kitColumns} rows={rows} rowKey={(row) => row.id}
            empty={empty} loading={loading} loadingRows={loadingRows} />
        </div>
      )}
      {pagination && pagination.meta.total > 0 && <div data-slot="card-footer" className="ex-data-table__footer"><DataTablePagination {...pagination} /></div>}
    </section>
  )
}
