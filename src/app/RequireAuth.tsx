import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { FORCED_PASSWORD_CHANGE_PATH, homePathForRole } from '@/lib/role-home'
import type { UserRole } from '@/types/auth'

/**
 * Exige sesión y, si se indica `roles`, que el rol de la sesión esté permitido.
 * Un rol no permitido no ve un error: vuelve a su propia pantalla de inicio.
 * `requirePerson` exige vinculación para staff; el investigador sin vincular ve el aviso de la página.
 */
export function RequireAuth({ children, roles, requirePerson }: { children: ReactNode; roles?: UserRole[]; requirePerson?: boolean }) {
  const { user, isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  // Contraseña temporal pendiente: la pantalla de cambio obligatorio es la única permitida.
  // Va antes del control de roles; en esa ruta puntual no se evalúan los `roles` (evita el bucle).
  if (user.mustChangePassword) {
    if (location.pathname !== FORCED_PASSWORD_CHANGE_PATH) {
      return <Navigate to={FORCED_PASSWORD_CHANGE_PATH} replace />
    }
    return children
  }

  if (roles && !roles.some((role) => user.roles?.includes(role) || user.role === role)) {
    return <Navigate to={homePathForRole(user.role)} replace />
  }

  if (requirePerson && !(user.roles?.includes('INVESTIGADOR') || (!user.roles && user.role === null))) {
    return <Navigate to={homePathForRole(user.role)} replace />
  }

  return children
}
