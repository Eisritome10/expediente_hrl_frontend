import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Badge, Button, EmptyState, Stack, type Column } from '@hrl/core-ui'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDownloadMyCertificate } from '@/hooks/useDownloadMyCertificate'
import { useMyProtocolsList } from '@/hooks/useProtocols'
import { getCertificateValidity, formatCertificateExpiry, CERTIFICATE_EXPIRY_WARNING_DAYS } from '@/lib/certificate-validity'
import { ApiError } from '@/types/common'
import type { MyProtocolSummary } from '@/types/entities'

const PAGE_SIZE = 6
const FETCH_ALL_LIMIT = 100

export function MyCertificatesPage() {
  const [page, setPage] = useState(1)
  const download = useDownloadMyCertificate()
  const { data, isPending, isError, error } = useMyProtocolsList({ page: 1, limit: FETCH_ALL_LIMIT })

  const filtered = useMemo(() => data?.data.filter((protocol) => protocol.status === 'FINALIZED') ?? [], [data])
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const meta = { page, limit: PAGE_SIZE, total: filtered.length }
  const isNotLinked = error instanceof ApiError && error.body?.errorCode === 'RESEARCHER_ACCOUNT_NOT_LINKED'

  const columns: Column<MyProtocolSummary>[] = [
    {
      key: 'expedientNumber', label: 'Expediente',
      render: (protocol) => (
        <Link className="ex-protocol-list-link" to={`/mis-protocolos/${protocol.id}`}
          aria-label={`Ver protocolo ${protocol.expedientNumber}`}>
          {protocol.expedientNumber}
        </Link>
      ),
    },
    {
      key: 'title', label: 'Título',
      // hrl-nativo: título de dominio limitado a dos líneas en la celda del kit.
      render: (protocol) => <span className="ex-protocol-list-title ex-protocol-list-title-wrap">{protocol.title}</span>,
    },
    {
      key: 'validity', label: 'Vigencia',
      render: (protocol) => {
        if (!protocol.ethicsCertificate) return <span className="ex-protocol-meta">No disponible</span>
        const validity = getCertificateValidity(protocol.ethicsCertificate)
        const tone = validity.expired ? 'crit' : validity.daysRemaining <= CERTIFICATE_EXPIRY_WARNING_DAYS ? 'warn' : 'ok'
        const label = validity.expired ? 'Vencida' : validity.daysRemaining <= CERTIFICATE_EXPIRY_WARNING_DAYS ? 'Por vencer' : 'Vigente'
        return (
          <Stack gap={1} align="start">
            <Badge tone={tone} label={label} />
            <span className="ex-protocol-meta">{formatCertificateExpiry(validity)}</span>
          </Stack>
        )
      },
    },
    {
      key: 'certificate', label: 'Constancia', align: 'right',
      render: (protocol) => (
        <Button onClick={() => download(protocol)} icon="sh-export">Descargar constancia</Button>
      ),
    },
  ]

  return (
    <Stack gap={5}>
      {isNotLinked ? (
        // GAP-ICON: LinkBreakIcon -> sh-close
        <EmptyState icon="sh-close" title="Tu cuenta aún no está vinculada a un investigador"
          body="Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador (persona)." />
      ) : isError ? (
        <Alert tone="error">No se pudo cargar tu lista de constancias. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard title="Listado" columns={columns} rows={visible} rowKey={(protocol) => protocol.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          bodyClassName="ex-protocol-list-table" rowClass={() => 'ex-protocol-list-row'}
          onBodyClick={(event) => {
            if (!(event.target instanceof Element) || event.target.closest('a, button')) return
            event.target.closest('tbody tr')?.querySelector<HTMLAnchorElement>('a')?.click()
          }}
          empty={<EmptyState icon="sh-doc" title="Aún no tienes constancias."
            body="Aparecerán cuando un protocolo tuyo sea finalizado." />}
          pagination={meta.total > 0 ? { meta, onPageChange: setPage } : undefined} />
      )}
    </Stack>
  )
}
