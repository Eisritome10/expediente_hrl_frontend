import { apiFetch } from '@/api/client'
import type { Paginated } from '@/types/common'
import type { LinkUserResearcherInput, Researcher } from '@/types/entities'

export function listResearchers(params: { page?: number; limit?: number } = {}) {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  const qs = query.toString()
  return apiFetch<Paginated<Researcher>>(`/researchers${qs ? `?${qs}` : ''}`)
}

export function getResearcherById(id: string) {
  return apiFetch<Researcher>(`/researchers/${id}`)
}

export interface ResearcherStats {
  total: number
  quarterGrowth: { current: number; previous: number }
}

// Total de investigadores y su crecimiento trimestre actual vs. anterior, para el Dashboard.
export function getResearcherStats() {
  return apiFetch<ResearcherStats>('/researchers/stats')
}

export function linkUserAsResearcher(userId: string, payload: LinkUserResearcherInput) {
  return apiFetch<Researcher>(`/researchers/from-user/${userId}`, { method: 'POST', body: payload })
}

export interface ReniecPerson {
  dni: string
  firstName: string
  lastName: string
}

// Consulta el DNI en RENIEC (vía el backend) para autocompletar nombres y apellidos.
export function lookupResearcherByDni(dni: string) {
  return apiFetch<ReniecPerson>(`/researchers/lookup/${dni}`)
}
