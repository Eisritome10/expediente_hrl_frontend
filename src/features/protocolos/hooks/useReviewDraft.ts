import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteReviewDraftReport,
  discardReviewDraft,
  getReviewDraft,
  saveReviewDraftPayload,
  submitReviewDraft,
  uploadReviewDraftReport,
  type SaveReviewDraftInput,
  type SubmitReviewDraftInput,
} from '@/api/review-drafts'
import type { Committee, ReviewDraft } from '@/types/entities'

export function reviewDraftKey(protocolId: string, committee: Committee) {
  return ['review-draft', protocolId, committee] as const
}

export function useReviewDraftQuery(
  protocolId: string | null,
  committee: Committee,
  { touch = false, enabled = true }: { touch?: boolean; enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: reviewDraftKey(protocolId as string, committee),
    queryFn: () => getReviewDraft(protocolId as string, committee, touch),
    enabled: Boolean(protocolId) && enabled,
    refetchOnWindowFocus: false,
    ...(touch ? { refetchOnMount: 'always' as const } : {}),
  })
}

export function useReviewDraftMutations(protocolId: string, committee: Committee) {
  const queryClient = useQueryClient()
  const key = reviewDraftKey(protocolId, committee)

  const savePayload = useMutation({
    mutationFn: (input: SaveReviewDraftInput) => saveReviewDraftPayload(protocolId, committee, input),
    onSuccess: (draft) => {
      if (typeof draft !== 'object' || draft === null || !('exists' in draft)) return
      // Conserva el informe vigente si su subida o retiro terminó durante el guardado.
      queryClient.setQueryData<ReviewDraft>(key, (current) => current
        ? { ...current, exists: draft.exists, payload: { ...current.payload, ...draft.payload }, updatedAt: draft.updatedAt, expiresAt: draft.expiresAt }
        : draft)
    },
  })

  const uploadReport = useMutation({
    mutationFn: (file: File) => uploadReviewDraftReport(protocolId, committee, file),
    onSuccess: (draft) => {
      queryClient.setQueryData<ReviewDraft>(key, (current) => current
        ? { ...current, exists: draft.exists, report: draft.report, updatedAt: draft.updatedAt, expiresAt: draft.expiresAt }
        : draft)
    },
  })

  const removeReport = useMutation({
    mutationFn: () => deleteReviewDraftReport(protocolId, committee),
    onSuccess: () => {
      queryClient.setQueryData<ReviewDraft>(key, (current) => current ? { ...current, report: null } : current)
    },
  })

  const discard = useMutation({
    mutationFn: () => discardReviewDraft(protocolId, committee),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: key })
    },
  })

  const submit = useMutation({
    mutationFn: (input: SubmitReviewDraftInput) => submitReviewDraft(protocolId, committee, input),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: key })
      void queryClient.invalidateQueries({ queryKey: ['protocols'] })
      void queryClient.invalidateQueries({ queryKey: ['protocol-reviews', protocolId] })
      void queryClient.invalidateQueries({ queryKey: ['protocol-files', protocolId] })
    },
  })

  return { savePayload, uploadReport, removeReport, discard, submit }
}
