import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import type { PaginationMeta } from '@/types/common'

export function Pagination({
  meta,
  onPageChange,
}: {
  meta: PaginationMeta
  onPageChange: (page: number) => void
}) {
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit))
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1
  const to = Math.min(meta.page * meta.limit, meta.total)

  return (
    <div className="flex items-center justify-between gap-3 px-1 py-1">
      <p className="text-xs text-text-muted">
        {meta.total === 0 ? 'Sin resultados' : `Mostrando ${from} al ${to} de ${meta.total}`}
      </p>
      <div className="flex items-center gap-2">
        <Tooltip content="Página anterior">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={meta.page <= 1}
            onClick={() => onPageChange(meta.page - 1)}
            aria-label="Página anterior"
          >
            <CaretLeftIcon size={16} />
          </Button>
        </Tooltip>
        <span className="text-xs font-medium text-text">
          Página {meta.page} de {totalPages}
        </span>
        <Tooltip content="Página siguiente">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={meta.page >= totalPages}
            onClick={() => onPageChange(meta.page + 1)}
            aria-label="Página siguiente"
          >
            <CaretRightIcon size={16} />
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}
