import { Button, Grid, Alert, Skeleton } from '@hrl/core-ui'
import { ProtocolFileRow } from '@/features/protocolos/components/ProtocolFileRow'
import { ProtocolFileTile } from '@/features/protocolos/components/ProtocolFileTile'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { documentNameUpperCase } from './document-name'
import { getProtocolErrorMessage } from './protocol-error-messages'
import { groupProtocolFiles, matchProtocolAttachments } from './protocol-file-rules'
import { reviewReportTitle } from './protocol-review-labels'
import type { ProtocolFile, ProtocolStatus } from '@/types/entities'

function fileTitle(file: ProtocolFile): string {
  if (file.kind === 'PROTOCOL') return 'Protocolo'
  if (file.kind === 'REVIEW_REPORT') return reviewReportTitle(file)
  return file.documentName ? documentNameUpperCase(file.documentName) : 'DOCUMENTO ADJUNTO'
}

export function ResearcherProtocolFiles({ protocolId, attachedDocuments, status = 'FINALIZED' }: { protocolId: string; attachedDocuments: string[]; status?: ProtocolStatus }) {
  const query = useProtocolFiles(protocolId, 'mine')
  // Las correcciones se consultan con su detalle e historial en la pestaña Corregir.
  const order = { PROTOCOL: 0, ATTACHMENT: 1, REVIEW_REPORT: 2, CORRECTION_SUBMISSION: 3, CORRECTION_REPORT: 4 }
  const files = (query.data ?? []).filter((file) => file.kind !== 'CORRECTION_SUBMISSION' && file.kind !== 'CORRECTION_REPORT').sort((a, b) => order[a.kind] - order[b.kind])
  const { current, previous } = groupProtocolFiles(files)
  const missingAttachments = matchProtocolAttachments(attachedDocuments, current).filter(({ file }) => !file)
  const rowFiles = current.filter((file) => file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT')
  const reportFiles = current.filter((file) => file.kind !== 'PROTOCOL' && file.kind !== 'ATTACHMENT')
  function tiles(items: ProtocolFile[]) {
    return <Grid as="ul" gap={3} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0 ex-protocolo-expediente--sm-grid-cols-2">{items.map((file) => <li key={file.id}>
      <ProtocolFileTile protocolId={protocolId} scope="mine" file={file} status={status} title={fileTitle(file)} />
    </li>)}</Grid>
  }
  if (query.isPending) return <Grid as="div" gap={3} columns={1} role="status" aria-label="Cargando archivos"><Skeleton height={64} width="100%" /><Skeleton height={64} width="100%" /></Grid>
  if (query.isError) return <div data-slot="alert"><Alert tone="error"><span data-slot="alert-description">{getProtocolErrorMessage(query.error)}<Button className="ex-protocolo-expediente__action" data-slot="button" tone="plain" onClick={() => void query.refetch()}>Reintentar archivos</Button></span></Alert></div>
  return <Grid as="div" gap={4} columns={1}>{current.length ? <Grid as="div" gap={3} columns={1}>
    {rowFiles.length > 0 && <Grid as="ul" gap={3} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0">{rowFiles.map((file) => <li key={file.id}>
      <ProtocolFileRow protocolId={protocolId} scope="mine" file={file} status={status} title={fileTitle(file)} showVersion />
    </li>)}</Grid>}
    {reportFiles.length > 0 && tiles(reportFiles)}
  </Grid> : <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--py-4 ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">Todavía no hay archivos vigentes registrados. Los documentos aparecerán aquí cuando la oficina o el comité los adjunten.</p>}
    {missingAttachments.length > 0 && <Grid as="ul" gap={3} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0 ex-protocolo-expediente--sm-grid-cols-2">{missingAttachments.map(({ documentName }) => <Grid as="li" gap={1} columns={1} key={documentName} className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--bg-muted ex-protocolo-expediente--p-3"><p className="ex-protocolo-expediente__reset ex-protocolo-expediente--break-words ex-protocolo-expediente--text-sm ex-protocolo-expediente--font-medium">{documentNameUpperCase(documentName)}</p><p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">Sin archivo</p></Grid>)}</Grid>}
    {previous.length > 0 && <details className="ex-protocolo-expediente--border-t ex-protocolo-expediente--border-border ex-protocolo-expediente--pt-4"><summary className="ex-protocolo-expediente__summary ex-protocolo-expediente--cursor-pointer ex-protocolo-expediente--py-2 ex-protocolo-expediente--font-medium ex-protocolo-expediente--focus-visible-outline-2 ex-protocolo-expediente--focus-visible-outline-ring">Versiones anteriores ({previous.length})</summary>{tiles(previous)}</details>}
  </Grid>
}
