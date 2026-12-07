import { Alert, Stack, Grid } from '@hrl/core-ui'
import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { ProtocolFilters } from './ProtocolFilters'
import { DataTable, DataTableToolbar } from '@/components/shared/data-table'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useMyProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { RESEARCHER_STAGE_HINT } from '@/features/protocolos/components/protocol-status'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import { ApiError } from '@/types/common'
import { formatDateOnly } from '@/lib/date-format'
import type { Committee, ProtocolStage, ProtocolSummary } from '@/types/entities'

const PAGE_SIZE = 8
const FETCH_ALL_LIMIT = 100

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

function matchesSearch(protocol: ProtocolSummary, term: string) {
  const query = normalize(term)
  if (!query) return true
  const principal = `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`
  return (
    normalize(protocol.expedientNumber).includes(query) ||
    normalize(protocol.title).includes(query) ||
    normalize(principal).includes(query)
  )
}

export function MyProtocolsPage() {
  const navigate = useNavigate()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [committee, setCommittee] = useState<Committee | ''>('')
  const [stage, setStage] = useState<ProtocolStage | ''>('')

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0
  const isFiltering = isSearching || Boolean(committee || stage)

  // Los filtros y la paginación van al servidor; solo la búsqueda se realiza en cliente (hasta 100).
  const { data, isPending, isError, error } = useMyProtocolsList({
    page: isSearching ? 1 : page,
    limit: isSearching ? FETCH_ALL_LIMIT : PAGE_SIZE,
    committee: committee || undefined,
    stage: stage || undefined,
  })

  const filtered = useMemo(
    () =>
      isSearching && data
        ? data.data.filter((protocol) => matchesSearch(protocol, searchTerm))
        : null,
    [isSearching, data, searchTerm],
  )

  const visible = isSearching ? (filtered ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : (data?.data ?? [])
  const meta = isSearching ? { page, limit: PAGE_SIZE, total: filtered?.length ?? 0 } : data?.meta

  const resetPage = () => setPage(1)
  const isNotLinked = error instanceof ApiError && error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'

  const columns: ColumnDef<ProtocolSummary>[] = [
    {
      accessorKey: 'expedientNumber', meta: { label: 'Expediente', mono: true },
      cell: ({ row: { original: protocol } }) => (
        <Link data-slot="protocol-expedient-link" className="ex-protocolo-link ex-protocolo-link--strong" to={`/mis-protocolos/${protocol.id}`}
          aria-label={`Ver protocolo ${protocol.expedientNumber}`}
          onKeyDown={(event) => {
            if (event.key === ' ') { event.preventDefault(); event.currentTarget.click() }
          }}>
          {protocol.expedientNumber}
        </Link>
      ),
    },
    {
      accessorKey: 'title', meta: { label: 'Título' },
      cell: ({ row: { original: protocol } }) => <span data-slot="protocol-title" className="ex-protocolo-title-cell">{protocol.title}</span>,
    },
    {
      accessorKey: 'stage', meta: { label: 'Estado' },
      cell: ({ row: { original: protocol } }) => (
        <Stack align="start" gap={1} data-slot="protocol-status" className="ex-protocolo-status">
          <ProtocolStatusBadge stage={protocol.stage} />
          <span data-slot="protocol-status-hint" className="ex-protocolo-status-hint">{RESEARCHER_STAGE_HINT[protocol.stage]}</span>
        </Stack>
      ),
    },
    {
      accessorKey: 'principalInvestigator', meta: { label: 'Investigador principal' },
      cell: ({ row: { original: protocol } }) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`,
    },
    { accessorKey: 'receptionDate', meta: { label: 'Recepción', mono: true }, cell: ({ row: { original: protocol } }) => formatDateOnly(protocol.receptionDate) },
  ]

  return (
    <Grid columns={1} gap={5} data-slot="my-protocols" className="ex-protocolo-page">
      {isNotLinked ? (
        <Grid columns={1} gap={2} data-slot="protocol-empty" className="ex-protocolo-empty">
          <strong data-slot="protocol-empty-title" className="ex-protocolo-empty-title">Tu cuenta aún no está vinculada a un investigador</strong>
          <p data-slot="protocol-empty-body" className="ex-protocolo-empty-body">Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador (persona).</p>
        </Grid>
      ) : isError ? (
        <Alert tone="error">No se pudo cargar tu lista de protocolos. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <>
          <DataTableToolbar search={{
            inputRef: searchRef, value: searchInput,
            onChange: (value) => { setSearchInput(value); resetPage() },
            label: 'Buscar protocolo', placeholder: 'Buscar por expediente, título o investigador',
          }}>
            <ProtocolFilters committee={committee} stage={stage} onChange={(nextCommittee, nextStage) => {
              setCommittee(nextCommittee); setStage(nextStage); resetPage()
            }} />
          </DataTableToolbar>

          <DataTable title="Listado" columns={columns} data={visible} getRowId={(protocol) => protocol.id}
            loading={isPending} loadingRows={PAGE_SIZE}
            onRowClick={(protocol) => navigate(`/mis-protocolos/${protocol.id}`)}
            empty={isFiltering ? (
              <Grid columns={1} gap={2} data-slot="protocol-empty" className="ex-protocolo-empty">
                <strong data-slot="protocol-empty-title" className="ex-protocolo-empty-title">Ningún protocolo coincide</strong>
                <p data-slot="protocol-empty-body" className="ex-protocolo-empty-body">Prueba con otro término de búsqueda o quita los filtros de comité y estado.</p>
              </Grid>
            ) : (
              <Grid columns={1} gap={2} data-slot="protocol-empty" className="ex-protocolo-empty">
                <strong data-slot="protocol-empty-title" className="ex-protocolo-empty-title">Aún no participas en ningún protocolo</strong>
                <p data-slot="protocol-empty-body" className="ex-protocolo-empty-body">Cuando la oficina de investigación te registre como parte de un protocolo, aparecerá en esta lista con su estado.</p>
              </Grid>
            )}
            pagination={meta ? { meta, onPageChange: setPage } : undefined} />
        </>
      )}
    </Grid>
  )
}
