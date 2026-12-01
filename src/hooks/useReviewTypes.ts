import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePagedList } from '@/hooks/usePagedList'
import { useInfiniteList } from '@/hooks/useInfiniteList'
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

export function usePagedReviewTypesList(filters: { search?: string }) {
  return usePagedList({
    queryKey: ['review-types', 'list'],
    filtersKey: JSON.stringify(filters),
    fetchPage: (pagination) => listReviewTypes({ ...filters, ...pagination }),
  })
}

export function useInfiniteReviewTypesList(filters: { search?: string }) {
  return useInfiniteList({
    queryKey: ['review-types', 'list', 'infinite', filters],
    fetchPage: ({ page, limit }) => listReviewTypes({ ...filters, page, limit }),
  })
}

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
