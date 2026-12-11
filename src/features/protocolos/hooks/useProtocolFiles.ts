import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { assessCorrection, type AssessCorrectionInput, addAttachmentFile, deleteProtocolFile, listProtocolFiles, listSubmissions, renameProtocolFile, uploadProtocolFile, uploadAttachmentFile, submitCorrection, type ProtocolFileDeleteResult, type ProtocolFilesScope, type SubmitCorrectionInput } from '@/api/protocol-files'
import { submitDischarge, registerCorrection, assessCorrectionGroup, type RegisterCorrectionInput, type AssessCorrectionGroupInput } from '@/api/protocol-files'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { notify } from '@/lib/notify'
import type { ProtocolFile } from '@/types/entities'

export function useProtocolFiles(protocolId: string | null, scope: ProtocolFilesScope) {
  return useQuery({
    queryKey: ['protocol-files', protocolId, scope, 'files'],
    queryFn: () => listProtocolFiles(protocolId as string, scope),
    enabled: Boolean(protocolId),
  })
}

export function useProtocolSubmissions(protocolId: string | null, scope: ProtocolFilesScope) {
  return useQuery({
    queryKey: ['protocol-files', protocolId, scope, 'submissions'],
    queryFn: () => listSubmissions(protocolId as string, scope),
    enabled: Boolean(protocolId),
  })
}

function useFileMutation<T, TData = unknown>(protocolId: string, mutationFn: (input: T) => Promise<TData>, message: string | ((data: TData) => string), errorMessage = getProtocolErrorMessage, invalidateOnError = false) {
  const queryClient = useQueryClient()
  const invalidate = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['protocol-files', protocolId] }),
    queryClient.invalidateQueries({ queryKey: ['protocols'] }),
    queryClient.invalidateQueries({ queryKey: ['protocol-reviews', protocolId] }),
  ])
  return useMutation({
    mutationFn,
    onSuccess: async (data) => {
      notify.success(typeof message === 'string' ? message : message(data))
      await invalidate()
    },
    // Único aviso de error de las mutaciones: los consumidores no deben repetir el toast.
    onError: async (error) => {
      notify.error(errorMessage(error))
      if (invalidateOnError) await invalidate()
    },
  })
}

export function useUploadProtocolFile(protocolId: string) {
  return useFileMutation(protocolId, (file: File) => uploadProtocolFile(protocolId, file), 'Archivo del protocolo guardado')
}

export function useUploadAttachmentFile(protocolId: string) {
  return useFileMutation(protocolId, ({ documentName, file, documentType }: { documentName: string; file: File; documentType?: string | null }) => uploadAttachmentFile(protocolId, documentName, file, documentType), 'Adjunto guardado')
}

export function useAddAttachmentFile(protocolId: string) {
  return useFileMutation(protocolId, ({ name, file, documentType }: { name: string | null; file: File; documentType?: string | null }) => addAttachmentFile(protocolId, name, file, documentType), 'Adjunto guardado')
}

/** Registra una nueva versión de un documento existente conservando su tipo vigente. */
export function useUploadDocumentVersion(protocolId: string) {
  return useFileMutation(
    protocolId,
    ({ target, upload }: { target: ProtocolFile; upload: File }) => target.kind === 'PROTOCOL'
      ? uploadProtocolFile(protocolId, upload)
      : uploadAttachmentFile(protocolId, target.documentName ?? '', upload),
    (data: ProtocolFile) => `Nueva versión registrada (v${data.version})`,
  )
}

export function useRenameProtocolFile(protocolId: string) {
  return useFileMutation(protocolId, ({ fileId, name, documentType }: { fileId: string; name: string; documentType?: string | null }) => renameProtocolFile(protocolId, fileId, name, documentType), 'Nombre actualizado')
}

export function useDeleteProtocolFile(protocolId: string) {
  return useFileMutation(
    protocolId,
    (fileId: string) => deleteProtocolFile(protocolId, fileId),
    (result: ProtocolFileDeleteResult) => result.outcome === 'DELETED' ? 'Archivo eliminado' : 'Archivo archivado en el historial',
  )
}

export function useSubmitCorrection(protocolId: string) {
  return useFileMutation(protocolId, (input: SubmitCorrectionInput) => submitCorrection(protocolId, input), 'Subsanación enviada', getProtocolErrorMessage, true)
}

export function useAssessCorrection(protocolId: string) {
  return useFileMutation(protocolId, (input: AssessCorrectionInput) => assessCorrection(protocolId, input), 'Revisión de subsanación registrada')
}

export function useRegisterCorrection(protocolId: string) {
  return useFileMutation(protocolId, (input: RegisterCorrectionInput) => registerCorrection(protocolId, input), 'Subsanación registrada', getProtocolErrorMessage, true)
}

export function useAssessCorrectionGroup(protocolId: string) {
  return useFileMutation(protocolId, (input: AssessCorrectionGroupInput) => assessCorrectionGroup(protocolId, input), 'Revisión de subsanación registrada', getProtocolErrorMessage, true)
}

export function useSubmitDischarge(protocolId: string) {
  return useFileMutation(protocolId, ({ observationId, detail }: { observationId: string; detail: string }) => submitDischarge(protocolId, observationId, detail), 'Descargo enviado', getProtocolErrorMessage, true)
}
