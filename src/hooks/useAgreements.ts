import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePagedList } from '@/hooks/usePagedList'
import { useInfiniteList } from '@/hooks/useInfiniteList'
import { notify } from '@/lib/notify'
import {
  createAgreement,
  deleteAgreement,
  getAgreementById,
  listAgreements,
  updateAgreement,
} from '@/api/agreements'
import { getAgreementErrorMessage } from '@/pages/agreements/agreement-error-messages'
import type { CreateAgreementInput, UpdateAgreementInput } from '@/types/entities'

export function usePagedAgreementsList(filters: { search?: string }) {
  return usePagedList({
    queryKey: ['agreements', 'list'],
    filtersKey: JSON.stringify(filters),
    fetchPage: (pagination) => listAgreements({ ...filters, ...pagination }),
  })
}

export function useInfiniteAgreementsList(filters: { search?: string }) {
  return useInfiniteList({
    queryKey: ['agreements', 'list', 'infinite', filters],
    fetchPage: ({ page, limit }) => listAgreements({ ...filters, page, limit }),
  })
}

export function useAgreementsList(params: { page?: number; limit?: number } = {}) {
  return useQuery({
    queryKey: ['agreements', 'list', params.page ?? 1, params.limit ?? 20],
    queryFn: () => listAgreements(params),
    placeholderData: (previous) => previous,
  })
}

export function useAgreement(id: string | null) {
  return useQuery({
    queryKey: ['agreements', 'detail', id],
    queryFn: () => getAgreementById(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateAgreement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateAgreementInput) => createAgreement(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['agreements'] })
      notify.success('Convenio creado', { description: created.name })
    },
  })
}

export function useUpdateAgreement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateAgreementInput }) => updateAgreement(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreements'] })
      notify.success('Convenio actualizado')
    },
  })
}

export function useDeleteAgreement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteAgreement(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreements'] })
      notify.success('Convenio eliminado')
    },
    onError: (error) => { if (!(error instanceof ConfirmationCancelledError)) notify.error(getAgreementErrorMessage(error)) },
  })
}
