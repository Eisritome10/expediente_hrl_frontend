import { useEffect, useMemo, useRef, useState } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { downloadProtocolDraftFile } from '@/api/protocol-drafts'
import { ATTACHED_DOCUMENTS_MAX, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import {
  buildWizardDraftFiles,
  defaultDraftFileName,
  hasWizardDraftFiles,
  unadoptedDraftAttachments,
} from '@/features/protocolos/components/protocol-draft-files'
import { documentNameUpperCase } from '@/features/protocolos/components/document-name'
import { hasDocumentType } from '@/features/protocolos/components/document-type-field'
import { findRepeatedDocument, type RepeatableDocument } from '@/features/protocolos/components/document-repeat'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { notify } from '@/lib/notify'
import type { ProtocolDraftFile } from '@/types/entities'
import { useProtocolDraftFileMutations, useProtocolDraftFilesList } from './useProtocolDraftFiles'
import { useRepeatedDocumentConfirm } from './useRepeatedDocumentConfirm'

/** Documento ya cargado en el borrador, listo para comparar repeticiones. */
export type DraftDocument = RepeatableDocument & { id: string }

type WizardDraftUploadItem = {
  file: File
  rowIndex: number | null
}

type WizardDraftUpload = WizardDraftUploadItem & { name: string }

const EMPTY_ROWS: ProtocolFormValues['attachedDocuments'] = []

function dialogErrorMessage(error: unknown): string {
  if (error instanceof TypeError) return 'No se pudo conectar con el servidor.'
  return getProtocolErrorMessage(error)
}

export function useWizardDraftFiles(methods: UseFormReturn<ProtocolFormValues>, draftId: string) {
  const query = useProtocolDraftFilesList(draftId)
  const mutations = useProtocolDraftFileMutations(draftId)
  const { confirmRepeated, dialog: repeatDialog } = useRepeatedDocumentConfirm()
  const watchedRows = useWatch<ProtocolFormValues, 'attachedDocuments'>({
    control: methods.control,
    name: 'attachedDocuments',
  })
  const rows = watchedRows ?? EMPTY_ROWS
  const files = useMemo(() => buildWizardDraftFiles(rows, query.data ?? []), [rows, query.data])
  const documents = useMemo<DraftDocument[]>(
    () => (query.data ?? [])
      .filter((file) => file.kind === 'ATTACHMENT')
      .map((file) => ({ id: file.id, name: file.documentName, type: file.documentType })),
    [query.data],
  )

  const [uploading, setUploading] = useState<{ current: number; total: number; name: string } | null>(null)
  const [reviewQueue, setReviewQueue] = useState<ProtocolDraftFile[]>([])
  const [reviewProgress, setReviewProgress] = useState<{ current: number; total: number } | null>(null)
  const [saving, setSaving] = useState(false)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const [editing, setEditing] = useState<ProtocolDraftFile | null>(null)
  const uploadingRef = useRef(false)
  const adopted = useRef(false)

  useEffect(() => {
    if (adopted.current || !query.isSuccess) return
    adopted.current = true
    const currentRows = methods.getValues('attachedDocuments')
    const unadopted = unadoptedDraftAttachments(currentRows, query.data ?? [])
    if (unadopted.length === 0) return
    const next = [
      ...currentRows,
      ...unadopted.map((file) => ({ value: file.documentName ?? '' })),
    ].slice(0, ATTACHED_DOCUMENTS_MAX)
    methods.setValue('attachedDocuments', next, { shouldDirty: true })
  }, [query.isSuccess, query.data, methods])

  const busy = saving
    || uploading !== null
    || mutations.uploadAttachment.isPending
    || mutations.remove.isPending
    || mutations.discard.isPending
    || mutations.rename.isPending

  useEffect(() => {
    if (!busy) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [busy])

  const advanceReview = () => {
    setReviewQueue((current) => current.slice(1))
    setReviewProgress((current) => (
      current && current.current < current.total ? { ...current, current: current.current + 1 } : null
    ))
  }

  const uploadBatch = async (items: WizardDraftUploadItem[]) => {
    if (items.length === 0) return
    uploadingRef.current = true
    const uploaded: ProtocolDraftFile[] = []
    try {
      const known: RepeatableDocument[] = [...documents]
      const pending: WizardDraftUpload[] = []
      for (const item of items) {
        const rowValue = item.rowIndex === null
          ? ''
          : documentNameUpperCase((methods.getValues(`attachedDocuments.${item.rowIndex}.value`) ?? '').trim())
        const name = rowValue || documentNameUpperCase(defaultDraftFileName(item.file.name))
        const repeated = findRepeatedDocument({ name }, known)
        if (repeated && !(await confirmRepeated(repeated, 'file'))) continue
        known.push({ name })
        pending.push({ ...item, name })
      }
      for (const [index, item] of pending.entries()) {
        setUploading({ current: index + 1, total: pending.length, name: item.file.name })
        try {
          const file = await mutations.uploadAttachment.mutateAsync({ file: item.file, name: item.name })
          uploaded.push(file)
          if (item.rowIndex === null) {
            const currentRows = methods.getValues('attachedDocuments')
            methods.setValue('attachedDocuments', [...currentRows, { value: item.name }], { shouldDirty: true })
          } else if (methods.getValues(`attachedDocuments.${item.rowIndex}.value`) !== item.name) {
            methods.setValue(`attachedDocuments.${item.rowIndex}.value`, item.name, { shouldDirty: true })
          }
        } catch (error) {
          notify.error(dialogErrorMessage(error))
        }
      }
    } finally {
      uploadingRef.current = false
      setUploading(null)
    }
    if (uploaded.length > 0) {
      setReviewQueue((current) => [...current, ...uploaded])
      setReviewProgress(uploaded.length > 1 ? { current: 1, total: uploaded.length } : null)
    }
  }

  const enqueue = (incoming: File[], rowIndex?: number) => {
    if (uploadingRef.current || incoming.length === 0) return
    const accepted = rowIndex === undefined
      ? incoming.slice(0, Math.max(0, ATTACHED_DOCUMENTS_MAX - rows.length))
      : incoming.slice(0, 1)
    if (accepted.length === 0) return
    setDialogError(null)
    void uploadBatch(accepted.map((file) => ({ file, rowIndex: rowIndex ?? null })))
  }

  const startEdit = (file: ProtocolDraftFile) => {
    setEditing(file)
    setDialogError(null)
  }

  const cancelEdit = () => {
    setDialogError(null)
    if (editing) {
      setEditing(null)
      return
    }
    advanceReview()
  }

  const confirmEdit = async (name: string, documentType: string | null = null) => {
    const target = editing ?? reviewQueue[0] ?? null
    if (!target) return
    if (target.kind === 'ATTACHMENT' && !hasDocumentType(documentType)) return
    const fromEditing = editing !== null
    const upperName = documentNameUpperCase(name)
    setSaving(true)
    setDialogError(null)
    try {
      await mutations.rename.mutateAsync({
        fileId: target.id,
        name: upperName,
        documentType: target.kind === 'ATTACHMENT' ? documentType : undefined,
      })
      if (target.kind === 'ATTACHMENT') {
        const index = files.attachments.findIndex((file) => file?.id === target.id)
        if (index >= 0) methods.setValue(`attachedDocuments.${index}.value`, upperName, { shouldDirty: true, shouldTouch: true })
      }
      if (fromEditing) setEditing(null)
      else advanceReview()
    } catch (error) {
      setDialogError(dialogErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const deleteReviewing = async (removeRow: (index: number) => void) => {
    const target = editing ?? reviewQueue[0] ?? null
    if (!target) return
    const fromEditing = editing !== null
    setSaving(true)
    setDialogError(null)
    try {
      await mutations.remove.mutateAsync(target.id)
      const index = files.attachments.findIndex((file) => file?.id === target.id)
      if (index >= 0) removeRow(index)
      if (fromEditing) setEditing(null)
      else advanceReview()
    } catch (error) {
      notify.error(dialogErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const removeAttachment = async (index: number, removeRow: () => void) => {
    const file = files.attachments[index]
    if (!file) {
      removeRow()
      return
    }
    try {
      await mutations.remove.mutateAsync(file.id)
      removeRow()
    } catch (error) {
      notify.error(getProtocolErrorMessage(error))
    }
  }

  const discardServer = async (): Promise<boolean> => {
    try {
      await mutations.discard.mutateAsync()
      return true
    } catch {
      return false
    }
  }

  return {
    files,
    documents,
    loading: query.isPending,
    loadFailed: query.isError,
    reload: () => { void query.refetch() },
    busy,
    hasFiles: hasWizardDraftFiles(files),
    uploading,
    reviewing: editing ?? reviewQueue[0] ?? null,
    reviewProgress: editing ? undefined : (reviewProgress ?? undefined),
    saving,
    dialogError,
    repeatDialog,
    enqueue,
    startEdit,
    cancelEdit,
    confirmEdit,
    deleteReviewing,
    removeAttachment,
    discardServer,
    loadFile: (file: ProtocolDraftFile) => () => downloadProtocolDraftFile(draftId, file.id),
  }
}
