import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/notify'
import {
  createReviewType,
  deleteReviewType,
  getReviewTypeById,
  listReviewTypes,
  updateReviewType,
} from '@/api/review-types'
import { getReviewTypeErrorMessage } from '@/pages/review-types/review-type-error-messages'
import type { CreateReviewTypeInput, UpdateReviewTypeInput } from '@/types/entities'

export function useReviewTypesList(params: { page?: number; limit?: number } = {}, enabled = true) {
  return useQuery({
    queryKey: ['review-types', 'list', params.page ?? 1, params.limit ?? 20],
    queryFn: () => listReviewTypes(params),
    enabled,
    placeholderData: (previous) => previous,
  })
}

export function useReviewType(id: string | null) {
  return useQuery({
    queryKey: ['review-types', 'detail', id],
    queryFn: () => getReviewTypeById(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateReviewType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateReviewTypeInput) => createReviewType(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['review-types'] })
      notify.success('Tipo de revisión creado', { description: created.name })
    },
  })
}

export function useUpdateReviewType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateReviewTypeInput }) => updateReviewType(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['review-types'] })
      notify.success('Tipo de revisión actualizado')
    },
  })
}

export function useDeleteReviewType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteReviewType(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['review-types'] })
      notify.success('Tipo de revisión eliminado')
    },
    onError: (error) => { if (!(error instanceof ConfirmationCancelledError)) notify.error(getReviewTypeErrorMessage(error)) },
  })
}
