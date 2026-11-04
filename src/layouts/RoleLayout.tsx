import { AdminLayout } from '@/layouts/AdminLayout'
import { ResearcherLayout } from '@/layouts/ResearcherLayout'
import { useAuth } from '@/hooks/useAuth'

/**
 * Marco de la ruta `/ajustes`: es compartida por ambos roles, así que cada uno
 * ve el layout de su propio rol (con o sin menú lateral).
 */
export function RoleLayout() {
  const { user } = useAuth()

  return user?.role === 'RESEARCHER' ? <ResearcherLayout /> : <AdminLayout />
}
