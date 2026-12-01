import { FilePreviewButton } from './FilePreviewButton'
import { FileVisual } from '@/components/shared/FileVisual'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { useProtocolFileDownload } from '@/features/protocolos/hooks/useProtocolFileDownload'

/** Informes del dictamen que contiene las observaciones elegidas, sin mezclar comités. */
export function ObservationReports({ protocolId, reviewIds }: { protocolId: string; reviewIds: string[] }) {
  const query = useProtocolFiles(protocolId, 'mine')
  const { download, downloading } = useProtocolFileDownload(protocolId, 'mine')
  const reports = (query.data ?? []).filter((file) => file.kind === 'REVIEW_REPORT' && file.reviewId && reviewIds.includes(file.reviewId))
  if (query.isPending) return <div role="status" aria-label="Cargando informes del comité"><Skeleton className="h-14 w-full" /></div>
  if (query.isError) return <div role="alert" className="grid gap-2"><p>No se pudieron cargar los informes del comité.</p><Button type="button" variant="outline" onClick={() => void query.refetch()}>Reintentar informes</Button></div>
  if (!reports.length) return null
  return <section aria-label="Documentos adjuntos del comité" className="grid gap-3"><h3 className="font-semibold">Documentos adjuntos del comité</h3>
    {reports.map((file) => <div key={file.id} className="flex min-w-0 flex-wrap items-center gap-3 border border-border p-3">
      <FileVisual name={file.originalName} />
      <div className="min-w-0 flex-1 basis-40"><p className="font-medium">Informe {file.committee ?? 'del comité'}{!file.current && ' · Versión anterior'}</p><p className="text-xs text-muted-foreground">{new Date(file.createdAt).toLocaleString('es-PE')}</p><p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{file.originalName}</p></div>
      <FilePreviewButton protocolId={protocolId} scope={'mine'} file={file} />
      <Button type="button" variant="outline" className="min-h-11" aria-label={`Descargar informe ${file.committee ?? ''}: ${file.originalName}`} disabled={downloading !== null} onClick={() => void download(file)}><Download aria-hidden="true" />{downloading === file.id ? 'Descargando…' : 'Descargar'}</Button>
    </div>)}
  </section>
}
