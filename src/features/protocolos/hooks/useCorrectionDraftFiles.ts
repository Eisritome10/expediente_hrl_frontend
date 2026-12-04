import { useEffect, useMemo, useRef, useState } from 'react'
import { downloadCorrectionDraftFile } from '@/api/correction-drafts'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { useCorrectionDraftMutations } from '@/features/protocolos/hooks/useCorrectionDraft'
import { documentNameUpperCase } from '@/features/protocolos/components/document-name'
import {
  draftFilesToEntries,
  staleDraftFileIds,
  uncoveredDocumentTasks,
  type UncoveredTask,
} from '@/features/protocolos/components/correction-wizard-payload'
import {
  observationDocumentHints,
  suggestedAction,
  type CorrectionCurrentFileLike,
  type ObservationWithDocument,
} from '@/features/protocolos/components/correction-entry-drafts'
import {
  CORRECTION_MAX_FILES,
  validateCorrectionEntries,
  type CorrectionReservations,
} from '@/features/protocolos/components/correction-submission-files'
import { documentNameFromFile } from '@/features/protocolos/components/protocol-file-rules'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { notify } from '@/lib/notify'
import type { CorrectionDraftFile, CorrectionDraftItemInput } from '@/types/entities'

function dialogErrorMessage(error: unknown): string {
  if (error instanceof TypeError) return 'No se pudo conectar con el servidor.'
  return getProtocolErrorMessage(error)
}

export function useCorrectionDraftFiles({
  protocolId,
  scope,
  files,
  currentFiles,
  reservations,
  attachedDocuments,
  observations,
  requiresFiles,
}: {
  protocolId: string
  scope: ProtocolFilesScope
  files: readonly CorrectionDraftFile[]
  currentFiles: readonly CorrectionCurrentFileLike[]
  reservations: CorrectionReservations
  attachedDocuments: readonly string[]
  observations: readonly ObservationWithDocument[]
  requiresFiles: boolean
}) {
  const mutations = useCorrectionDraftMutations(protocolId, scope)
  const hints = useMemo(() => observationDocumentHints(observations, currentFiles), [observations, currentFiles])

  const [uploading, setUploading] = useState<{ current: number; total: number; name: string } | null>(null)
  const [reviewQueue, setReviewQueue] = useState<string[]>([])
  const [reviewProgress, setReviewProgress] = useState<{ current: number; total: number } | null>(null)
  const [saving, setSaving] = useState(false)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const uploadingRef = useRef(false)

  const busy = saving
    || uploading !== null
    || mutations.uploadFile.isPending
    || mutations.updateFile.isPending
    || mutations.removeFile.isPending

  useEffect(() => {
    if (!busy) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [busy])

  // Descarta de la cola los ids que ya no existen en el borrador.
  useEffect(() => {
    if (uploading !== null || uploadingRef.current) return
    const known = new Set(files.map((file) => file.id))
    setReviewQueue((current) => {
      const next = current.filter((id) => known.has(id))
      return next.length === current.length ? current : next
    })
    setEditingId((current) => (current !== null && !known.has(current) ? null : current))
  }, [files, uploading])

  const advanceReview = () => {
    setReviewQueue((current) => current.slice(1))
    setReviewProgress((current) => (
      current && current.current < current.total ? { ...current, current: current.current + 1 } : null
    ))
  }

  const uploadBatch = async (incoming: File[]) => {
    if (incoming.length === 0) return
    uploadingRef.current = true
    const usedNames: string[] = [...attachedDocuments, ...reservations.documentNames]
    for (const file of files) {
      if (file.action === 'ADD' && file.documentName !== null) usedNames.push(file.documentName)
    }
    const usedTargets = new Set<string>()
    for (const file of files) {
      if (file.action === 'REPLACE' && file.targetFileId !== null) usedTargets.add(file.targetFileId)
    }
    const suggested = suggestedAction(hints)
    const uploadedIds: string[] = []
    try {
      for (const [index, file] of incoming.entries()) {
        setUploading({ current: index + 1, total: incoming.length, name: file.name })
        let item: CorrectionDraftItemInput
        if (suggested !== null
          && suggested.action === 'REPLACE'
          && suggested.targetFileId !== ''
          && !usedTargets.has(suggested.targetFileId)) {
          item = { action: 'REPLACE', targetFileId: suggested.targetFileId }
          usedTargets.add(suggested.targetFileId)
        } else {
          const documentName = documentNameUpperCase(documentNameFromFile(file.name, usedNames))
          item = { action: 'ADD', documentName }
          usedNames.push(documentName)
        }
        try {
          const uploaded = await mutations.uploadFile.mutateAsync({ file, item })
          uploadedIds.push(uploaded.id)
        } catch (error) {
          notify.error(dialogErrorMessage(error))
        }
      }
    } finally {
      uploadingRef.current = false
      setUploading(null)
    }
    if (uploadedIds.length > 0) {
      setReviewQueue((current) => [...current, ...uploadedIds])
      setReviewProgress(uploadedIds.length > 1 ? { current: 1, total: uploadedIds.length } : null)
    }
  }

  const enqueue = (incoming: File[]) => {
    if (uploadingRef.current || incoming.length === 0) return
    const accepted = incoming.slice(0, Math.max(0, CORRECTION_MAX_FILES - files.length))
    if (accepted.length === 0) return
    setDialogError(null)
    void uploadBatch(accepted)
  }

  const reviewingId = editingId ?? reviewQueue[0] ?? null
  const reviewing = reviewingId === null
    ? null
    : files.find((file) => file.id === reviewingId) ?? null

  const startEdit = (file: CorrectionDraftFile) => {
    setEditingId(file.id)
    setDialogError(null)
  }

  const cancelEdit = () => {
    setDialogError(null)
    if (editingId !== null) {
      setEditingId(null)
      return
    }
    advanceReview()
  }

  const confirmEdit = async (item: CorrectionDraftItemInput) => {
    const targetId = editingId ?? reviewQueue[0] ?? null
    if (targetId === null) return
    const fromEditing = editingId !== null
    setSaving(true)
    setDialogError(null)
    try {
      await mutations.updateFile.mutateAsync({ fileId: targetId, item })
      if (fromEditing) setEditingId(null)
      else advanceReview()
    } catch (error) {
      setDialogError(dialogErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const removeFile = async (fileId: string) => {
    const wasReviewing = reviewingId === fileId
    try {
      await mutations.removeFile.mutateAsync(fileId)
      if (!wasReviewing) return
      if (editingId !== null) setEditingId(null)
      else advanceReview()
    } catch (error) {
      notify.error(getProtocolErrorMessage(error))
    }
  }

  const staleIds = useMemo(() => staleDraftFileIds(files, currentFiles), [files, currentFiles])
  const uncovered = useMemo<UncoveredTask[]>(
    () => uncoveredDocumentTasks(observations, files, currentFiles),
    [observations, files, currentFiles],
  )
  const documentsError = useMemo<string | null>(() => validateCorrectionEntries({
    entries: draftFilesToEntries(files),
    requiresFiles,
    currentFiles,
    attachedDocuments: [...attachedDocuments],
    reservations,
  }), [files, requiresFiles, currentFiles, attachedDocuments, reservations])

  return {
    uploading,
    reviewing,
    reviewProgress: editingId === null ? (reviewProgress ?? undefined) : undefined,
    saving,
    dialogError,
    busy,
    enqueue,
    startEdit,
    cancelEdit,
    confirmEdit,
    removeFile,
    loadFile: (file: CorrectionDraftFile) => () => downloadCorrectionDraftFile(protocolId, scope, file.id),
    staleIds,
    uncovered,
    documentsError,
  }
}
