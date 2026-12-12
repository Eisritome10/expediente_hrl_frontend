import { useLayoutEffect, useRef } from 'react'
import { Pagination, Stack } from '@hrl/core-ui'
import type { PaginationMeta } from '@/types/common'

export interface DataTablePaginationProps {
  meta: PaginationMeta
  onPageChange(page: number): void
  onPerPageChange?(perPage: number): void
  pageSizes?: number[]
}

export const DEFAULT_PAGE_SIZES = [8, 15, 25, 50]

export function DataTablePagination({ meta, onPageChange, onPerPageChange, pageSizes }: DataTablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit))
  const page = Math.min(totalPages, Math.max(1, meta.page))
  const from = (page - 1) * meta.limit + 1
  const to = Math.min(page * meta.limit, meta.total)
  const containerRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const buttons = containerRef.current?.querySelectorAll<HTMLButtonElement>('.hrl-pag__btn')
    buttons?.forEach((button, index) => {
      if (button.getAttribute('aria-hidden') === 'true') return
      button.setAttribute('aria-label', index === 0 ? 'Ir a la página anterior'
        : index === buttons.length - 1 ? 'Ir a la página siguiente' : `Ir a la página ${button.textContent?.trim()}`)
    })
  })

  return (
    <nav ref={containerRef} aria-label="Paginación de resultados" data-slot="data-table-pagination" className="ex-data-table-pagination">
      <Stack direction="row" wrap align="center" justify="between" gap={3}>
        <p data-slot="data-table-pagination-range" className="ex-data-table-pagination__range" aria-live="polite">
          {meta.total === 0 ? 'Sin resultados' : `Mostrando ${from} al ${to} de ${meta.total}`}
        </p>
        <Pagination page={page} totalPages={totalPages} perPage={meta.limit} totalItems={meta.total} onChange={onPageChange} onPerPageChange={onPerPageChange} sizes={pageSizes ?? (onPerPageChange ? DEFAULT_PAGE_SIZES : undefined)} />
      </Stack>
    </nav>
  )
}
