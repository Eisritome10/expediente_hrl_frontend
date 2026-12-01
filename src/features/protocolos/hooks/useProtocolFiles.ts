import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { assessCorrection, type AssessCorrectionInput, listProtocolFiles, listSubmissions, uploadProtocolFile, uploadAttachmentFile, uploadReviewReport, submitCorrection, type ProtocolFilesScope, type SubmitCorrectionInput } from '@/api/protocol-files'
import { registerCorrection, assessCorrectionGroup, type RegisterCorrectionInput, type AssessCorrectionGroupInput } from '@/api/protocol-files'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { notify } from '@/lib/notify'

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

function useFileMutation<T>(protocolId: string, mutationFn: (input: T) => Promise<unknown>, message: string, errorMessage = getProtocolErrorMessage, invalidateOnError = false) {
  const queryClient = useQueryClient()
  const invalidate = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['protocol-files', protocolId] }),
    queryClient.invalidateQueries({ queryKey: ['protocols'] }),
    queryClient.invalidateQueries({ queryKey: ['protocol-reviews', protocolId] }),
  ])
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      notify.success(message)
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
  return useFileMutation(protocolId, ({ documentName, file }: { documentName: string; file: File }) => uploadAttachmentFile(protocolId, documentName, file), 'Adjunto guardado')
}

export function useUploadReviewReport(protocolId: string, errorMessage?: (error: unknown) => string) {
  return useFileMutation(protocolId, ({ reviewId, file }: { reviewId: string; file: File }) => uploadReviewReport(protocolId, reviewId, file), 'Informe de observación guardado', errorMessage)
}

export function useSubmitCorrection(protocolId: string) {
  return useFileMutation(protocolId, (input: SubmitCorrectionInput) => submitCorrection(protocolId, input), 'Subsanación enviada')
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
