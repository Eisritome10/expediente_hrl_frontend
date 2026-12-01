import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePagedList } from '@/hooks/usePagedList'
import { useInfiniteList } from '@/hooks/useInfiniteList'
import { notify } from '@/lib/notify'
import {
  createDestination,
  deleteDestination,
  getDestinationById,
  listDestinations,
  updateDestination,
} from '@/api/destinations'
import { getDestinationErrorMessage } from '@/pages/destinations/destination-error-messages'
import type { CreateDestinationInput, UpdateDestinationInput } from '@/types/entities'

export function usePagedDestinationsList(filters: { search?: string }) {
  return usePagedList({
    queryKey: ['destinations', 'list'],
    filtersKey: JSON.stringify(filters),
    fetchPage: (pagination) => listDestinations({ ...filters, ...pagination }),
  })
}

export function useInfiniteDestinationsList(filters: { search?: string }) {
  return useInfiniteList({
    queryKey: ['destinations', 'list', 'infinite', filters],
    fetchPage: ({ page, limit }) => listDestinations({ ...filters, page, limit }),
  })
}

export function useDestinationsList(params: { page: number; limit: number }) {
  return useQuery({
    queryKey: ['destinations', 'list', params.page, params.limit],
    queryFn: () => listDestinations(params),
    placeholderData: (previous) => previous,
  })
}

export function useDestination(id: string | null) {
  return useQuery({
    queryKey: ['destinations', 'detail', id],
    queryFn: () => getDestinationById(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateDestination() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateDestinationInput) => createDestination(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['destinations'] })
      notify.success('Destino creado', { description: created.description })
    },
  })
}

export function useUpdateDestination() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateDestinationInput }) => updateDestination(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['destinations'] })
      notify.success('Destino actualizado')
    },
  })
}

export function useDeleteDestination() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteDestination(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['destinations'] })
      notify.success('Destino eliminado')
    },
    onError: (error) => { if (!(error instanceof ConfirmationCancelledError)) notify.error(getDestinationErrorMessage(error)) },
  })
}
