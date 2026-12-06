import { apiFetch } from '@/api/client'
import type { Paginated } from '@/types/common'
import type { RequestableDocument, CreateRequestableDocumentInput, UpdateRequestableDocumentInput } from '@/types/entities'

export function listRequestableDocuments(params: { page?: number; limit?: number; search?: string } = {}) {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.search) query.set('search', params.search)
  const qs = query.toString()
  return apiFetch<Paginated<RequestableDocument>>(`/requestable-documents${qs ? `?${qs}` : ''}`)
}

export function getAvailableRequestableDocuments() {
  return apiFetch<RequestableDocument[]>('/requestable-documents/available')
}

export function getRequestableDocumentById(id: string) {
  return apiFetch<RequestableDocument>(`/requestable-documents/${id}`)
}

export function createRequestableDocument(payload: CreateRequestableDocumentInput) {
  return apiFetch<RequestableDocument>('/requestable-documents', { method: 'POST', body: payload })
}

export function updateRequestableDocument(id: string, payload: UpdateRequestableDocumentInput) {
  return apiFetch<RequestableDocument>(`/requestable-documents/${id}`, { method: 'PATCH', body: payload })
}

export function deleteRequestableDocument(id: string) {
  return apiFetch<void>(`/requestable-documents/${id}`, { method: 'DELETE', skipConfirm: true })
}
