import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/status-badge'
import { DataTable } from '@/components/shared/data-table'
import { useDownloadMyCertificate } from '@/features/protocolos/hooks/useDownloadMyCertificate'
import { useMyProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { getCertificateValidity, formatCertificateExpiry, CERTIFICATE_EXPIRY_WARNING_DAYS } from '@/lib/certificate-validity'
import { ApiError } from '@/types/common'
import type { MyProtocolSummary } from '@/types/entities'

const PAGE_SIZE = 8
const FETCH_ALL_LIMIT = 100

export function MyCertificatesPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const download = useDownloadMyCertificate()
  const { data, isPending, isError, error } = useMyProtocolsList({ page: 1, limit: FETCH_ALL_LIMIT })

  const filtered = useMemo(() => data?.data.filter((protocol) => protocol.status === 'FINALIZED') ?? [], [data])
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const meta = { page, limit: PAGE_SIZE, total: filtered.length }
  const isNotLinked = error instanceof ApiError && error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'

  const columns: ColumnDef<MyProtocolSummary>[] = [
    {
      accessorKey: 'expedientNumber', meta: { label: 'Expediente', mono: true },
      cell: ({ row: { original: protocol } }) => (
        <Link data-slot="protocol-expedient-link" className="font-mono font-semibold tabular-nums whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4" to={`/mis-protocolos/${protocol.id}`}
          aria-label={`Ver protocolo ${protocol.expedientNumber}`}>
          {protocol.expedientNumber}
        </Link>
      ),
    },
    {
      accessorKey: 'title', meta: { label: 'Título' },
      cell: ({ row: { original: protocol } }) => <span data-slot="protocol-title" className="line-clamp-2 min-w-48 max-w-72 whitespace-normal max-sm:block max-sm:overflow-visible">{protocol.title}</span>,
    },
    {
      id: 'validity', meta: { label: 'Vigencia' },
      cell: ({ row: { original: protocol } }) => {
        if (!protocol.ethicsCertificate) return <span data-slot="certificate-meta" className="font-mono text-2xs text-muted-foreground tabular-nums [overflow-wrap:anywhere]">No disponible</span>
        const validity = getCertificateValidity(protocol.ethicsCertificate)
        const tone = validity.expired ? 'danger' : validity.daysRemaining <= CERTIFICATE_EXPIRY_WARNING_DAYS ? 'warning' : 'success'
        const label = validity.expired ? 'Vencida' : validity.daysRemaining <= CERTIFICATE_EXPIRY_WARNING_DAYS ? 'Por vencer' : 'Vigente'
        return (
          <div data-slot="certificate-validity" className="flex flex-col items-start gap-1">
            <StatusBadge tone={tone}>{label}</StatusBadge>
            <span data-slot="certificate-meta" className="font-mono text-2xs text-muted-foreground tabular-nums [overflow-wrap:anywhere]">{formatCertificateExpiry(validity, protocol.ethicsCertificate.expiresAt)}</span>
          </div>
        )
      },
    },
    {
      id: 'actions', header: 'Constancia', meta: { label: 'Constancia', align: 'right' },
      cell: ({ row: { original: protocol } }) => (
        <Button onClick={() => download(protocol)}><Download aria-hidden="true" />Descargar constancia</Button>
      ),
    },
  ]

  return (
    <div data-slot="my-certificates" className="mx-auto grid w-full max-w-6xl min-w-0 gap-5 text-sm">
      {isNotLinked ? (
        <div data-slot="protocol-empty" className="grid gap-2 py-8 text-left">
          <strong data-slot="protocol-empty-title" className="text-sm font-semibold">Tu cuenta aún no está vinculada a un investigador</strong>
          <p data-slot="protocol-empty-body" className="m-0 max-w-prose text-sm text-muted-foreground">Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador (persona).</p>
        </div>
      ) : isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar tu lista de constancias. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable title="Listado" columns={columns} data={visible} getRowId={(protocol) => protocol.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          onRowClick={(protocol) => navigate(`/mis-protocolos/${protocol.id}`)}
          empty={<div data-slot="protocol-empty" className="grid gap-2 py-8 text-left">
            <strong data-slot="protocol-empty-title" className="text-sm font-semibold">Aún no tienes constancias.</strong>
            <p data-slot="protocol-empty-body" className="m-0 max-w-prose text-sm text-muted-foreground">Aparecerán cuando un protocolo tuyo sea finalizado.</p>
          </div>}
          pagination={meta.total > 0 ? { meta, onPageChange: setPage } : undefined} />
      )}
    </div>
  )
}
