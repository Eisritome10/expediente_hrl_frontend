import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import {
  deleteCorrectionDraftFile,
  discardCorrectionDraft,
  getCorrectionDraft,
  saveCorrectionDraftPayload,
  submitCorrectionDraft,
  updateCorrectionDraftFile,
  uploadCorrectionDraftFile,
  type SaveCorrectionDraftInput,
  type SubmitCorrectionDraftInput,
} from '@/api/correction-drafts'
import type { CorrectionDraft, CorrectionDraftItemInput } from '@/types/entities'

export function correctionDraftKey(protocolId: string, scope: ProtocolFilesScope) {
  return ['correction-draft', protocolId, scope] as const
}

export function useCorrectionDraftQuery(
  protocolId: string | null,
  scope: ProtocolFilesScope,
  { touch = false }: { touch?: boolean } = {},
) {
  return useQuery({
    queryKey: correctionDraftKey(protocolId as string, scope),
    queryFn: () => getCorrectionDraft(protocolId as string, scope, touch),
    enabled: Boolean(protocolId),
    refetchOnWindowFocus: false,
  })
}

type UploadFileInput = { file: File; item: CorrectionDraftItemInput }
type UpdateFileInput = { fileId: string; item: CorrectionDraftItemInput; originalName?: string }

export function useCorrectionDraftMutations(protocolId: string, scope: ProtocolFilesScope) {
  const queryClient = useQueryClient()
  const key = correctionDraftKey(protocolId, scope)

  const savePayload = useMutation({
    mutationFn: (input: SaveCorrectionDraftInput) => saveCorrectionDraftPayload(protocolId, scope, input),
    onSuccess: (draft) => {
      if (typeof draft !== 'object' || draft === null || !('exists' in draft)) return
      // Fusión parcial: conserva los archivos que ya estén en caché mientras se
      // guardan cambios de payload.
      queryClient.setQueryData<CorrectionDraft>(key, (current) => current
        ? { ...current, exists: true, payload: draft.payload, updatedAt: draft.updatedAt, expiresAt: draft.expiresAt }
        : draft)
    },
  })

  const uploadFile = useMutation({
    mutationFn: ({ file, item }: UploadFileInput) => uploadCorrectionDraftFile(protocolId, scope, file, item),
    onSuccess: (file) => {
      const current = queryClient.getQueryData<CorrectionDraft>(key)
      if (!current) {
        void queryClient.invalidateQueries({ queryKey: key })
        return
      }
      queryClient.setQueryData<CorrectionDraft>(key, { ...current, exists: true, files: [...current.files, file] })
    },
  })

  const updateFile = useMutation({
    mutationFn: ({ fileId, item, originalName }: UpdateFileInput) => updateCorrectionDraftFile(protocolId, scope, fileId, item, originalName),
    onSuccess: (file) => {
      queryClient.setQueryData<CorrectionDraft>(key, (current) => current
        ? { ...current, files: current.files.map((item) => (item.id === file.id ? file : item)) }
        : current)
    },
  })

  const removeFile = useMutation({
    mutationFn: (fileId: string) => deleteCorrectionDraftFile(protocolId, scope, fileId),
    onSuccess: (_result, fileId) => {
      queryClient.setQueryData<CorrectionDraft>(key, (current) => current
        ? { ...current, files: current.files.filter((item) => item.id !== fileId) }
        : current)
    },
  })

  const discard = useMutation({
    mutationFn: () => discardCorrectionDraft(protocolId, scope),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: key })
    },
  })

  const submit = useMutation({
    mutationFn: (input: SubmitCorrectionDraftInput) => submitCorrectionDraft(protocolId, scope, input),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: key })
      void queryClient.invalidateQueries({ queryKey: ['protocol-files', protocolId] })
      void queryClient.invalidateQueries({ queryKey: ['protocols'] })
      void queryClient.invalidateQueries({ queryKey: ['protocol-reviews', protocolId] })
    },
  })

  return { savePayload, uploadFile, updateFile, removeFile, discard, submit }
}
