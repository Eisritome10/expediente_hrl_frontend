import { apiFetch, apiFetchBlob } from '@/api/client'
import type { Paginated } from '@/types/common'
import type {
  CreateProtocolInput,
  Protocol,
  ProtocolListFilters,
  ProtocolStatus,
  ProtocolSummary,
  ResearcherProtocolDetail,
  UpdateProtocolInput,
} from '@/types/entities'

export function listProtocols(params: { page?: number; limit?: number } & ProtocolListFilters = {}) {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.expedientNumber) query.set('expedientNumber', params.expedientNumber)
  if (params.principalInvestigatorId) query.set('principalInvestigatorId', params.principalInvestigatorId)
  if (params.receptionDateFrom) query.set('receptionDateFrom', params.receptionDateFrom)
  if (params.receptionDateTo) query.set('receptionDateTo', params.receptionDateTo)
  if (params.status) query.set('status', params.status)
  const qs = query.toString()
  return apiFetch<Paginated<Protocol>>(`/protocols${qs ? `?${qs}` : ''}`)
}

export function getProtocolById(id: string) {
  return apiFetch<Protocol>(`/protocols/${id}`)
}

export function createProtocol(payload: CreateProtocolInput) {
  return apiFetch<Protocol>('/protocols', { method: 'POST', body: payload })
}

export function updateProtocol(id: string, payload: UpdateProtocolInput) {
  return apiFetch<Protocol>(`/protocols/${id}`, { method: 'PATCH', body: payload })
}


export function listMyProtocols(params: { page?: number; limit?: number } = {}) {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  const qs = query.toString()
  return apiFetch<Paginated<ProtocolSummary>>(`/protocols/mine${qs ? `?${qs}` : ''}`)
}

export function getMyProtocolById(id: string) {
  return apiFetch<ResearcherProtocolDetail>(`/protocols/mine/${id}`)
}

export type DashboardReport = {
  from: string
  to: string
  total: number
  byStatus: Record<ProtocolStatus, number>
}

export function getDashboardReport(params: { from?: string; to?: string } = {}) {
  const query = new URLSearchParams()

  if (params.from) query.set('from', params.from)
  if (params.to) query.set('to', params.to)

  const qs = query.toString()

  return apiFetch<DashboardReport>(
    `/protocols/dashboard-report${qs ? `?${qs}` : ''}`,
  )
}

export function downloadMyProtocolEthicsCertificate(id: string) {
  return apiFetchBlob(`/protocols/mine/${id}/ethics-certificate`)
}

export function downloadProtocolEthicsCertificate(id: string) {
  return apiFetchBlob(`/protocols/${id}/ethics-certificate`)
}
