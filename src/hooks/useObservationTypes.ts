import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/api/client'
import type { Committee, CreateObservationTypeInput, ObservationType, UpdateObservationTypeInput } from '@/types/entities'

export function useObservationTypes(committee?: Committee, search?: string) {
  const params = new URLSearchParams()
  if (committee) params.set('committee', committee)
  if (search) params.set('search', search)
  const query = params.toString()
  return useQuery({
    queryKey: search ? ['observation-types', committee, search] : ['observation-types', committee],
    queryFn: () => apiFetch<ObservationType[]>(`/observation-types${query ? `?${query}` : ''}`),
    select: (types) => committee ? types.filter((type) => type.committees.includes(committee)) : types,
  })
}
export function useSaveObservationType() {
  const client = useQueryClient()
  return useMutation({ mutationFn: ({ id, ...body }: ({ id?: never } & CreateObservationTypeInput) | ({ id: string } & UpdateObservationTypeInput)) =>
    apiFetch<ObservationType>(id ? `/observation-types/${id}` : '/observation-types', { method: id ? 'PATCH' : 'POST', body }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['observation-types'] }),
  })
}
export function useDeleteObservationType() {
  const client = useQueryClient()
  return useMutation({ mutationFn: (id: string) => apiFetch<ObservationType>(`/observation-types/${id}`, { method: 'DELETE' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['observation-types'] }),
  })
}
