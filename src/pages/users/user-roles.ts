import type { UserRole } from '@/types/auth'

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  RESEARCHER: 'Investigador',
}

export const FILTERABLE_USER_ROLES: UserRole[] = ['ADMIN', 'RESEARCHER']

/** Refleja `ASSIGNABLE_USER_ROLES` del backend: solo `ADMIN` se puede asignar desde el alta. */
export const ASSIGNABLE_USER_ROLES: UserRole[] = ['ADMIN']
