import { useEffect } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { NUMERO_EXPEDIENTE_PATTERN } from '@/lib/comprobante'
import { notify } from '@/lib/notify'
import {
  createProtocol,
  editProtocol,
  getMyProtocolById,
  getProtocolById,
  listMyProtocols,
  listProtocols,
  updateProtocol,
  saveEthicsAssessment,
} from '@/api/protocols'
import { ApiError } from '@/types/common'
import type { CreateProtocolInput, EditProtocolInput, Protocol, ProtocolListFilters, UpdateProtocolInput, RiskLevel, Committee, ProtocolStage } from '@/types/entities'

export const PROTOCOLS_PAGE_SIZE = 20

export function useInfiniteProtocolsList(filters: ProtocolListFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: ['protocols', 'list', 'infinite', filters],
    queryFn: ({ pageParam }) => listProtocols({ ...filters, page: pageParam, limit: PROTOCOLS_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: ({ data, meta }) => (
      data.length > 0 && meta.page * meta.limit < meta.total ? meta.page + 1 : undefined
    ),
    gcTime: 0,
    enabled,
  })
}

export function useRegisteredExpedient(
  expedientNumber: string,
  { enabled = true }: { enabled?: boolean } = {},
): UseQueryResult<Protocol | null> {
  const canCheck = enabled && NUMERO_EXPEDIENTE_PATTERN.test(expedientNumber)
  const query = useQuery<Protocol | null>({
    networkMode: 'always',
    queryKey: ['protocols', 'expedient', expedientNumber],
    queryFn: async () => {
      if (!NUMERO_EXPEDIENTE_PATTERN.test(expedientNumber)) return null
      let read = 0
      for (let page = 1; ; page++) {
        const result = await listProtocols({ expedientNumber, page, limit: 100 })
        const match = result.data.find((protocol) => protocol.expedientNumber === expedientNumber)
        if (match) return match
        read += result.data.length
        if (!result.data.length || read >= result.meta.total) return null
      }
    },
    enabled: canCheck,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
    retry: 1,
  })
  const { refetch } = query
  useEffect(() => {
    if (!canCheck) return
    // React Query observa visibilidad; cubrir también el regreso a la ventana.
    const onFocus = () => { void refetch({ cancelRefetch: false }) }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [canCheck, refetch])
  return query
}

export function useProtocolsList(params: { page: number; limit: number } & ProtocolListFilters) {
  return useQuery({
    queryKey: ['protocols', 'list', params],
    queryFn: () => listProtocols(params),
    placeholderData: (previous) => previous,
  })
}

export function useProtocol(id: string | null) {
  return useQuery({
    queryKey: ['protocols', 'detail', id],
    queryFn: () => getProtocolById(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateProtocol() {
  const queryClient = useQueryClient()
  return useMutation({
    networkMode: 'always',
    mutationFn: (payload: CreateProtocolInput) => createProtocol(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['protocols'] })
      notify.success('Protocolo registrado', { description: `Expediente ${created.expedientNumber}` })
    },
  })
}

export function useSaveEthicsAssessment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string; riskLevel: RiskLevel; reviewTypeId: string }) => saveEthicsAssessment(id, payload),
    onSuccess: (protocol) => {
      queryClient.setQueryData(['protocols', 'detail', protocol.id], protocol)
      queryClient.invalidateQueries({ queryKey: ['protocols', 'list'] })
      notify.success('Evaluación ética guardada')
    },
  })
}

export function useUpdateProtocol() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateProtocolInput }) => updateProtocol(id, payload),
    onSuccess: async (protocol) => {
      queryClient.setQueryData(['protocols', 'detail', protocol.id], protocol)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['protocols'] }),
        queryClient.invalidateQueries({ queryKey: ['protocol-reviews', protocol.id] }),
      ])
    },
  })
}

export function useEditProtocol() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: EditProtocolInput }) => editProtocol(id, payload),
    onSuccess: async (protocol) => {
      queryClient.setQueryData(['protocols', 'detail', protocol.id], protocol)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['protocols'] }),
        queryClient.invalidateQueries({ queryKey: ['protocol-reviews', protocol.id] }),
      ])
    },
  })
}


export function useMyProtocolsList(params: { page: number; limit: number; committee?: Committee; stage?: ProtocolStage }) {
  return useQuery({
    queryKey: ['protocols', 'mine', params],
    queryFn: () => listMyProtocols(params),
    placeholderData: (previous) => previous,
    // Un 403 (cuenta sin investigador vinculado) no se arregla reintentando.
    retry: (failureCount, error) => !(error instanceof ApiError && error.status === 403) && failureCount < 2,
  })
}

export function useMyProtocol(id: string | null) {
  return useQuery({
    queryKey: ['protocols', 'mine', 'detail', id],
    queryFn: () => getMyProtocolById(id as string),
    enabled: Boolean(id),
    // Un 403 (cuenta sin investigador vinculado) o un 404 (ajeno/inexistente) no se arreglan reintentando.
    retry: (failureCount, error) =>
      !(error instanceof ApiError && (error.status === 403 || error.status === 404)) && failureCount < 2,
  })
}
