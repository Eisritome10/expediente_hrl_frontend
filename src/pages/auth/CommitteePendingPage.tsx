import { formatDateOnly } from '@/lib/date-format'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Switch } from '@/components/ui/switch'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import { ProtocolCommitteeBadge } from '@/features/protocolos/components/ProtocolCommitteeBadge'
import { DEFAULT_PROTOCOL_LIST_FILTERS } from '@/features/protocolos/components/protocol-list-filters'
import { buildProtocolListQuery, canIncludeReviewed } from '@/features/protocolos/components/protocol-list-query'
import { DataTable, DataTableToolbar } from '@/components/shared/data-table'
import { useId, useState } from 'react'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { Protocol } from '@/types/entities'

const PAGE_SIZE = 8

export function CommitteePendingPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const roles = [user?.role, ...(user?.roles ?? [])]
  const showReviewedSwitch = canIncludeReviewed(roles)
  const includeReviewed = showReviewedSwitch && params.get('revisados') === '1'
  const reviewedSwitchId = useId()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const searchTerm = useDebouncedValue(search, 300)
  const queryFilters = buildProtocolListQuery(DEFAULT_PROTOCOL_LIST_FILTERS, {
    search: searchTerm.trim() || undefined, range: {}, includeReviewed, roles,
  })
  const { data, isPending, isError } = useProtocolsList({ page, limit: PAGE_SIZE, ...queryFilters })
  const columns: ColumnDef<Protocol>[] = [
    { accessorKey: 'expedientNumber', meta: { label: 'Expediente', mono: true }, cell: ({ row: { original: protocol } }) => <Link data-slot="protocol-expedient-link" className="font-mono font-semibold tabular-nums whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4" to={`/comite/${protocol.id}`}>{protocol.expedientNumber}</Link> },
    { accessorKey: 'title', meta: { label: 'Título' }, cell: ({ row: { original: protocol } }) => <span data-slot="protocol-title" className="line-clamp-2 min-w-48 max-w-72 whitespace-normal max-sm:block max-sm:overflow-visible">{protocol.title}</span> },
    { accessorKey: 'stage', meta: { label: 'Estado' }, cell: ({ row: { original: protocol } }) => <div className="flex flex-col items-start gap-1"><ProtocolStatusBadge stage={protocol.stage} />{user?.role === 'CIEI' && protocol.status !== 'FINALIZED' && (!protocol.riskLevel || !protocol.reviewType) && <span className="text-2xs text-warning-foreground">Falta evaluación ética</span>}</div> },
    { accessorKey: 'currentCommittee', meta: { label: 'Comité' }, cell: ({ row: { original: protocol } }) => <ProtocolCommitteeBadge currentCommittee={protocol.currentCommittee} /> },
    { accessorKey: 'principalInvestigator', meta: { label: 'Investigador principal' }, cell: ({ row: { original: protocol } }) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}` },
    { accessorKey: 'receptionDate', meta: { label: 'Recepción', mono: true }, cell: ({ row: { original: protocol } }) => formatDateOnly(protocol.receptionDate) },
  ]
  return <div data-slot="committee-pending" className="mx-auto grid w-full max-w-6xl min-w-0 gap-5 text-sm">
    {showReviewedSwitch && <label htmlFor={reviewedSwitchId} className="flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-none text-sm">
      <Switch id={reviewedSwitchId} checked={includeReviewed} onCheckedChange={(checked) => {
        setPage(1)
        setParams((current) => {
          const query = new URLSearchParams(current)
          if (checked) query.set('revisados', '1')
          else query.delete('revisados')
          return query
        })
      }} />
      Incluir ya revisados por mí
    </label>}
    <DataTableToolbar search={{
      value: search, onChange: (value) => { setSearch(value.slice(0, 150)); setPage(1) },
      label: 'Buscar protocolo', placeholder: 'Buscar por expediente, título o investigador principal',
    }} />
    {isError ? <Alert variant="destructive"><AlertDescription>No se pudieron cargar los protocolos del comité.</AlertDescription></Alert> :
      <DataTable title="Protocolos" columns={columns} data={data?.data ?? []} getRowId={(protocol) => protocol.id}
        loading={isPending} loadingRows={PAGE_SIZE}
        empty={<div data-slot="protocol-empty" className="grid gap-2 py-8 text-left">
          <strong data-slot="protocol-empty-title" className="text-sm font-semibold">{searchTerm.trim() ? 'No se encontraron protocolos.' : 'No hay protocolos en esta área.'}</strong>
          <p data-slot="protocol-empty-body" className="m-0 max-w-prose text-sm text-muted-foreground">{searchTerm.trim() ? 'Prueba con otros términos de búsqueda.' : 'Los protocolos asignados al comité aparecerán aquí.'}</p>
        </div>}
        onRowClick={(protocol) => navigate(`/comite/${protocol.id}`)}
        pagination={data?.meta ? { meta: data.meta, onPageChange: setPage } : undefined} />}
  </div>
}
