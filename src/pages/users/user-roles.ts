import type { UserRole } from '@/types/auth'

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  SUPERADMIN: 'SUPER ADMINISTRADOR',
  ADMIN: 'ADMINISTRADOR',
  CIC: 'CIC',
  CIEI: 'CIEI',
  INVESTIGADOR: 'Investigador',
}

export const USER_ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  SUPERADMIN: 'Tiene acceso total.',
  ADMIN: 'Puede crear usuarios y protocolos.',
  CIC: 'Accede únicamente a los protocolos del CIC.',
  CIEI: 'Accede únicamente a los protocolos del CIEI.',
  INVESTIGADOR: 'Consulta los protocolos en los que participa.',
}

export const FILTERABLE_USER_ROLES: UserRole[] = ['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI', 'INVESTIGADOR']

export const ASSIGNABLE_USER_ROLES: UserRole[] = ['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI', 'INVESTIGADOR']
