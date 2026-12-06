import type { ProtocolFilesScope } from '@/api/protocol-files'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { ProtocolFileRow } from './ProtocolFileRow'

/** Informes del dictamen que contiene las observaciones elegidas, sin mezclar comités. */
export function ObservationReports({ protocolId, reviewIds, scope = 'mine' }: { protocolId: string; reviewIds: string[]; scope?: ProtocolFilesScope }) {
  const query = useProtocolFiles(protocolId, scope)
  const reports = (query.data ?? []).filter((file) => file.kind === 'REVIEW_REPORT' && file.reviewId && reviewIds.includes(file.reviewId))
  if (query.isPending) return <div role="status" aria-label="Cargando informes del comité"><Skeleton className="h-14 w-full" /></div>
  if (query.isError) return <div role="alert" className="grid gap-2"><p>No se pudieron cargar los informes del comité.</p><Button type="button" variant="outline" onClick={() => void query.refetch()}>Reintentar informes</Button></div>
  if (!reports.length) return null
  return <section aria-label="Documentos adjuntos del comité" className="grid gap-3"><h3 className="font-semibold">Documentos adjuntos del comité</h3>
    {reports.map((file) => <ProtocolFileRow key={file.id} protocolId={protocolId} scope={scope} file={file} status="FINALIZED" title={`Informe ${file.committee ?? 'del comité'}${!file.current ? ' · Versión anterior' : ''}`} />)}
  </section>
}
