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
    lock.current = true
    setBusy(true)
    try {
      await mutations.uploadFile.mutateAsync({ file, item })
      return null
    } catch (error) {
      return error instanceof TypeError ? 'No se pudo conectar con el servidor.' : getProtocolErrorMessage(error)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const updateDocumentType = async (file: CorrectionDraftFile, documentType: string | null): Promise<string | null> => {
    if (lock.current) return 'Espera a que termine la operación actual.'
    lock.current = true
    setBusy(true)
    try {
      await mutations.updateFile.mutateAsync({ fileId: file.id, item: { action: 'ADD', documentType } })
      return null
    } catch (error) {
      return error instanceof TypeError ? 'No se pudo conectar con el servidor.' : getProtocolErrorMessage(error)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const renameFile = async (file: CorrectionDraftFile, originalName: string): Promise<string | null> => {
    if (lock.current) return 'Espera a que termine la operación actual.'
    lock.current = true
    setBusy(true)
    try {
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
      return null
    } catch (error) {
      return error instanceof TypeError ? 'No se pudo conectar con el servidor.' : getProtocolErrorMessage(error)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const removeFile = async (fileId: string): Promise<string | null> => {
    if (lock.current) return 'Espera a que termine la operación actual.'
    lock.current = true
    setBusy(true)
    try {
      await mutations.removeFile.mutateAsync(fileId)
      return null
    } catch (error) {
      return getProtocolErrorMessage(error)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return { busy, uploadToSlot, updateDocumentType, renameFile, removeFile,
    loadFile: (file: CorrectionDraftFile) => () => downloadCorrectionDraftFile(protocolId, scope, file.id) }
}
