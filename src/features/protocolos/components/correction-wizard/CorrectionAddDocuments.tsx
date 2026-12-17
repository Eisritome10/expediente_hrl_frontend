import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Badge, Icon, Stack, cx } from '@hrl/core-ui'
import type { CorrectionDraftFile, CorrectionDraftItemInput } from '@/types/entities'
import { AttachmentUploadDialog } from '../AttachmentUploadDialog'
import { FileDropZone } from '../FileDropZone'
import {
  GENERIC_ADD_DOCUMENT_NAME,
  formatSentenceCase,
  pendingRequestedDocumentTypes,
  resolveAddSubmissionMeta,
} from '../correction-add-checklist'
import { CORRECTION_MAX_FILES } from '../correction-submission-files'
import { findRepeatedDocument, type RepeatableDocument } from '../document-repeat'
import { normalizeDocumentType } from '../document-type-field'
import { filterDroppedFiles, splitFileName } from '../protocol-file-rules'

export interface AddSlot {
  key: string
  action: 'ADD'
  name: string
  file: CorrectionDraftFile | null
}

/**
 * Paso «Agregar documentos» del asistente de subsanación: muestra un checklist
 * compacto de las ranuras solicitadas y una única zona de carga múltiple con
 * cola secuencial de subida.
 */
export function CorrectionAddDocuments({
  slots,
  totalDraftFiles,
  errors,
  getFileError,
  knownDocuments,
  disabled,
  dragging,
  fileHint,
  confirmRepeated,
  onUpload,
  onQueueActiveChange,
  renderFileRow,
}: {
  slots: readonly AddSlot[]
  totalDraftFiles: number
  errors: Record<string, string | null>
  getFileError: (file: CorrectionDraftFile) => string | null
  knownDocuments: readonly RepeatableDocument[]
  disabled: boolean
  dragging?: boolean
  fileHint: string
  confirmRepeated: (label: string, source?: 'file' | 'request') => Promise<boolean>
  onUpload: (file: File, item: CorrectionDraftItemInput) => Promise<string | null>
  onQueueActiveChange: (active: boolean) => void
  renderFileRow: (params: {
    slot: AddSlot
    file: CorrectionDraftFile
    state: 'ok' | 'crit' | 'none'
    stateLabel: string
  }) => ReactNode
}) {
  const [pendingQueue, setPendingQueue] = useState<File[]>([])
  const [batchTotal, setBatchTotal] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [pendingError, setPendingError] = useState<string | null>(null)
  const [directUploadingKey, setDirectUploadingKey] = useState<string | null>(null)
  const [directErrors, setDirectErrors] = useState<Record<string, string | null>>({})
  const directInputRef = useRef<HTMLInputElement>(null)
  const directTargetSlotRef = useRef<AddSlot | null>(null)

  const activePending = pendingQueue[0] ?? null
  useEffect(() => {
    onQueueActiveChange(activePending !== null || directUploadingKey !== null)
  }, [activePending, directUploadingKey, onQueueActiveChange])

  const pendingCount = slots.filter((slot) => slot.file === null).length
  const remainingCapacity = Math.max(0, CORRECTION_MAX_FILES - totalDraftFiles - pendingQueue.length)
  const remainingForAdd = Math.max(0, Math.min(pendingCount - pendingQueue.length, remainingCapacity))
  const allCovered = slots.length > 0 && pendingCount === 0
  const atMaxFiles = totalDraftFiles >= CORRECTION_MAX_FILES
  const dropDisabled = disabled || allCovered || atMaxFiles || pendingQueue.length > 0 || directUploadingKey !== null

  const requestedTypes = pendingRequestedDocumentTypes(slots)
  const hasPendingGeneric = slots.some((slot) => slot.file === null && slot.name === GENERIC_ADD_DOCUMENT_NAME)
  const fallbackToCatalog = requestedTypes.options !== undefined && requestedTypes.options.length === 0 && hasPendingGeneric
  const documentTypeOptions = fallbackToCatalog ? undefined : requestedTypes.options
  const hasNamedSlots = fallbackToCatalog ? false : requestedTypes.hasNamedSlots

  function advanceQueue() {
    setPendingError(null)
    setPendingQueue((current) => {
      const next = current.slice(1)
      if (next.length === 0) setBatchTotal(0)
      return next
    })
  }

  async function submitNext(baseName: string, documentType: string | null) {
    if (!activePending || uploading) return
    const meta = resolveAddSubmissionMeta({ baseName, documentType, hasNamedSlots })
    const repeatedLabel = findRepeatedDocument(
      { name: meta.documentName, type: meta.documentType },
      knownDocuments,
    )
    if (repeatedLabel && !(await confirmRepeated(repeatedLabel, 'file'))) return

    const { extension } = splitFileName(activePending.name)
    const renamed = new File([activePending], `${baseName}${extension}`, {
      type: activePending.type,
      lastModified: activePending.lastModified,
    })

    setUploading(true)
    setPendingError(null)
    const error = await onUpload(renamed, {
      action: 'ADD',
      documentName: meta.documentName,
      ...(meta.documentType ? { documentType: meta.documentType } : {}),
    })
    setUploading(false)
    if (error) {
      setPendingError(error)
      return
    }
    advanceQueue()
  }

  function openDirectPicker(slot: AddSlot) {
    directTargetSlotRef.current = slot
    directInputRef.current?.click()
  }

  async function handleDirectFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null
    event.target.value = ''
    const targetSlot = directTargetSlotRef.current
    directTargetSlotRef.current = null
    if (!selected || !targetSlot) return

    setDirectErrors((current) => ({ ...current, [targetSlot.key]: null }))
    const { accepted, rejected } = filterDroppedFiles([selected], 'attachment', 1)
    if (rejected.length > 0 || accepted.length === 0) {
      setDirectErrors((current) => ({
        ...current,
        [targetSlot.key]: rejected[0]?.message ?? 'Archivo no válido.',
      }))
      return
    }

    const validFile = accepted[0]
    if (targetSlot.name === GENERIC_ADD_DOCUMENT_NAME) {
      setPendingError(null)
      setBatchTotal(1)
      setPendingQueue([validFile])
      return
    }

    const resolvedType = normalizeDocumentType(targetSlot.name) ?? targetSlot.name
    const documentName = resolvedType
    const documentType = resolvedType
    const repeatedLabel = findRepeatedDocument(
      { name: documentName, type: documentType },
      knownDocuments,
    )
    if (repeatedLabel && !(await confirmRepeated(repeatedLabel, 'file'))) return

    setDirectUploadingKey(targetSlot.key)
    const error = await onUpload(validFile, {
      action: 'ADD',
      documentName,
      documentType,
    })
    setDirectUploadingKey(null)
    if (error) {
      setDirectErrors((current) => ({ ...current, [targetSlot.key]: error }))
    }
  }

  const dropPrompt = allCovered
    ? 'Todos los documentos solicitados están cargados'
    : atMaxFiles
      ? `Se alcanzó el límite de ${CORRECTION_MAX_FILES} archivos por subsanación`
      : pendingCount === 1
        ? 'Arrastra el documento solicitado o haz clic para seleccionarlo'
        : 'Arrastra uno o más documentos solicitados o haz clic para seleccionarlos'

  const dropDescription = allCovered
    ? 'Puedes editar o quitar un archivo de la lista si necesitas cambiarlo.'
    : atMaxFiles
      ? 'Quita algún archivo del borrador antes de cargar uno nuevo.'
      : `${fileHint} · Faltan ${pendingCount} de ${slots.length}`

  const limitMessage = pendingCount === 1
    ? 'Solo falta 1 documento solicitado por cargar.'
    : `Solo puedes cargar hasta ${remainingForAdd} archivo(s) según las ranuras pendientes y el límite de ${CORRECTION_MAX_FILES}.`

  return (
    <Stack gap={3}>
      <section aria-label="Documentos solicitados" className="ex-correction-checklist">
        <ul className="ex-correction-checklist__list">
          {slots.map((slot) => {
            const file = slot.file
            const fileError = file ? getFileError(file) : null
            const slotError = errors[slot.key] ?? directErrors[slot.key] ?? fileError
            const state: 'ok' | 'crit' | 'none' = slotError ? 'crit' : file ? 'ok' : 'none'
            const stateLabel = state === 'crit' ? 'Error' : file ? 'Cargado' : 'Pendiente'
            const indicatorIcon = state === 'crit' ? 'sh-crit' : state === 'ok' ? 'sh-check' : 'sh-clock'
            const isPending = file === null
            const canDirectUpload = isPending
              && !disabled
              && !atMaxFiles
              && pendingQueue.length === 0
              && !uploading
              && directUploadingKey === null
            const isDirectUploading = directUploadingKey === slot.key

            return (
              <li
                key={slot.key}
                className={cx(
                  'ex-correction-checklist__item',
                  canDirectUpload && 'ex-correction-checklist__item--clickable',
                )}
                data-state={state}
              >
                {isPending ? (
                  <button
                    type="button"
                    className="ex-correction-checklist__trigger"
                    onClick={() => openDirectPicker(slot)}
                    disabled={!canDirectUpload}
                  >
                    <span
                      className="ex-correction-checklist__indicator"
                      data-state={state}
                      aria-hidden="true"
                    >
                      <Icon name={indicatorIcon} size={16} />
                    </span>
                    <span className="ex-correction-checklist__title">{formatSentenceCase(slot.name)}</span>
                    <span className="ex-correction-checklist__direct">
                      {isDirectUploading ? 'Subiendo…' : 'Subir directo'}
                    </span>
                    <Badge label={stateLabel} tone={state} />
                  </button>
                ) : (
                  <div className="ex-correction-checklist__row">
                    <span
                      className="ex-correction-checklist__indicator"
                      data-state={state}
                      aria-hidden="true"
                    >
                      <Icon name={indicatorIcon} size={16} />
                    </span>
                    <span className="ex-correction-checklist__title">{formatSentenceCase(slot.name)}</span>
                    <Badge label={stateLabel} tone={state} />
                  </div>
                )}
                {file && (
                  <div aria-live="polite" className="ex-correction-checklist__file">
                    {renderFileRow({ slot, file, state, stateLabel })}
                  </div>
                )}
                {slotError && (
                  <div aria-live="polite" className="ex-correction-document__feedback">
                    <p role="alert" className="ex-correction-error">{slotError}</p>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <input
        ref={directInputRef}
        type="file"
        multiple={false}
        accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.txt"
        className="ex-protocolo-files__sr"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => void handleDirectFileChange(event)}
      />

      {pendingCount > 0 && (
        <FileDropZone
          slot="attachment"
          multiple
          remainingSlots={remainingForAdd}
          disabled={dropDisabled}
          uploading={uploading}
          uploadingLabel="Subiendo documento…"
          pageDragging={dragging}
          label="Cargar documentos solicitados"
          prompt={dropPrompt}
          description={dropDescription}
          limitMessage={limitMessage}
          onFiles={(incoming) => {
            if (incoming.length === 0 || pendingQueue.length > 0) return
            setPendingError(null)
            setBatchTotal(incoming.length)
            setPendingQueue(incoming)
          }}
        />
      )}

      {activePending && (
        <AttachmentUploadDialog
          key={`${activePending.name}-${activePending.lastModified}-${batchTotal - pendingQueue.length}`}
          file={activePending}
          progress={batchTotal > 1 ? { current: batchTotal - pendingQueue.length + 1, total: batchTotal } : undefined}
          title="Subir documento"
          showDocumentType
          showNameHint={false}
          initialDocumentType={documentTypeOptions?.length === 1 ? documentTypeOptions[0] : null}
          documentTypeOptions={documentTypeOptions}
          cancelLabel={batchTotal > 1 ? 'Omitir archivo' : 'Cancelar'}
          saving={uploading}
          error={pendingError}
          onSubmit={(baseName, documentType) => void submitNext(baseName, documentType)}
          onCancel={advanceQueue}
        />
      )}
    </Stack>
  )
}
