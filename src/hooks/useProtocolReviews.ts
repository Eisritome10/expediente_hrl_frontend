import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/notify'
import { createProtocolReview, listProtocolReviews } from '@/api/protocol-reviews'
import type { CreateProtocolReviewInput, ProtocolReview } from '@/types/entities'

export function useProtocolReviewsList(protocolId: string | null, params: { page?: number; limit?: number } = {}) {
  return useQuery({
    queryKey: ['protocol-reviews', protocolId, params],
    queryFn: () => listProtocolReviews(protocolId as string, params),
    enabled: Boolean(protocolId),
  })
}

/** Reúne todas las páginas para no ocultar observaciones pendientes en historiales largos. */
export function useAllProtocolReviews(protocolId: string | null) {
  return useQuery({
    queryKey: ['protocol-reviews', protocolId, 'all'],
    enabled: Boolean(protocolId),
    queryFn: async () => {
      const reviews: ProtocolReview[] = []
      let page = 1
      for (;;) {
        const result = await listProtocolReviews(protocolId as string, { page, limit: 100 })
        reviews.push(...result.data)
        if (result.data.length === 0 || reviews.length >= result.meta.total) return { data: reviews }
        page += 1
      }
    },
  })
}

export function useCreateProtocolReview(protocolId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateProtocolReviewInput) => createProtocolReview(protocolId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protocols'] })
      queryClient.invalidateQueries({ queryKey: ['protocol-reviews', protocolId] })
      notify.success('Dictamen de revisión registrado')
    },
  })
}
