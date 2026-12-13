import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePagedList } from '@/hooks/usePagedList'
import { useInfiniteList } from '@/hooks/useInfiniteList'
import { notify } from '@/lib/notify'
import {
  createRequestableDocument,
  deleteRequestableDocument,
  getAvailableRequestableDocuments,
  getRequestableDocumentById,
  listRequestableDocuments,
  updateRequestableDocument,
} from '@/api/requestable-documents'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import type { CreateRequestableDocumentInput, UpdateRequestableDocumentInput } from '@/types/entities'

export function usePagedRequestableDocumentsList(filters: { search?: string }) {
  return usePagedList({
    queryKey: ['requestable-documents', 'list'],
    filtersKey: JSON.stringify(filters),
    fetchPage: (pagination) => listRequestableDocuments({ ...filters, ...pagination }),
  })
}

export function useInfiniteRequestableDocumentsList(filters: { search?: string }) {
  return useInfiniteList({
    queryKey: ['requestable-documents', 'list', 'infinite', filters],
    fetchPage: ({ page, limit }) => listRequestableDocuments({ ...filters, page, limit }),
  })
}

export function useRequestableDocumentsList(params: { page?: number; limit?: number } = {}, enabled = true) {
  return useQuery({
    queryKey: ['requestable-documents', 'list', params.page ?? 1, params.limit ?? 20],
    queryFn: () => listRequestableDocuments(params),
    enabled,
    placeholderData: (previous) => previous,
  })
}

export function useAvailableRequestableDocuments(enabled = true) {
  return useQuery({
    queryKey: ['requestable-documents', 'available'],
    queryFn: getAvailableRequestableDocuments,
    enabled,
  })
}

export function useRequestableDocument(id: string | null) {
  return useQuery({
    queryKey: ['requestable-documents', 'detail', id],
    queryFn: () => getRequestableDocumentById(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateRequestableDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateRequestableDocumentInput) => createRequestableDocument(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['requestable-documents'] })
      notify.success('Documento solicitable creado', { description: created.name })
    },
  })
}

export function useUpdateRequestableDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRequestableDocumentInput }) => updateRequestableDocument(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requestable-documents'] })
      queryClient.invalidateQueries({ queryKey: ['protocol-files'] })
      queryClient.invalidateQueries({ queryKey: ['protocol-reviews'] })
      queryClient.invalidateQueries({ queryKey: ['protocol-draft-references'] })
      queryClient.invalidateQueries({ queryKey: ['protocols'] })
      queryClient.invalidateQueries({ queryKey: ['review-draft'] })
      queryClient.invalidateQueries({ queryKey: ['correction-draft'] })
      notify.success('Documento solicitable actualizado')
    },
  })
}

export function useDeleteRequestableDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteRequestableDocument(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requestable-documents'] })
      notify.success('Documento solicitable eliminado')
    },
    onError: (error) => { if (!(error instanceof ConfirmationCancelledError)) notify.error(getProtocolErrorMessage(error)) },
  })
}
