import { useLocation } from 'react-router-dom'
import { RequireAuth } from '@/app/RequireAuth'
import { useAuth } from '@/hooks/useAuth'
import { AppShellLayout } from '@/layouts/AppShellLayout'
import { LandingPage } from '@/pages/landing/LandingPage'

/**
 * Entrada del panel administrativo. La ruta `/` es el panel para quien ya tiene sesión;
 * quien llega sin sesión a la raíz ve la pantalla pública de inicio en lugar de ir directo al login.
 * Cualquier otra ruta administrativa sin sesión sigue redirigiendo a /login (lo hace RequireAuth).
 */
export function AdminEntry() {
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()

  if (!isAuthenticated && pathname === '/') return <LandingPage />

  return (
    <RequireAuth roles={['SUPERADMIN', 'ADMIN']}>
      <AppShellLayout mode="admin" />
    </RequireAuth>
  )
}
