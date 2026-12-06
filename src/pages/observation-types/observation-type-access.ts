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

export function canEditObservationType(
  roles: readonly UserRole[],
  type: { name: string; committees: readonly Committee[] },
): boolean {
  const allowed = allowedCommittees(roles)
  return !isReservedObservationTypeName(type.name)
    && type.committees.some((committee) => allowed.includes(committee))
}

export function canDeleteObservationType(
  roles: readonly UserRole[],
  type: { name: string; committees: readonly Committee[] },
): boolean {
  const allowed = allowedCommittees(roles)
  return !isReservedObservationTypeName(type.name) && type.committees.length > 0
    && type.committees.every((committee) => allowed.includes(committee))
}

export function lockedCommittees(
  roles: readonly UserRole[],
  type: { committees: readonly Committee[] },
): Committee[] {
  const allowed = allowedCommittees(roles)
  return normalizeCommittees(type.committees).filter((committee) => !allowed.includes(committee))
}

export function mergeCommittees(
  roles: readonly UserRole[],
  current: readonly Committee[],
  selectedAllowed: readonly Committee[],
): Committee[] {
  const allowed = allowedCommittees(roles)
  const result = normalizeCommittees([
    ...selectedAllowed.filter((committee) => allowed.includes(committee)),
    ...lockedCommittees(roles, { committees: current }),
  ])
  if (result.length === 0) throw new Error('Selecciona al menos un comité.')
  return result
}
