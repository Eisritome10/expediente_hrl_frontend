import { useQuery } from '@tanstack/react-query'
import type { ProtocolDraft } from '@/features/protocolos/schemas/protocol-draft.schema'
import { reviewDraftReferences } from '@/features/protocolos/components/protocol-draft-references'

export function useDraftReferenceReview(draftId: string, draft: ProtocolDraft | null | undefined) {
  return useQuery({
    networkMode: 'always',
    queryKey: ['protocol-draft-references', draft?.userId, draftId, draft?.savedAt],
    queryFn: () => reviewDraftReferences(draft!.values),
    enabled: !!draft,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    structuralSharing: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
