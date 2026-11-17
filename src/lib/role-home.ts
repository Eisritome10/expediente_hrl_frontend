import type { UserRole } from '@/types/auth'

/** Ruta de la pantalla de cambio de contraseña obligatorio (primer ingreso). */
export const FORCED_PASSWORD_CHANGE_PATH = '/cambiar-contrasena-obligatorio'

/** Pantalla de inicio: el personal OADI ve el panel; las cuentas sin rol, sus protocolos. */
export function homePathForRole(role: UserRole | null): string {
  if (role === null || role === 'INVESTIGADOR') return '/mis-protocolos'
  if (role === 'CIC' || role === 'CIEI') return '/comite'
  return '/'
}
