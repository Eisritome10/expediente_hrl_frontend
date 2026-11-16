import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/notify'
import {
  getResearcherById,
  linkUserAsResearcher,
  listResearchers,
  lookupResearcherByDni,
} from '@/api/researchers'
import type { LinkUserResearcherInput } from '@/types/entities'

export function useResearchersList(params: { page: number; limit: number }) {
  return useQuery({
    queryKey: ['researchers', 'list', params.page, params.limit],
    queryFn: () => listResearchers(params),
    placeholderData: (previous) => previous,
  })
}

export function useResearcher(id: string | null) {
  return useQuery({
    queryKey: ['researchers', 'detail', id],
    queryFn: () => getResearcherById(id as string),
    enabled: Boolean(id),
  })
}

// Solo consulta cuando el DNI está completo (8 dígitos). Los errores no se reintentan: el formulario cae a modo manual.
export function useReniecLookup(dni: string, enabled: boolean) {
  const isComplete = /^\d{8}$/.test(dni)
  return useQuery({
    queryKey: ['reniec', dni],
    queryFn: () => lookupResearcherByDni(dni),
    enabled: enabled && isComplete,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

export function useLinkUserAsResearcher() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: LinkUserResearcherInput }) =>
      linkUserAsResearcher(userId, payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['researchers'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      notify.success('Investigador vinculado', { description: `${created.firstName} ${created.lastName}` })
    },
  })
}
