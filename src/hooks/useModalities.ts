import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePagedList } from '@/hooks/usePagedList'
import { useInfiniteList } from '@/hooks/useInfiniteList'
import { notify } from '@/lib/notify'
import { createModality, deleteModality, getModalityById, listModalities, updateModality } from '@/api/modalities'
import { getModalityErrorMessage } from '@/pages/modalities/modality-error-messages'
import type { CreateModalityInput, UpdateModalityInput } from '@/types/entities'

export function usePagedModalitiesList(filters: { search?: string }) {
  return usePagedList({
    queryKey: ['modalities', 'list'],
    filtersKey: JSON.stringify(filters),
    fetchPage: (pagination) => listModalities({ ...filters, ...pagination }),
  })
}

export function useInfiniteModalitiesList(filters: { search?: string }) {
  return useInfiniteList({
    queryKey: ['modalities', 'list', 'infinite', filters],
    fetchPage: ({ page, limit }) => listModalities({ ...filters, page, limit }),
  })
}

export function useModalitiesList(params: { page: number; limit: number }) {
  return useQuery({
    queryKey: ['modalities', 'list', params.page, params.limit],
    queryFn: () => listModalities(params),
    placeholderData: (previous) => previous,
  })
}

export function useModality(id: string | null) {
  return useQuery({
    queryKey: ['modalities', 'detail', id],
    queryFn: () => getModalityById(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateModality() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateModalityInput) => createModality(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['modalities'] })
      notify.success('Modalidad creada', { description: created.name })
    },
  })
}

export function useUpdateModality() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateModalityInput }) => updateModality(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['modalities'] })
      notify.success('Modalidad actualizada')
    },
  })
}

export function useDeleteModality() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteModality(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['modalities'] })
      notify.success('Modalidad eliminada')
    },
    onError: (error) => { if (!(error instanceof ConfirmationCancelledError)) notify.error(getModalityErrorMessage(error)) },
  })
}
