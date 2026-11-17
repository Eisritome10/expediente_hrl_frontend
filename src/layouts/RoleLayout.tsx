import { AppShellLayout } from '@/layouts/AppShellLayout'
import { useAuth } from '@/hooks/useAuth'

/**
 * Marco de `/ajustes`: conserva la última vista para las cuentas con modo dual.
 */
export function RoleLayout() {
  const { user } = useAuth()
  if (user?.role === 'CIC' || user?.role === 'CIEI') {
    return <AppShellLayout mode="committee" />
  }
  return <AppShellLayout />
}
