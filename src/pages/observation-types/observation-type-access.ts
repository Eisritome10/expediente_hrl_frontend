import type { UserRole } from '../../types/auth.ts'
import type { Committee } from '../../types/entities.ts'

const COMMITTEES: readonly Committee[] = ['CIC', 'CIEI']

export function normalizeCommittees(list: readonly Committee[]): Committee[] {
  return COMMITTEES.filter((committee) => list.includes(committee))
}

export function allowedCommittees(roles: readonly UserRole[]): Committee[] {
  return COMMITTEES.filter((committee) => roles.includes('SUPERADMIN') || roles.includes(committee))
}

export function isReservedObservationTypeName(name: string): boolean {
  return name.trim().toLowerCase() === 'otro'
}

export function canManageObservationType(
  roles: readonly UserRole[],
  type: { name: string; committees: readonly Committee[] },
): boolean {
  const allowed = allowedCommittees(roles)
  return !isReservedObservationTypeName(type.name) && type.committees.length > 0
    && type.committees.every((committee) => allowed.includes(committee))
}
