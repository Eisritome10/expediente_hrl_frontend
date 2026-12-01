import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ProtocolFilters } from './ProtocolFilters'
import { DataTable, DataTableToolbar } from '@/components/shared/data-table'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useMyProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { RESEARCHER_STAGE_HINT } from '@/features/protocolos/components/protocol-status'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import { ApiError } from '@/types/common'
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

function formatDate(isoDate: string) {
  return new Date(isoDate).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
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
        <Link data-slot="protocol-expedient-link" className="font-mono font-semibold tabular-nums whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4" to={`/mis-protocolos/${protocol.id}`}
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
      cell: ({ row: { original: protocol } }) => <span data-slot="protocol-title" className="line-clamp-2 min-w-48 max-w-72 whitespace-normal max-sm:block max-sm:overflow-visible">{protocol.title}</span>,
    },
    {
      accessorKey: 'stage', meta: { label: 'Estado' },
      cell: ({ row: { original: protocol } }) => (
        <div data-slot="protocol-status" className="flex flex-col items-start gap-1">
          <ProtocolStatusBadge stage={protocol.stage} />
          <span data-slot="protocol-status-hint" className="block max-w-60 whitespace-normal text-2xs leading-relaxed text-muted-foreground">{RESEARCHER_STAGE_HINT[protocol.stage]}</span>
        </div>
      ),
    },
    {
      accessorKey: 'principalInvestigator', meta: { label: 'Investigador principal' },
      cell: ({ row: { original: protocol } }) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`,
    },
    { accessorKey: 'receptionDate', meta: { label: 'Recepción', mono: true }, cell: ({ row: { original: protocol } }) => formatDate(protocol.receptionDate) },
  ]

  return (
    <div data-slot="my-protocols" className="mx-auto grid w-full max-w-6xl min-w-0 gap-5 text-sm">
      {isNotLinked ? (
        <div data-slot="protocol-empty" className="grid gap-2 py-8 text-left">
          <strong data-slot="protocol-empty-title" className="text-sm font-semibold">Tu cuenta aún no está vinculada a un investigador</strong>
          <p data-slot="protocol-empty-body" className="m-0 max-w-prose text-sm text-muted-foreground">Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador (persona).</p>
        </div>
      ) : isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar tu lista de protocolos. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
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
              <div data-slot="protocol-empty" className="grid gap-2 py-8 text-left">
                <strong data-slot="protocol-empty-title" className="text-sm font-semibold">Ningún protocolo coincide</strong>
                <p data-slot="protocol-empty-body" className="m-0 max-w-prose text-sm text-muted-foreground">Prueba con otro término de búsqueda o quita los filtros de comité y estado.</p>
              </div>
            ) : (
              <div data-slot="protocol-empty" className="grid gap-2 py-8 text-left">
                <strong data-slot="protocol-empty-title" className="text-sm font-semibold">Aún no participas en ningún protocolo</strong>
                <p data-slot="protocol-empty-body" className="m-0 max-w-prose text-sm text-muted-foreground">Cuando la oficina de investigación te registre como parte de un protocolo, aparecerá en esta lista con su estado.</p>
              </div>
            )}
            pagination={meta ? { meta, onPageChange: setPage } : undefined} />
        </>
      )}
    </div>
  )
}
