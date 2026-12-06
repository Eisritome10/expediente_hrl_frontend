import { useCallback, useRef, useState } from 'react'
import { Download, EllipsisVertical, Eye, Pencil, Trash2 } from 'lucide-react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileVisual } from '@/components/shared/FileVisual'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { FileViewerDialog } from '@/features/protocolos/components/FileViewerDialog'
import { ProtocolFileDialog } from '@/features/protocolos/components/ProtocolFileDialog'
import { canManageProtocolFiles, deleteLabelFor, fileRowActions, formatFileSize, viewerKind } from '@/features/protocolos/components/protocol-file-rules'
import { useProtocolFileDownload } from '@/features/protocolos/hooks/useProtocolFileDownload'
import { useDeleteProtocolFile } from '@/features/protocolos/hooks/useProtocolFiles'
import { useAuth } from '@/hooks/useAuth'
import { formatReviewDate } from './protocol-review-labels'
import type { ProtocolFile, ProtocolStatus } from '@/types/entities'

/** Fila de archivo con acciones explícitas para el protocolo vigente y sus adjuntos. */
export function ProtocolFileRow({ protocolId, scope, file, status, title, showVersion = false, onEditReview }: {
  protocolId: string
  scope: ProtocolFilesScope
  file: ProtocolFile
  status: ProtocolStatus
  title?: string
  showVersion?: boolean
  onEditReview?: () => void
}) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [viewing, setViewing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const pendingAction = useRef<(() => void) | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const deleteMutation = useDeleteProtocolFile(protocolId)
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  const load = useCallback(() => downloadProtocolFile(protocolId, file.id, scope), [protocolId, file.id, scope])
  const editable = canManageProtocolFiles(user, status)
    && scope === 'staff'
    && file.current
    && (file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT')
  const viewable = viewerKind(file.originalName) !== null
  const deleteLabel = deleteLabelFor(file.removal)
  const actions = fileRowActions({ editable, viewable, removal: file.removal })
  const canEditReview = Boolean(onEditReview) && file.kind === 'REVIEW_REPORT'
  const isReviewReport = file.kind === 'REVIEW_REPORT'
  const downloadingFile = downloading === file.id

  function openEdit() {
    setOpen(true)
  }

  function openView() {
    setViewing(true)
  }

  function requestDelete() {
    setConfirmingDelete(true)
  }

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(file.id)
    } catch {
      // La mutación ya notifica el error.
    } finally {
      setConfirmingDelete(false)
    }
  }

  return (
    <>
      <div className="flex w-full min-w-0 flex-col gap-3 rounded-none border border-border bg-muted p-3 md:flex-row md:items-center">
        <button
          type="button"
          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-label={`${isReviewReport ? 'Ver' : 'Abrir archivo'} ${file.originalName}`}
          onClick={() => isReviewReport ? setViewing(true) : setOpen(true)}
        >
          <FileVisual name={file.originalName} />
          <span className="min-w-0 flex-1">
            {(title || isReviewReport) && <span className="block text-xs text-muted-foreground">{title ?? 'Informe del comité'}</span>}
            <span className="block text-sm font-medium [overflow-wrap:anywhere]">{file.originalName}</span>
            <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground sm:text-xs">
              {showVersion && file.version > 1 && (file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT') && <Badge className="bg-background text-muted-foreground">v{file.version}</Badge>}
              <span className="[overflow-wrap:anywhere]">{formatFileSize(file.sizeBytes)} · {formatReviewDate(file.createdAt)}{file.committee ? ` · ${file.committee}` : ''}</span>
            </span>
          </span>
        </button>
        {(actions.length > 0 || canEditReview) && <>
          <div className={isReviewReport ? 'hidden' : 'w-full sm:hidden'}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button ref={triggerRef} type="button" variant="default" className="min-h-11 w-full justify-center" aria-label={`Opciones de ${file.originalName}`}>
                  <EllipsisVertical aria-hidden="true" />Opciones
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-56" onCloseAutoFocus={(event) => {
                const action = pendingAction.current
                pendingAction.current = null
                if (!action) return
                event.preventDefault()
                triggerRef.current?.focus()
                action()
              }}>
                {canEditReview && <DropdownMenuItem className="min-h-11" onSelect={() => { pendingAction.current = onEditReview ?? null }}>
                  <Pencil aria-hidden="true" className="text-warning-foreground" />Editar
                </DropdownMenuItem>}
                {actions.includes('edit') && <DropdownMenuItem className="min-h-11" onSelect={() => { pendingAction.current = openEdit }}>
                  <Pencil aria-hidden="true" className="text-warning-foreground" />Editar
                </DropdownMenuItem>}
                {actions.includes('view') && <DropdownMenuItem className="min-h-11" onSelect={() => { pendingAction.current = openView }}>
                  <Eye aria-hidden="true" className="text-info" />Ver
                </DropdownMenuItem>}
                {actions.includes('download') && <DropdownMenuItem className="min-h-11" disabled={downloadingFile} onSelect={() => { pendingAction.current = () => void download(file) }}>
                  <Download aria-hidden="true" className="text-primary" />{downloadingFile ? 'Descargando…' : 'Descargar'}
                </DropdownMenuItem>}
                {actions.includes('delete') && deleteLabel !== null && <DropdownMenuItem variant="destructive" className="min-h-11" onSelect={() => { pendingAction.current = requestDelete }}>
                  <Trash2 aria-hidden="true" className="text-destructive" />Eliminar
                </DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className={isReviewReport ? 'flex w-full min-w-0 gap-2 md:w-auto md:shrink-0' : 'hidden gap-2 sm:flex sm:flex-wrap'}>
            {canEditReview && <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" className="min-h-11 min-w-11 shrink-0" size="icon" aria-label="Más acciones del informe"><EllipsisVertical aria-hidden="true" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem className="min-h-11" onSelect={onEditReview}><Pencil aria-hidden="true" />Editar</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>}
            {actions.includes('edit') && <Button type="button" variant="warning" className="min-h-11" aria-label={`Editar ${file.originalName}`} onClick={openEdit}><Pencil aria-hidden="true" />Editar</Button>}
            {actions.includes('view') && <Button type="button" variant={isReviewReport ? 'outline' : 'info'} className={isReviewReport ? 'min-h-11 flex-1 md:flex-none' : 'min-h-11'} aria-label={`Ver ${file.originalName}`} onClick={openView}><Eye aria-hidden="true" />Ver</Button>}
            {actions.includes('download') && <Button type="button" variant={isReviewReport ? 'outline' : 'default'} className={isReviewReport ? 'min-h-11 flex-1 md:flex-none' : 'min-h-11'} aria-label={`Descargar ${file.originalName}`} disabled={downloadingFile} onClick={() => void download(file)}><Download aria-hidden="true" />{downloadingFile ? 'Descargando…' : 'Descargar'}</Button>}
            {actions.includes('delete') && deleteLabel !== null && <Button type="button" variant="destructive" className="min-h-11" aria-label={`Eliminar ${file.originalName}`} onClick={requestDelete}><Trash2 aria-hidden="true" />Eliminar</Button>}
          </div>
        </>}
      </div>
      {open && (
        <ProtocolFileDialog
          protocolId={protocolId}
          scope={scope}
          file={file}
          status={status}
          onClose={() => setOpen(false)}
        />
      )}
      {viewing && <FileViewerDialog name={file.originalName} title={isReviewReport ? 'Informe del comité' : undefined} file={isReviewReport ? file : undefined} showUploadedBy={scope === 'staff'} load={load} onClose={() => setViewing(false)} />}
      <ConfirmDialog
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={() => void handleDelete()}
        title={deleteLabel?.title ?? 'Eliminar archivo'}
        description={deleteLabel?.description ?? ''}
        confirmLabel="Eliminar"
        loading={deleteMutation.isPending}
      />
    </>
  )
}
