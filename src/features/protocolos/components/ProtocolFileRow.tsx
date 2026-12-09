import { useCallback, useState } from 'react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileVisual } from '@/components/shared/FileVisual'
import { Badge, Button, DropdownMenu, Icon, IconButton, Stack, cx, type DropdownItem } from '@hrl/core-ui'
import { FileViewerDialog } from '@/features/protocolos/components/FileViewerDialog'
import { ProtocolFileDialog } from '@/features/protocolos/components/ProtocolFileDialog'
import { canManageProtocolFiles, deleteLabelFor, fileRowActions, formatFileSize, viewerKind } from '@/features/protocolos/components/protocol-file-rules'
import { shouldShowDocumentTypeBadge } from '@/features/protocolos/components/document-type-field'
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
      <Stack gap={3} className="ex-protocolo-file-row">
        <Button data-slot="button" tone="plain"
          type="button"
          className="ex-protocolo-file-row__open"
          aria-label={`${isReviewReport ? 'Ver' : 'Abrir archivo'} ${file.originalName}`}
          onClick={() => isReviewReport ? setViewing(true) : setOpen(true)}
        >
          <FileVisual name={file.originalName} />
          <span className="ex-protocolo-file-row__name">
            {(title || isReviewReport) && <span className="ex-protocolo-file-row__caption">{title ?? 'Informe del comité'}</span>}
            <span className="ex-protocolo-file-row__filename">{file.originalName}</span>
            <span className="ex-protocolo-file-row__metadata">
              {showVersion && file.version > 1 && (file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT') && <Badge label={`v${file.version}`} tone="none" />}
              {file.kind === 'ATTACHMENT' && shouldShowDocumentTypeBadge(file.originalName, file.documentType) && file.documentType && <Badge label={file.documentType} tone="none" />}
              <span className="ex-protocolo-file-dialog__wrap">{formatFileSize(file.sizeBytes)} · {formatReviewDate(file.createdAt)}{file.committee ? ` · ${file.committee}` : ''}</span>
            </span>
          </span>
        </Button>
        {(actions.length > 0 || canEditReview) && <>
          <div className={cx('ex-protocolo-file-row__mobile', isReviewReport && 'ex-protocolo-file-row__hidden')}>
            <DropdownMenu label={`Opciones de ${file.originalName}`}
              trigger={<Button data-slot="button" type="button" tone="ghost" size="sm" icon="sh-more" className="ex-protocolo-file-row__options" aria-label={`Opciones de ${file.originalName}`}>Opciones</Button>}
              items={[
                ...(canEditReview ? [{ id: 'review', label: <span className="ex-protocolo-file-row__menu-label">Editar</span>, icon: 'sh-pencil', onSelect: () => { setTimeout(() => onEditReview?.(), 0) } }] : []),
                ...(actions.includes('edit') ? [{ id: 'edit', label: <span className="ex-protocolo-file-row__menu-label">Editar</span>, icon: 'sh-pencil', onSelect: () => { setTimeout(openEdit, 0) } }] : []),
                ...(actions.includes('view') ? [{ id: 'view', label: <span className="ex-protocolo-file-row__menu-label">Ver</span>, icon: 'sh-eye', onSelect: () => { setTimeout(openView, 0) } }] : []),
                ...(actions.includes('download') ? [{ id: 'download', label: <span className="ex-protocolo-file-row__menu-label">{downloadingFile ? 'Descargando…' : 'Descargar'}</span>, icon: 'sh-export', disabled: downloadingFile, onSelect: () => { setTimeout(() => void download(file), 0) } }] : []),
                ...(actions.includes('delete') && deleteLabel !== null ? [{ id: 'delete', label: <span className="ex-protocolo-file-row__menu-label">Eliminar</span>, icon: 'sh-trash', tone: 'danger', onSelect: () => { setTimeout(requestDelete, 0) } }] : []),
              ] as DropdownItem[]}
            />
          </div>
          <Stack direction="row" gap={2} className={cx('ex-protocolo-file-row__actions', isReviewReport ? 'ex-protocolo-file-row__actions--report' : 'ex-protocolo-file-row__actions--regular')}>
            {canEditReview && <DropdownMenu label="Más acciones del informe"
              trigger={<IconButton data-slot="button" icon="sh-more" className="ex-protocolo-file-row__more" aria-label="Más acciones del informe" />}
              items={[{ id: 'review', label: <span className="ex-protocolo-file-row__menu-label">Editar</span>, icon: 'sh-pencil', onSelect: () => { setTimeout(() => onEditReview?.(), 0) } }]}
            />}
            {actions.includes('edit') && <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-file-dialog__action" aria-label={`Editar ${file.originalName}`} onClick={openEdit}><Icon name="sh-pencil" aria-hidden="true" />Editar</Button>}
            {actions.includes('view') && <Button data-slot="button" type="button" tone="ghost" size="sm" className={cx('ex-protocolo-file-dialog__action', isReviewReport && 'ex-protocolo-file-row__equal')} aria-label={`Ver ${file.originalName}`} onClick={openView}><Icon name="sh-eye" aria-hidden="true" />Ver</Button>}
            {actions.includes('download') && <Button data-slot="button" type="button" tone="ghost" size="sm" className={cx('ex-protocolo-file-dialog__action', isReviewReport && 'ex-protocolo-file-row__equal')} aria-label={`Descargar ${file.originalName}`} disabled={downloadingFile} onClick={() => void download(file)}><Icon name="sh-export" aria-hidden="true" />{downloadingFile ? 'Descargando…' : 'Descargar'}</Button>}
            {actions.includes('delete') && deleteLabel !== null && <Button data-slot="button" type="button" tone="danger" size="sm" className="ex-protocolo-file-dialog__action" aria-label={`Eliminar ${file.originalName}`} onClick={requestDelete}><Icon name="sh-trash" aria-hidden="true" />Eliminar</Button>}
          </Stack>
        </>}
      </Stack>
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
