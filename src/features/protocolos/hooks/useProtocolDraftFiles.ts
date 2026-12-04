import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteProtocolDraftFile,
  discardProtocolDraftFiles,
  listProtocolDraftFiles,
  renameProtocolDraftFile,
  uploadProtocolDraftAttachment,
  uploadProtocolDraftProtocol,
} from '@/api/protocol-drafts'
import type { ProtocolDraftFile } from '@/types/entities'

export function protocolDraftFilesKey(draftId: string) {
  return ['protocol-draft-files', draftId] as const
}

export function useProtocolDraftFilesList(draftId: string | null) {
  return useQuery({
    queryKey: protocolDraftFilesKey(draftId as string),
    queryFn: () => listProtocolDraftFiles(draftId as string),
    enabled: Boolean(draftId),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

export function useProtocolDraftFileMutations(draftId: string) {
  const queryClient = useQueryClient()
  const key = protocolDraftFilesKey(draftId)
  const updateFiles = (update: (files: ProtocolDraftFile[]) => ProtocolDraftFile[]) =>
    queryClient.setQueryData<ProtocolDraftFile[]>(key, (current) => update(current ?? []))

  const uploadProtocol = useMutation({
    mutationFn: ({ file, name }: { file: File; name: string }) => uploadProtocolDraftProtocol(draftId, file, name),
    onSuccess: (file) => updateFiles((files) => [...files.filter((item) => item.kind !== 'PROTOCOL'), file]),
  })

  const uploadAttachment = useMutation({
    mutationFn: ({ file, name }: { file: File; name: string }) => uploadProtocolDraftAttachment(draftId, file, name),
    onSuccess: (file) => updateFiles((files) => [...files, file]),
  })

  const rename = useMutation({
    mutationFn: ({ fileId, name }: { fileId: string; name: string }) => renameProtocolDraftFile(draftId, fileId, name),
    onSuccess: (file) => updateFiles((files) => files.map((item) => (item.id === file.id ? file : item))),
  })

  const remove = useMutation({
    mutationFn: (fileId: string) => deleteProtocolDraftFile(draftId, fileId),
    onSuccess: (_result, fileId) => updateFiles((files) => files.filter((item) => item.id !== fileId)),
  })

  const discard = useMutation({
    mutationFn: () => discardProtocolDraftFiles(draftId),
    onSuccess: () => updateFiles(() => []),
  })

  return { uploadProtocol, uploadAttachment, rename, remove, discard }
}
