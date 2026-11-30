import { useId, useSyncExternalStore, type MouseEvent, type KeyboardEvent, type ReactNode } from 'react'
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type ColumnMeta, type RowData } from '@tanstack/react-table'
import { Columns3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardFooter } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DataTablePagination, type DataTablePaginationProps } from '@/components/shared/data-table/data-table-pagination'
import { cn } from '@/lib/utils'

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    label: string
    align?: 'left' | 'right'
    mono?: boolean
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
  pagination?: DataTablePaginationProps
  onRowClick?(row: T): void
  enableColumnVisibility?: boolean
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

function canActivate(event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) {
  if (event.defaultPrevented) return false
  const row = event.currentTarget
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
  return cn(meta?.align === 'right' ? 'text-right' : 'text-left', meta?.mono && 'font-mono tabular-nums', meta?.className)
}

export function DataTable<T>({ title, columns, data, getRowId, loading = false, loadingRows = 5,
  empty = 'Sin registros.', pagination, onRowClick, enableColumnVisibility = false }: DataTableProps<T>) {
  // La instancia de TanStack Table muta y no debe memoizarse.
  'use no memo'

  const titleId = useId()
  const mobile = useSyncExternalStore(subscribeMobile, getMobileSnapshot, getServerSnapshot)
  const table = useReactTable({
    data, columns, getRowId, getCoreRowModel: getCoreRowModel(), manualPagination: true,
    defaultColumn: { header: ({ column }) => column.columnDef.meta?.label ?? '' },
    rowCount: pagination?.meta.total,
    state: pagination ? { pagination: { pageIndex: pagination.meta.page - 1, pageSize: pagination.meta.limit } } : {},
  })
  const visibleColumns = table.getVisibleLeafColumns()
  const rows = table.getRowModel().rows
  const rowEvents = (original: T) => onRowClick ? {
    ref: (element: HTMLElement | null) => rowTabStop(element),
    onClick: (event: MouseEvent<HTMLElement>) => { if (canActivate(event)) onRowClick(original) },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget || event.currentTarget.tabIndex !== 0) return
      if ((event.key === 'Enter' || event.key === ' ') && canActivate(event)) {
        event.preventDefault()
        onRowClick(original)
      }
    },
    className: 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring',
  } : {}

  return (
    <Card className="gap-0 overflow-hidden py-0" aria-busy={loading}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div data-slot="data-table-heading" className="flex items-center gap-2">
          <h2 data-slot="data-table-title" id={titleId} className="m-0 text-section font-semibold">{title}</h2>
          {pagination && <span data-slot="data-table-total" className="text-sm text-muted-foreground font-mono tabular-nums">{pagination.meta.total}</span>}
        </div>
        {enableColumnVisibility && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button type="button" variant="outline"><Columns3 aria-hidden="true" />Columnas</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {table.getAllLeafColumns().map((column) => (
                <DropdownMenuCheckboxItem key={column.id} checked={column.getIsVisible()}
                  disabled={column.id === 'actions' || !column.getCanHide()}
                  onCheckedChange={(checked) => { if (column.id !== 'actions') column.toggleVisibility(checked) }}>
                  {column.columnDef.meta?.label ?? column.id}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </CardHeader>
      {mobile ? (
        <div data-slot="data-table-cards" role="region" aria-labelledby={titleId} className="space-y-1">
          {loading ? Array.from({ length: loadingRows }, (_, index) => (
            <div data-slot="data-table-card-loading" key={index} className="p-4"><Skeleton className="h-20 w-full" /></div>
          )) : rows.length === 0 ? <div data-slot="data-table-empty" className="p-6 text-center text-sm text-muted-foreground">{empty}</div> : rows.map((row) => (
            <article key={row.id} {...rowEvents(row.original)} data-slot="data-table-card"
              className={cn('p-4 hover:bg-muted/50', onRowClick && rowEvents(row.original).className)}>
              <dl data-slot="data-table-fields" className="m-0 grid gap-3 p-0">
                {row.getVisibleCells().filter((cell) => cell.column.id !== 'actions').map((cell) => {
                  const meta = cell.column.columnDef.meta
                  const content = flexRender(cell.column.columnDef.cell, cell.getContext())
                  return (
                    <div data-slot="data-table-field" key={cell.id} className="grid min-w-0 gap-1">
                      <dt data-slot="data-table-field-label" className={cn('font-mono text-2xs uppercase tracking-widest font-medium text-muted-foreground', metaClasses(meta))}>{meta?.label ?? cell.column.id}</dt>
                      <dd data-slot="data-table-field-value" className={cn('m-0 min-w-0 text-sm break-words empty:before:content-["—"]', metaClasses(meta))}>
                        {content === null || content === undefined || content === '' || typeof content === 'boolean' ? '—' : content}
                      </dd>
                    </div>
                  )
                })}
              </dl>
              {row.getVisibleCells().filter((cell) => cell.column.id === 'actions').map((cell) => (
                <div data-slot="data-table-card-actions" key={cell.id}
                  className={cn('mt-3 flex justify-start pt-3 empty:hidden', metaClasses(cell.column.columnDef.meta))}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </div>
              ))}
            </article>
          ))}
        </div>
      ) : (
        <Table aria-labelledby={titleId} className="border-collapse">
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead key={header.id} colSpan={header.colSpan} scope="col" className={metaClasses(header.column.columnDef.meta)}>
                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header ?? header.column.columnDef.meta?.label, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? Array.from({ length: loadingRows }, (_, index) => (
              <TableRow key={index}>{visibleColumns.map((column) => <TableCell key={column.id}><Skeleton className="h-5 w-full" /></TableCell>)}</TableRow>
            )) : rows.length === 0 ? (
              <TableRow><TableCell colSpan={Math.max(1, visibleColumns.length)} className="h-24 text-center text-muted-foreground">{empty}</TableCell></TableRow>
            ) : rows.map((row) => (
              <TableRow key={row.id} {...rowEvents(row.original)}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className={metaClasses(cell.column.columnDef.meta)}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {pagination && pagination.meta.total > 0 && <CardFooter className="block px-4 py-3"><DataTablePagination {...pagination} /></CardFooter>}
    </Card>
  )
}
