import { apiFetch, apiFetchBlob } from '@/api/client'
import type { Paginated } from '@/types/common'
import type {
  CreateProtocolInput,
  EditProtocolInput,
  MyProtocolSummary,
  Protocol,
  ProtocolListFilters,
  RiskLevel,
  ProtocolStatus,
  ProtocolStage,
  Committee,
  ResearcherProtocolDetail,
  ResearchLineOptions,
  UpdateProtocolInput,
} from '@/types/entities'

export function listProtocols(params: { page?: number; limit?: number } & ProtocolListFilters = {}) {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.search) query.set('search', params.search)
  if (params.expedientNumber) query.set('expedientNumber', params.expedientNumber)
  if (params.principalInvestigatorId) query.set('principalInvestigatorId', params.principalInvestigatorId)
  if (params.receptionDateFrom) query.set('receptionDateFrom', params.receptionDateFrom)
  if (params.receptionDateTo) query.set('receptionDateTo', params.receptionDateTo)
  if (params.committee) query.set('committee', params.committee)
  if (params.stage) query.set('stage', params.stage)
  if (params.includeReviewed === true) query.set('includeReviewed', 'true')
  const qs = query.toString()
  return apiFetch<Paginated<Protocol>>(`/protocols${qs ? `?${qs}` : ''}`)
}

export function getProtocolById(id: string) {
  return apiFetch<Protocol>(`/protocols/${id}`)
}

export function createProtocol(payload: CreateProtocolInput) {
  return apiFetch<Protocol>('/protocols', { method: 'POST', body: payload })
}

export function saveEthicsAssessment(id: string, payload: { riskLevel: RiskLevel; reviewTypeId: string }) {
  return apiFetch<Protocol>(`/protocols/${id}/ethics-assessment`, { method: 'PATCH', body: payload })
}

export function updateProtocol(id: string, payload: UpdateProtocolInput) {
  return apiFetch<Protocol>(`/protocols/${id}`, { method: 'PATCH', body: payload, skipConfirm: true })
}

export function editProtocol(id: string, payload: EditProtocolInput) {
  return apiFetch<Protocol>(`/protocols/${id}/edit`, { method: 'PATCH', body: payload, skipConfirm: true })
}


export function listMyProtocols(params: { page?: number; limit?: number; committee?: Committee; stage?: ProtocolStage } = {}) {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.committee) query.set('committee', params.committee)
  if (params.stage) query.set('stage', params.stage)
  const filteredQs = query.toString()
  return apiFetch<Paginated<MyProtocolSummary>>(`/protocols/mine${filteredQs ? `?${filteredQs}` : ''}`)
}

export function getMyProtocolById(id: string) {
  return apiFetch<ResearcherProtocolDetail>(`/protocols/mine/${id}`)
}

export function getMyResearchLineOptions(id: string) {
  return apiFetch<ResearchLineOptions>(`/protocols/mine/${id}/research-line-options`)
}

// Fila de detalle del reporte: un protocolo con los datos de la hoja "2026" del registro de Investigación.
export type DashboardReportProtocol = {
  currentCommittee: Committee | null
  stage: ProtocolStage
  status: ProtocolStatus
  expedientNumber: string
  principalInvestigator: string
  advisors: string[]
  title: string
  modality: string
  studyDesign: string
  executionLocation: string
  isInstitutional: boolean
  directedDepartments: string[]
  institution: string | null
  faculty: string | null
  reviewPurpose: string | null
  reviewDate: string | null
  receiptType: string | null
  reviewReceipt: string | null
  reviewPayment: number | null
  hrlResearchLine: string
  meta2030ResearchLine: string
  cicObserved: boolean
  cicObservations: string[]
  cicObservationsCorrected: boolean | null
  isAmendment: boolean
  hasEthicsCertificate: boolean
  ethicsCertificateId: string | null
  riskLevel: RiskLevel | null
  reviewType: string | null
  ethicsCertificateDate: string | null
  informedConsent: boolean
  cieiObserved: boolean
  cieiObservations: string[]
  cieiObservationsCorrected: boolean | null
  requiresClinicalHistoryReview: boolean
  clinicalHistoryReceiptType: string | null
  clinicalHistoryReceiptNumber: string | null
  clinicalHistoryReviewAmount: number | null
  totalCost: number | null
  dni: string
  phone: string | null
  email: string
}

export type DashboardReport = {
  from: string
  to: string
  total: number
  byStatus: Record<ProtocolStatus, number>
  protocols: DashboardReportProtocol[]
  // Trimestre calendario actual vs. anterior; no depende de from/to.
  quarterGrowth: { current: number; previous: number }
}

export function getDashboardReport(params: { from?: string; to?: string; all?: boolean } = {}) {
  const query = new URLSearchParams()

  if (params.all) query.set('all', 'true')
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
