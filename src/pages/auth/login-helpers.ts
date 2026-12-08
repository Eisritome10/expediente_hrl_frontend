import { z } from 'zod'
import { FORCED_PASSWORD_CHANGE_PATH, homePathForRole } from '@/lib/role-home'
import { getAuthErrorMessage } from '@/pages/auth/auth-error-messages'
import type { SessionUser } from '@/types/auth'
import { ApiError } from '@/types/common'

export interface LoginCredentials {
  email: string
  password: string
}

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Ingresa tu correo electrónico.').email('Ingresa un correo válido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
})

/**
 * Valida y normaliza (trim en correo) las credenciales ingresadas en LoginScreen.
 * Lanza `Error` con mensaje en español si el correo está vacío, no tiene formato
 * válido o la contraseña está vacía, antes de invocar `login()`.
 */
export function parseLoginCredentials(username: string, password: string): LoginCredentials {
  const result = loginSchema.safeParse({ email: username, password })
  if (!result.success) {
    throw new Error(result.error.issues[0]?.message ?? 'Ingresa credenciales válidas.')
  }
  return result.data
}

/**
 * Traduce cualquier fallo de `login()` a un mensaje plano en español apto para
 * `<Alert tone="error">` de `LoginScreen`.
 */
export function resolveLoginSubmitError(error: unknown): string {
  if (error instanceof ApiError) {
    return getAuthErrorMessage(error) || 'No se pudo iniciar sesión. Intenta nuevamente.'
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'No se pudo conectar con el servidor. Intenta nuevamente.'
}

/**
 * Ruta de redirección cuando `/login` se monta con sesión ya activa.
 */
export function resolveAuthenticatedRedirect(
  user: Pick<SessionUser, 'role' | 'mustChangePassword'>,
): string {
  // Una contraseña temporal solo se puede cambiar desde la pantalla de cambio obligatorio.
  if (user.mustChangePassword) return FORCED_PASSWORD_CHANGE_PATH
  return homePathForRole(user.role)
}

/**
 * Ruta de redirección tras un `login()` exitoso.
 * Un investigador o miembro de comité nunca aterriza en el panel administrativo.
 */
export function resolvePostLoginRedirect(
  user: Pick<SessionUser, 'role' | 'mustChangePassword'>,
  from?: string,
): string {
  if (user.mustChangePassword) return FORCED_PASSWORD_CHANGE_PATH
  if (user.role === null || user.role === 'INVESTIGADOR' || user.role === 'CIC' || user.role === 'CIEI') {
    return homePathForRole(user.role)
  }
  return from ?? '/'
}
