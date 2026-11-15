import { Pagination, Stack } from '@hrl/core-ui'
import type { PaginationMeta } from '@/types/common'

export function ListPagination({ meta, onPageChange }: {
  meta: PaginationMeta
  onPageChange: (page: number) => void
}) {
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit))
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1
  const to = Math.min(meta.page * meta.limit, meta.total)

  return (
    <Stack gap={2} className="ex-list-pagination">
      {/* hrl-nativo: rango de resultados del servidor; Pagination solo muestra un contador de páginas. */}
      <p className="ex-list-pagination-range">
        {meta.total === 0 ? 'Sin resultados' : `Mostrando ${from} al ${to} de ${meta.total}`}
      </p>
      <Pagination page={meta.page} totalPages={totalPages} perPage={meta.limit}
        totalItems={meta.total} onChange={onPageChange} />
    </Stack>
  )
}

// Conserva también el nombre anterior para que un consumidor solo cambie la ruta del import.
export { ListPagination as Pagination }
