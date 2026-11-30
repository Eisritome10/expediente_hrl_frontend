import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem } from '@/components/ui/pagination'
import type { PaginationMeta } from '@/types/common'

export interface DataTablePaginationProps {
  meta: PaginationMeta
  onPageChange(page: number): void
}

export function DataTablePagination({ meta, onPageChange }: DataTablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit))
  const page = Math.min(totalPages, Math.max(1, meta.page))
  const from = (page - 1) * meta.limit + 1
  const to = Math.min(page * meta.limit, meta.total)
  const visible = new Set([1, totalPages])
  for (let number = Math.max(1, page - 1); number <= Math.min(totalPages, page + 1); number++) visible.add(number)
  if (page <= 3) for (let number = 1; number <= Math.min(4, totalPages); number++) visible.add(number)
  if (page >= totalPages - 2) for (let number = Math.max(1, totalPages - 3); number <= totalPages; number++) visible.add(number)
  const pages: (number | string)[] = []
  let previous = 0
  for (const number of [...visible].sort((a, b) => a - b)) {
    if (number - previous === 2) pages.push(number - 1)
    else if (number - previous > 2) pages.push(`gap-${number}`)
    pages.push(number)
    previous = number
  }

  return (
    <div data-slot="data-table-pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p data-slot="data-table-pagination-range" className="m-0 text-xs text-muted-foreground font-mono tabular-nums" aria-live="polite">
        {meta.total === 0 ? 'Sin resultados' : `Mostrando ${from} al ${to} de ${meta.total}`}
      </p>
      <Pagination className="mx-0 w-auto" aria-label="Paginación de resultados">
        <PaginationContent className="m-0 flex-wrap p-0 list-none">
          <PaginationItem>
            <Button type="button" variant="ghost" size="icon" aria-label="Ir a la página anterior" disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}><ChevronLeft aria-hidden="true" /></Button>
          </PaginationItem>
          {pages.map((number) => (
            <PaginationItem key={number}>
              {typeof number === 'string' ? <PaginationEllipsis /> : (
                <Button type="button" variant={page === number ? 'outline' : 'ghost'} size="icon"
                  className="font-mono tabular-nums" aria-label={`Ir a la página ${number}`}
                  aria-current={page === number ? 'page' : undefined} onClick={() => onPageChange(number)}>{number}</Button>
              )}
            </PaginationItem>
          ))}
          <PaginationItem>
            <Button type="button" variant="ghost" size="icon" aria-label="Ir a la página siguiente" disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}><ChevronRight aria-hidden="true" /></Button>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
