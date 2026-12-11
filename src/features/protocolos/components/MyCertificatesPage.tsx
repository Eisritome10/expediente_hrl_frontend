import { Alert, Button, Icon, Grid } from '@hrl/core-ui'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '@/components/shared/data-table'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { useClientBatches } from '@/hooks/useClientBatches'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { useDownloadMyCertificate } from '@/features/protocolos/hooks/useDownloadMyCertificate'
import { useMyProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { CertificateValidity, MyCertificateCard, MyCertificateCardSkeleton } from '@/features/protocolos/components/MyProtocolCard'
import { ApiError } from '@/types/common'
import type { MyProtocolSummary } from '@/types/entities'

const PAGE_SIZE = 8
const FETCH_ALL_LIMIT = 100

export function MyCertificatesPage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [page, setPage] = useState(1)
  const download = useDownloadMyCertificate()
  const { data, isPending, isError, error } = useMyProtocolsList({ page: 1, limit: FETCH_ALL_LIMIT })

  const filtered = useMemo(() => data?.data.filter((protocol) => protocol.status === 'FINALIZED') ?? [], [data])
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const meta = { page, limit: PAGE_SIZE, total: filtered.length }
  const isNotLinked = error instanceof ApiError && error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'
  // La lista se trae completa, así que en móvil basta con revelar lotes con scroll infinito.
  const mobileList = useClientBatches(filtered, 'certificates', {
    isPending, isError, hasData: Boolean(data),
  })

  const columns: ColumnDef<MyProtocolSummary>[] = [
    {
      accessorKey: 'expedientNumber', meta: { label: 'Expediente', mono: true },
      cell: ({ row: { original: protocol } }) => (
        <Link data-slot="protocol-expedient-link" className="ex-protocolo-link ex-protocolo-link--strong" to={`/mis-protocolos/${protocol.id}`}
          aria-label={`Ver protocolo ${protocol.expedientNumber}`}>
          {protocol.expedientNumber}
        </Link>
      ),
    },
    {
      accessorKey: 'title', meta: { label: 'Título' },
      cell: ({ row: { original: protocol } }) => <span data-slot="protocol-title" className="ex-protocolo-title-cell">{protocol.title}</span>,
    },
    {
      id: 'validity', meta: { label: 'Vigencia' },
      cell: ({ row: { original: protocol } }) => <CertificateValidity protocol={protocol} />,
    },
    {
      id: 'actions', header: 'Constancia', meta: { label: 'Constancia', align: 'right' },
      cell: ({ row: { original: protocol } }) => (
        <Button type="button" className="ex-protocolo-button" onClick={() => download(protocol)}><Icon name="sh-export" />Descargar constancia</Button>
      ),
    },
  ]

  const empty = (
    <Grid columns={1} gap={2} data-slot="protocol-empty" className="ex-protocolo-empty">
      <strong data-slot="protocol-empty-title" className="ex-protocolo-empty-title">Aún no tienes constancias.</strong>
      <p data-slot="protocol-empty-body" className="ex-protocolo-empty-body">Aparecerán cuando un protocolo tuyo sea finalizado.</p>
    </Grid>
  )

  return (
    <Grid columns={1} gap={5} data-slot="my-certificates" className="ex-protocolo-page">
      {isNotLinked ? (
        <Grid columns={1} gap={2} data-slot="protocol-empty" className="ex-protocolo-empty">
          <strong data-slot="protocol-empty-title" className="ex-protocolo-empty-title">Tu cuenta aún no está vinculada a un investigador</strong>
          <p data-slot="protocol-empty-body" className="ex-protocolo-empty-body">Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador (persona).</p>
        </Grid>
      ) : isError && isDesktop ? (
        <Alert tone="error">No se pudo cargar tu lista de constancias. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : isDesktop ? (
        <DataTable title="Listado" columns={columns} data={visible} getRowId={(protocol) => protocol.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          onRowClick={(protocol) => navigate(`/mis-protocolos/${protocol.id}`)}
          empty={empty}
          pagination={meta.total > 0 ? { meta, onPageChange: setPage } : undefined} />
      ) : (
        <div className="ex-protocolo-mobile-list">
          <InfiniteList list={mobileList}
            renderItem={(protocol) => <MyCertificateCard protocol={protocol} onDownload={download} />}
            renderSkeleton={() => <MyCertificateCardSkeleton />} noun="constancias"
            loadingLabel="Cargando constancias…"
            errorMessage="No se pudo cargar tu lista de constancias. Verifica tu conexión e intenta nuevamente."
            nextErrorMessage="No se pudieron cargar más constancias."
            empty={empty} />
        </div>
      )}
    </Grid>
  )
}
