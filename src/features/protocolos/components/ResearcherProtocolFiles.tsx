import { FilePreviewButton } from './FilePreviewButton'
import { FileVisual } from '@/components/shared/FileVisual'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { useProtocolFileDownload } from '@/features/protocolos/hooks/useProtocolFileDownload'
import { getProtocolErrorMessage } from './protocol-error-messages'
import { formatReviewDate } from './protocol-review-labels'
import { groupProtocolFiles, matchProtocolAttachments } from './protocol-file-rules'
import type { ProtocolFile } from '@/types/entities'

export function ResearcherProtocolFiles({ protocolId, attachedDocuments }: { protocolId: string; attachedDocuments: string[] }) {
  const query = useProtocolFiles(protocolId, 'mine')
  const { download, downloading } = useProtocolFileDownload(protocolId, 'mine')
  // Las correcciones se consultan con su detalle e historial en la pestaña Corregir.
  const order = { PROTOCOL: 0, ATTACHMENT: 1, REVIEW_REPORT: 2, CORRECTION_SUBMISSION: 3, CORRECTION_REPORT: 4 }
  const files = (query.data ?? []).filter((file) => file.kind !== 'CORRECTION_SUBMISSION' && file.kind !== 'CORRECTION_REPORT').sort((a, b) => order[a.kind] - order[b.kind])
  const { current, previous } = groupProtocolFiles(files)
  const missingAttachments = matchProtocolAttachments(attachedDocuments, current).filter(({ file }) => !file)
  function rows(items: ProtocolFile[]) {
    return <ul className="m-0 grid list-none divide-y divide-border p-0">{items.map((file) => <li key={file.id} className="flex min-w-0 flex-wrap items-center gap-3 py-4">
      <FileVisual name={file.originalName} />
      <div className="grid min-w-0 flex-1 basis-40 gap-1"><p className="font-medium [overflow-wrap:anywhere]">{file.kind === 'PROTOCOL' ? 'Protocolo' : file.kind === 'REVIEW_REPORT' ? `Informe de observaciones${file.committee ? ` · ${file.committee}` : ''}` : file.documentName ?? 'Documento adjunto'}</p><p className="text-muted-foreground [overflow-wrap:anywhere]">{file.originalName}</p><p className="text-xs text-muted-foreground">{formatReviewDate(file.createdAt)} · {file.sizeBytes < 1024 * 1024 ? `${Math.max(1, Math.ceil(file.sizeBytes / 1024))} KB` : `${(file.sizeBytes / 1024 / 1024).toFixed(1)} MB`}</p></div>
      <FilePreviewButton protocolId={protocolId} scope={'mine'} file={file} />
      <Button type="button" variant="outline" className="min-h-11" disabled={downloading !== null} aria-label={`Descargar ${file.originalName}, ${file.createdAt}`} onClick={() => void download(file)}><Download aria-hidden="true" />{downloading === file.id ? 'Descargando…' : 'Descargar'}</Button>
    </li>)}</ul>
  }
  if (query.isPending) return <div role="status" aria-label="Cargando archivos" className="grid gap-3"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>
  if (query.isError) return <Alert variant="destructive"><AlertDescription>{getProtocolErrorMessage(query.error)}<Button variant="ghost" onClick={() => void query.refetch()}>Reintentar archivos</Button></AlertDescription></Alert>
  return <div className="grid gap-4">{current.length ? rows(current) : <p className="py-4 text-muted-foreground">Todavía no hay archivos vigentes registrados. Los documentos aparecerán aquí cuando la oficina o el comité los adjunten.</p>}
    {missingAttachments.length > 0 && <ul className="m-0 grid list-none divide-y divide-border p-0">{missingAttachments.map(({ documentName }) => <li key={documentName} className="grid gap-1 py-4"><p className="break-words font-medium">{documentName}</p><p className="text-muted-foreground">Sin archivo</p></li>)}</ul>}
    {previous.length > 0 && <details className="border-t border-border pt-4"><summary className="cursor-pointer py-2 font-medium focus-visible:outline-2 focus-visible:outline-ring">Versiones anteriores ({previous.length})</summary>{rows(previous)}</details>}
  </div>
}
