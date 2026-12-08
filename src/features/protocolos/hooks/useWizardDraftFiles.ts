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
import { normalizeDocumentName } from '@/features/protocolos/components/protocol-file-rules'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { notify } from '@/lib/notify'
import type { ProtocolDraftFile } from '@/types/entities'
import { useProtocolDraftFileMutations, useProtocolDraftFilesList } from './useProtocolDraftFiles'

export type WizardDraftFileSlot = 'protocol' | 'attachment'

type WizardDraftUploadItem = {
  file: File
  rowIndex: number | null
}

const EMPTY_ROWS: ProtocolFormValues['attachedDocuments'] = []

function dialogErrorMessage(error: unknown): string {
  if (error instanceof TypeError) return 'No se pudo conectar con el servidor.'
  return getProtocolErrorMessage(error)
}

export function useWizardDraftFiles(methods: UseFormReturn<ProtocolFormValues>, draftId: string) {
  const query = useProtocolDraftFilesList(draftId)
  const mutations = useProtocolDraftFileMutations(draftId)
  const watchedRows = useWatch<ProtocolFormValues, 'attachedDocuments'>({
    control: methods.control,
    name: 'attachedDocuments',
  })
  const rows = watchedRows ?? EMPTY_ROWS
  const files = useMemo(() => buildWizardDraftFiles(rows, query.data ?? []), [rows, query.data])
  const attachmentNames = rows.map((row) => row.value).filter((value) => value.trim() !== '')

  const [uploading, setUploading] = useState<{ slot: WizardDraftFileSlot; current: number; total: number; name: string } | null>(null)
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
    || mutations.uploadProtocol.isPending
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

  const uploadBatch = async (slot: WizardDraftFileSlot, items: WizardDraftUploadItem[]) => {
    if (items.length === 0) return
    uploadingRef.current = true
    const usedNames = slot === 'attachment' ? attachmentNames.map(documentNameUpperCase) : []
    const uploaded: ProtocolDraftFile[] = []
    try {
      for (const [index, item] of items.entries()) {
        setUploading({ slot, current: index + 1, total: items.length, name: item.file.name })
        let name: string
        if (slot === 'protocol') {
          name = documentNameUpperCase(defaultDraftFileName('protocol', item.file.name, []))
        } else if (item.rowIndex === null) {
          name = documentNameUpperCase(defaultDraftFileName('attachment', item.file.name, usedNames))
          usedNames.push(name)
        } else {
          const rowValue = documentNameUpperCase((methods.getValues(`attachedDocuments.${item.rowIndex}.value`) ?? '').trim())
          name = rowValue || documentNameUpperCase(defaultDraftFileName('attachment', item.file.name, usedNames))
          if (!rowValue) usedNames.push(name)
        }
        try {
          const file = slot === 'protocol'
            ? await mutations.uploadProtocol.mutateAsync({ file: item.file, name })
            : await mutations.uploadAttachment.mutateAsync({ file: item.file, name })
          uploaded.push(file)
          if (slot === 'attachment') {
            if (item.rowIndex === null) {
              const currentRows = methods.getValues('attachedDocuments')
              methods.setValue('attachedDocuments', [...currentRows, { value: name }], { shouldDirty: true })
            } else if (methods.getValues(`attachedDocuments.${item.rowIndex}.value`) !== name) {
              methods.setValue(`attachedDocuments.${item.rowIndex}.value`, name, { shouldDirty: true })
            }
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

  const enqueue = (slot: WizardDraftFileSlot, incoming: File[], rowIndex?: number) => {
    if (uploadingRef.current || incoming.length === 0) return
    let accepted: File[]
    if (slot === 'protocol') {
      accepted = files.protocol ? [] : incoming.slice(0, 1)
    } else if (rowIndex === undefined) {
      accepted = incoming.slice(0, Math.max(0, ATTACHED_DOCUMENTS_MAX - rows.length))
    } else {
      accepted = incoming.slice(0, 1)
    }
    if (accepted.length === 0) return
    setDialogError(null)
    void uploadBatch(slot, accepted.map((file) => ({ file, rowIndex: rowIndex ?? null })))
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
    const fromEditing = editing !== null
    const upperName = documentNameUpperCase(name)
    setSaving(true)
    setDialogError(null)
    try {
      await mutations.rename.mutateAsync({
        fileId: target.id,
        name: upperName,
        // Solo los adjuntos tienen tipo de documento; en el protocolo se omite.
        documentType: target.kind === 'ATTACHMENT' ? documentType : undefined,
      })
      if (target.kind === 'ATTACHMENT') {
        const currentRows = methods.getValues('attachedDocuments')
        const previousName = normalizeDocumentName(target.documentName ?? '')
        const index = currentRows.findIndex((row) => normalizeDocumentName(row.value) === previousName)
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
      if (target.kind === 'ATTACHMENT') {
        const currentRows = methods.getValues('attachedDocuments')
        const name = normalizeDocumentName(target.documentName ?? '')
        const index = currentRows.findIndex((row) => normalizeDocumentName(row.value) === name)
        if (index >= 0) removeRow(index)
      }
      if (fromEditing) setEditing(null)
      else advanceReview()
    } catch (error) {
      notify.error(dialogErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const removeProtocol = async () => {
    const protocol = files.protocol
    if (!protocol) return
    try {
      await mutations.remove.mutateAsync(protocol.id)
    } catch (error) {
      notify.error(getProtocolErrorMessage(error))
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

  const removeAll = async (removeRows: () => void) => {
    try {
      await mutations.discard.mutateAsync()
      removeRows()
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
    loading: query.isPending,
    loadFailed: query.isError,
    reload: () => { void query.refetch() },
    busy,
    hasFiles: hasWizardDraftFiles(files),
    uploading,
    reviewing: editing ?? reviewQueue[0] ?? null,
    reviewProgress: editing ? undefined : (reviewProgress ?? undefined),
    attachmentNames,
    saving,
    dialogError,
    enqueue,
    startEdit,
    cancelEdit,
    confirmEdit,
    deleteReviewing,
    removeProtocol,
    removeAttachment,
    removeAll,
    discardServer,
    loadFile: (file: ProtocolDraftFile) => () => downloadProtocolDraftFile(draftId, file.id),
  }
}
