import { useEffect, useState } from 'react'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { useCorrectionDraftFiles } from '@/features/protocolos/hooks/useCorrectionDraftFiles'
import { useFileDragActive } from '@/features/protocolos/hooks/useFileDragActive'
import type { CorrectionDraftFile } from '@/types/entities'
import { AttachmentFilePicker } from '../AttachmentFilePicker'
import {
  replaceableDocuments,
  observationDocumentHints,
  type CorrectionCurrentFileLike,
  type ObservationWithDocument,
} from '../correction-entry-drafts'
import { CORRECTION_MAX_FILES, fitsInOneSubmission, type CorrectionReservations } from '../correction-submission-files'
import { proposedDocumentName, requiredFileCount } from '../correction-wizard-tasks'
import { draftFileTitle } from '../correction-wizard-payload'
import { CorrectionFileDialog } from './CorrectionFileDialog'

const STALE_TARGET_LABEL = 'Documento a reemplazar no vigente'

export function CorrectionDocumentsStep({ protocolId, scope, files, currentFiles, reservations, attachedDocuments, observations, requiresFiles, disabled = false, onBusyChange }: {
  protocolId: string
  scope: ProtocolFilesScope
  files: readonly CorrectionDraftFile[]
  currentFiles: readonly CorrectionCurrentFileLike[]
  reservations: CorrectionReservations
  attachedDocuments: readonly string[]
  observations: readonly (ObservationWithDocument & { text?: string })[]
  requiresFiles: boolean
  disabled?: boolean
  onBusyChange: (busy: boolean) => void
}) {
  const docs = useCorrectionDraftFiles({ protocolId, scope, files, currentFiles, reservations, attachedDocuments, observations, requiresFiles })

  // El estado de ocupado se eleva a la página para bloquear navegación y envío
  // mientras se suben o revisan archivos, incluso si este paso llegara a desmontarse.
  useEffect(() => {
    onBusyChange(docs.busy)
  }, [docs.busy, onBusyChange])

  const [removing, setRemoving] = useState<CorrectionDraftFile | null>(null)
  const dragging = useFileDragActive(!docs.reviewing && docs.uploading === null && !disabled)
  const reviewing = docs.reviewing
  const staleIds = new Set(docs.staleIds)
  const otherReplaceTargets = new Set<string>()
  const otherAddNames: string[] = []
  if (reviewing !== null) {
    for (const file of files) {
      if (file.id === reviewing.id) continue
      if (file.action === 'REPLACE' && file.targetFileId !== null) otherReplaceTargets.add(file.targetFileId)
      if (file.action === 'ADD' && file.documentName !== null) otherAddNames.push(file.documentName)
    }
  }
  const replaceable = reviewing === null
    ? []
    : replaceableDocuments(currentFiles, reservations, reviewing.targetFileId ? [reviewing.targetFileId] : [])
      .filter((document) => !otherReplaceTargets.has(document.id))
  const existingNames = [...attachedDocuments, ...reservations.documentNames, ...otherAddNames]
  const requiredCount = requiredFileCount(observationDocumentHints(observations, currentFiles))

  return <div className="min-w-0 space-y-6">
    {dragging && <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 bg-black/35 motion-safe:transition-opacity" />}
    <p role="note" className="bg-info-soft p-3 text-sm text-info-foreground">
      Máximo 20 MB por archivo y 100 MB en total; se conservan hasta 30 días sin actividad.
    </p>
    {!fitsInOneSubmission(requiredCount) && <p role="status" className="bg-warning-soft p-3 text-sm text-warning-foreground">
      Lo seleccionado requiere {requiredCount} archivos; el máximo por envío es {CORRECTION_MAX_FILES}. Envía en varias rondas.
    </p>}
    {docs.uploading && <p role="status" className="text-sm text-muted-foreground">
      Subiendo «{docs.uploading.name}»… ({docs.uploading.current} de {docs.uploading.total})
    </p>}
    {docs.uncovered.length > 0 && <div className="bg-warning-soft p-3 text-sm text-warning-foreground">
      <p role="status" className="m-0">Faltan documentos pedidos por las observaciones:</p>
      <ul className="mt-1 list-disc pl-5">
        {docs.uncovered.map((task, index) => <li key={`${task.observationId}-${task.kind}-${index}`}>{task.label}</li>)}
      </ul>
    </div>}
    {docs.staleIds.length > 0 && <p role="status" className="bg-warning-soft p-3 text-sm text-warning-foreground">
      Hay archivos que reemplazan un documento que ya no está vigente. Edítalos o quítalos antes de enviar.
    </p>}
    {docs.documentsError !== null && (files.length > 0 || requiresFiles) && <p role="alert" className="text-sm text-danger-foreground">
      {docs.documentsError}
    </p>}
    <AttachmentFilePicker<CorrectionDraftFile>
      files={[...files].sort((a, b) => a.order - b.order).map((file) => ({
        file,
        documentName: staleIds.has(file.id)
          ? `${STALE_TARGET_LABEL} · ${draftFileTitle(file, currentFiles)}`
          : draftFileTitle(file, currentFiles),
      }))}
      max={CORRECTION_MAX_FILES} disabled={disabled || docs.busy} pageDragging={dragging}
      busy={docs.busy} description="JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB. Cada archivo reemplaza un documento vigente o agrega uno nuevo."
      onFiles={docs.enqueue} onOpen={docs.startEdit} onRemove={(file) => setRemoving(file)} />
    {removing !== null && <ConfirmDialog open onClose={() => setRemoving(null)}
      onConfirm={() => {
        const file = removing
        setRemoving(null)
        void docs.removeFile(file.id)
      }}
      title="Quitar archivo" confirmLabel="Quitar"
      description={`Se quitará «${removing.originalName}» de la subsanación. Esta acción no se puede deshacer.`} />}
    {reviewing !== null && <CorrectionFileDialog
      key={`${reviewing.id}:${reviewing.action}:${reviewing.targetFileId ?? ''}:${reviewing.documentName ?? ''}`}
      file={reviewing} replaceable={replaceable} existingNames={existingNames}
      proposedName={docs.reviewProgress ? proposedDocumentName(observations, existingNames, reviewing.documentName) : null}
      saving={docs.saving} error={docs.dialogError} progress={docs.reviewProgress}
      load={docs.loadFile(reviewing)}
      onSubmit={(item) => void docs.confirmEdit(item)}
      onCancel={docs.cancelEdit}
      onRemove={() => void docs.removeFile(reviewing.id)} />}
  </div>
}
