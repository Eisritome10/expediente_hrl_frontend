import { useCallback, useRef, useState } from 'react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileVisual } from '@/components/shared/FileVisual'
import { Badge, Button, DropdownMenu, IconButton, Stack, type DropdownItem } from '@hrl/core-ui'
import { FileViewerDialog } from '@/features/protocolos/components/FileViewerDialog'
import { ProtocolFileDialog } from '@/features/protocolos/components/ProtocolFileDialog'
import { ProtocolFileVersionDialog } from '@/features/protocolos/components/ProtocolFileVersionDialog'
import { canManageProtocolFiles, deleteLabelFor, fileRowActions, formatFileSize, viewerKind } from '@/features/protocolos/components/protocol-file-rules'
import { shouldShowDocumentTypeBadge } from '@/features/protocolos/components/document-type-field'
import { useProtocolFileDownload } from '@/features/protocolos/hooks/useProtocolFileDownload'
import { useDeleteProtocolFile } from '@/features/protocolos/hooks/useProtocolFiles'
import { useAuth } from '@/hooks/useAuth'
import { useLongPress } from '@/hooks/useLongPress'
import { formatReviewDate } from './protocol-review-labels'
import type { ProtocolFile, ProtocolStatus } from '@/types/entities'

/** Fila de archivo con acciones explícitas para el protocolo vigente y sus adjuntos. */
export function ProtocolFileRow({ protocolId, scope, file, status, title, showVersion = false, canUploadVersion = false, onEditReview }: {
  protocolId: string
  scope: ProtocolFilesScope
  file: ProtocolFile
  status: ProtocolStatus
  title?: string
  showVersion?: boolean
  canUploadVersion?: boolean
  onEditReview?: () => void
}) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [viewing, setViewing] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const deleteMutation = useDeleteProtocolFile(protocolId)
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  const load = useCallback(() => downloadProtocolFile(protocolId, file.id, scope), [protocolId, file.id, scope])
  const editable = canManageProtocolFiles(user, status)
    && scope === 'staff'
    && file.current
    && (file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT')
  const versionable = canUploadVersion
    && scope === 'staff'
    && file.current
    && file.replacedAt == null
    && (file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT')
  const viewable = viewerKind(file.originalName) !== null
  const deleteLabel = deleteLabelFor(file.removal)
  const actions = fileRowActions({ editable, viewable, removal: file.removal, versionable })
  const canEditReview = Boolean(onEditReview) && file.kind === 'REVIEW_REPORT'
  const isReviewReport = file.kind === 'REVIEW_REPORT'
  const downloadingFile = downloading === file.id
  const optionsTriggerRef = useRef<HTMLButtonElement>(null)
  const longPress = useLongPress(() => optionsTriggerRef.current?.click(), { disabled: isReviewReport })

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

  const menuItems: DropdownItem[] = [
    ...(actions.includes('edit') ? [{ id: 'edit', label: <span className="ex-protocolo-file-row__menu-label">Editar</span>, icon: 'sh-pencil' as const, onSelect: () => { setTimeout(openEdit, 0) } }] : []),
    ...(actions.includes('version') ? [{ id: 'version', label: <span className="ex-protocolo-file-row__menu-label">Actualizar versión</span>, icon: 'sh-upload' as const, onSelect: () => { setTimeout(() => setUpdating(true), 0) } }] : []),
    ...(actions.includes('delete') && deleteLabel !== null ? [{ id: 'delete', label: <span className="ex-protocolo-file-row__menu-label">Eliminar</span>, icon: 'sh-trash' as const, tone: 'danger' as const, onSelect: () => { setTimeout(requestDelete, 0) } }] : []),
    ...(canEditReview ? [{ id: 'review', label: <span className="ex-protocolo-file-row__menu-label">Editar dictamen</span>, icon: 'sh-pencil' as const, onSelect: () => { setTimeout(() => onEditReview?.(), 0) } }] : []),
  ]

  return (
    <>
      <Stack gap={3} className="ex-protocolo-file-row">
        <Button data-slot="button" tone="plain"
          type="button"
          className="ex-protocolo-file-row__open"
          aria-label={`${isReviewReport ? 'Ver' : 'Abrir archivo'} ${file.originalName}`}
          {...longPress}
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
        <Stack direction="row" gap={2} className="ex-protocolo-file-row__actions">
          {actions.includes('view') && (
            <IconButton data-slot="button" icon="sh-eye" className="ex-protocolo-file-row__icon"
              aria-label={`Ver ${file.originalName}`} title={`Ver ${file.originalName}`} onClick={openView} />
          )}
          <IconButton data-slot="button" icon="sh-export" className="ex-protocolo-file-row__icon"
            aria-label={`Descargar ${file.originalName}`} title={`Descargar ${file.originalName}`}
            disabled={downloadingFile} onClick={() => void download(file)} />
          {menuItems.length > 0 && (
            <DropdownMenu label={`Opciones de ${file.originalName}`}
              trigger={<IconButton data-slot="button" icon="sh-more" className="ex-protocolo-file-row__icon" aria-label={`Opciones de ${file.originalName}`} title={`Opciones de ${file.originalName}`} ref={optionsTriggerRef} />}
              items={menuItems}
            />
          )}
        </Stack>
      </Stack>
      {open && (
        <ProtocolFileDialog
          protocolId={protocolId}
          scope={scope}
          file={file}
          status={status}
          canUploadVersion={canUploadVersion}
          onClose={() => setOpen(false)}
        />
      )}
      {updating && (
        <ProtocolFileVersionDialog
          protocolId={protocolId}
          file={file}
          onClose={() => setUpdating(false)}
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
