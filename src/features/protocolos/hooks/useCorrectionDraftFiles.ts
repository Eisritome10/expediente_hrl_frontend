import { useEffect, useRef, useState } from 'react'
import { downloadCorrectionDraftFile } from '@/api/correction-drafts'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { useCorrectionDraftMutations } from './useCorrectionDraft'
import { draftFilesToEntries } from '../components/correction-wizard-payload'
import type { CorrectionCurrentFileLike } from '../components/correction-entry-drafts'
import { validateCorrectionEntries, type CorrectionReservations } from '../components/correction-submission-files'
import { getProtocolErrorMessage } from '../components/protocol-error-messages'
import type { CorrectionDraftFile, CorrectionDraftItemInput } from '@/types/entities'

export function useCorrectionDraftFiles({ protocolId, scope, files, currentFiles, reservations, attachedDocuments }: {
  protocolId: string
  scope: ProtocolFilesScope
  files: readonly CorrectionDraftFile[]
  currentFiles: readonly CorrectionCurrentFileLike[]
  reservations: CorrectionReservations
  attachedDocuments: readonly string[]
}) {
  const mutations = useCorrectionDraftMutations(protocolId, scope)
  const lock = useRef(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!busy) return
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [busy])

  const runLocked = async (
    task: () => Promise<void>,
    networkFallback = true,
  ): Promise<string | null> => {
    if (lock.current) return 'Espera a que termine la operación actual.'
    lock.current = true
    setBusy(true)
    try {
      await task()
      return null
    } catch (error) {
      if (networkFallback && error instanceof TypeError) {
        return 'No se pudo conectar con el servidor.'
      }
      return getProtocolErrorMessage(error)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  const uploadToSlot = async (file: File, item: CorrectionDraftItemInput): Promise<string | null> => {
    if (lock.current) return 'Espera a que termine la operación actual.'
    const error = validateCorrectionEntries({
      entries: [...draftFilesToEntries(files), { file, item: item.action === 'REPLACE'
        ? { action: 'REPLACE', targetFileId: item.targetFileId ?? '' }
        : {
            action: 'ADD',
            documentName: item.documentName ?? '',
            ...(item.documentType ? { documentType: item.documentType } : {}),
          } }], requiresFiles: false,
      currentFiles, attachedDocuments: [...attachedDocuments], reservations,
    })
    if (error) return error
    return runLocked(async () => {
      await mutations.uploadFile.mutateAsync({ file, item })
    })
  }
  const updateDocumentType = (file: CorrectionDraftFile, documentType: string | null): Promise<string | null> =>
    runLocked(async () => {
      await mutations.updateFile.mutateAsync({ fileId: file.id, item: { action: 'ADD', documentType } })
    })
  const renameFile = (file: CorrectionDraftFile, originalName: string): Promise<string | null> =>
    runLocked(async () => {
      await mutations.updateFile.mutateAsync({
        fileId: file.id,
        item: {
          action: file.action,
          ...(file.action === 'REPLACE'
            ? { targetFileId: file.targetFileId ?? undefined }
            : { documentName: file.documentName ?? '' }),
          ...(file.documentType != null ? { documentType: file.documentType } : {}),
        },
        originalName,
      })
    })
  const updateAddFile = (
    file: CorrectionDraftFile,
    input: { originalName: string; documentName: string; documentType: string | null },
  ): Promise<string | null> =>
    runLocked(async () => {
      await mutations.updateFile.mutateAsync({
        fileId: file.id,
        item: {
          action: 'ADD',
          documentName: input.documentName,
          documentType: input.documentType,
        },
        originalName: input.originalName,
      })
    })
  const removeFile = (fileId: string): Promise<string | null> =>
    runLocked(async () => {
      await mutations.removeFile.mutateAsync(fileId)
    }, false)
  return { busy, uploadToSlot, updateDocumentType, renameFile, updateAddFile, removeFile,
    loadFile: (file: CorrectionDraftFile) => () => downloadCorrectionDraftFile(protocolId, scope, file.id) }
}
