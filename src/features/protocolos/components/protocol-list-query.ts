import type { UserRole } from '../../../types/auth.ts'
import type { ProtocolListFilters } from '../../../types/entities.ts'
import type { ProtocolListFilterState, ReceptionRange } from './protocol-list-filters.ts'

type Roles = readonly (UserRole | null | undefined)[]

export function canIncludeReviewed(roles: Roles): boolean {
  return roles.some((role) => role === 'CIC' || role === 'CIEI')
}

export function buildProtocolListQuery(
  filters: ProtocolListFilterState,
  { search, range, includeReviewed, roles }: {
    search?: string
    range: ReceptionRange
    includeReviewed?: boolean
    roles: Roles
  },
): ProtocolListFilters {
  return {
    search: search || undefined,
    committee: filters.committee || undefined,
    stage: filters.stage || undefined,
    receptionDateFrom: range.from,
    receptionDateTo: range.to,
    ...(includeReviewed === true && canIncludeReviewed(roles) ? { includeReviewed: true } : {}),
  }
}
