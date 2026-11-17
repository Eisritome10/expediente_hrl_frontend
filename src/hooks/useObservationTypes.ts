import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/api/client'
import type { Committee, ObservationType } from '@/types/entities'

export function useObservationTypes(committee?: Committee) {
  return useQuery({ queryKey: ['observation-types', committee], queryFn: () => apiFetch<ObservationType[]>(`/observation-types${committee ? `?committee=${committee}` : ''}`) })
}
export function useSaveObservationType() {
  const client = useQueryClient()
  return useMutation({ mutationFn: ({ id, ...body }: { id?: string; name: string; description: string; committee?: Committee }) =>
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
