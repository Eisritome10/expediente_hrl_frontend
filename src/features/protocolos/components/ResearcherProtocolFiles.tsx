import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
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
    return <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">{items.map((file) => <li key={file.id}>
      <ProtocolFileTile protocolId={protocolId} scope="mine" file={file} status={status} title={fileTitle(file)} />
    </li>)}</ul>
  }
  if (query.isPending) return <div role="status" aria-label="Cargando archivos" className="grid gap-3"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>
  if (query.isError) return <Alert variant="destructive"><AlertDescription>{getProtocolErrorMessage(query.error)}<Button variant="ghost" onClick={() => void query.refetch()}>Reintentar archivos</Button></AlertDescription></Alert>
  return <div className="grid gap-4">{current.length ? <div className="grid gap-3">
    {rowFiles.length > 0 && <ul className="m-0 grid list-none gap-3 p-0">{rowFiles.map((file) => <li key={file.id}>
      <ProtocolFileRow protocolId={protocolId} scope="mine" file={file} status={status} title={fileTitle(file)} showVersion />
    </li>)}</ul>}
    {reportFiles.length > 0 && tiles(reportFiles)}
  </div> : <p className="py-4 text-sm text-muted-foreground">Todavía no hay archivos vigentes registrados. Los documentos aparecerán aquí cuando la oficina o el comité los adjunten.</p>}
    {missingAttachments.length > 0 && <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">{missingAttachments.map(({ documentName }) => <li key={documentName} className="grid min-w-0 gap-1 bg-muted p-3"><p className="break-words text-sm font-medium">{documentNameUpperCase(documentName)}</p><p className="text-sm text-muted-foreground">Sin archivo</p></li>)}</ul>}
    {previous.length > 0 && <details className="border-t border-border pt-4"><summary className="cursor-pointer py-2 font-medium focus-visible:outline-2 focus-visible:outline-ring">Versiones anteriores ({previous.length})</summary>{tiles(previous)}</details>}
  </div>
}
