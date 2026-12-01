import { apiFetch } from '@/api/client'
import type { Paginated } from '@/types/common'
import type { ReviewType, CreateReviewTypeInput, UpdateReviewTypeInput } from '@/types/entities'

export function listReviewTypes(params: { page?: number; limit?: number; search?: string } = {}) {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.search) query.set('search', params.search)
  const qs = query.toString()
  return apiFetch<Paginated<ReviewType>>(`/review-types${qs ? `?${qs}` : ''}`)
}

export function getReviewTypeById(id: string) {
  return apiFetch<ReviewType>(`/review-types/${id}`)
}

export function createReviewType(payload: CreateReviewTypeInput) {
  return apiFetch<ReviewType>('/review-types', { method: 'POST', body: payload })
}

export function updateReviewType(id: string, payload: UpdateReviewTypeInput) {
  return apiFetch<ReviewType>(`/review-types/${id}`, { method: 'PATCH', body: payload })
}

export function deleteReviewType(id: string) {
  return apiFetch<void>(`/review-types/${id}`, { method: 'DELETE', skipConfirm: true })
}
