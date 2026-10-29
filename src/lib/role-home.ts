import type { UserRole } from '@/types/auth'

/** Ruta de la pantalla de cambio de contraseña obligatorio (primer ingreso). */
export const FORCED_PASSWORD_CHANGE_PATH = '/cambiar-contrasena-obligatorio'

/** Pantalla de inicio de cada rol: el panel administrativo solo existe para ADMIN. */
export function homePathForRole(role: UserRole): string {
  return role === 'RESEARCHER' ? '/mis-protocolos' : '/'
}
