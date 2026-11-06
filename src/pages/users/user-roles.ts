import type { UserRole } from '@/types/auth'

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  OADI_ADMIN: 'Administrador OADI',
  OADI_USER: 'Usuario OADI',
  RESEARCHER: 'Investigador',
}

export const FILTERABLE_USER_ROLES: UserRole[] = ['OADI_ADMIN', 'OADI_USER', 'RESEARCHER']

/** Refleja `ASSIGNABLE_USER_ROLES` del backend: solo `OADI_ADMIN` y `OADI_USER` se pueden asignar desde el alta. */
export const ASSIGNABLE_USER_ROLES: UserRole[] = ['OADI_ADMIN', 'OADI_USER']
