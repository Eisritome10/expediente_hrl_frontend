import { Button, Skeleton, Stack } from '@hrl/core-ui'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { ProtocolFileRow } from './ProtocolFileRow'

/** Informes del dictamen que contiene las observaciones elegidas, sin mezclar comités. */
export function ObservationReports({ protocolId, reviewIds, scope = 'mine', onlyReplaced = false }: { protocolId: string; reviewIds: string[]; scope?: ProtocolFilesScope; onlyReplaced?: boolean }) {
  const query = useProtocolFiles(protocolId, scope)
  const reports = (query.data ?? []).filter((file) => file.kind === 'REVIEW_REPORT'
    && file.reviewId
    && reviewIds.includes(file.reviewId)
    && (!onlyReplaced || file.replacedAt != null))
  if (query.isPending) return <div role="status" aria-label="Cargando informes del comité"><Skeleton height={56} /></div>
  if (query.isError) return <Stack role="alert" className="ex-protocolo-observations__fields"><p className="ex-protocolo-observations__text">No se pudieron cargar los informes del comité.</p><Button type="button" tone="ghost" className="ex-protocolo-observations__action" onClick={() => void query.refetch()}>Reintentar informes</Button></Stack>
  if (!reports.length) return null
  const title = onlyReplaced ? 'Versiones anteriores del informe' : 'Documentos adjuntos del comité'
  return <section aria-label={title} className="ex-protocolo-observations__section"><h3 className="ex-protocolo-observations__title">{title}</h3>
    {reports.map((file) => <ProtocolFileRow key={file.id} protocolId={protocolId} scope={scope} file={file} status="FINALIZED" title={`Informe ${file.committee ?? 'del comité'}${file.replacedAt != null ? ' · Versión anterior' : ''}`} />)}
  </section>
}
