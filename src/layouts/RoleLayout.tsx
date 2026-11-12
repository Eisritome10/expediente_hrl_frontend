import { AdminLayout } from '@/layouts/AdminLayout'
import { ResearcherLayout } from '@/layouts/ResearcherLayout'
import { useViewMode } from '@/hooks/useViewMode'

/**
 * Marco de `/ajustes`: conserva la última vista para las cuentas con modo dual.
 */
export function RoleLayout() {
  const mode = useViewMode()

  return mode === 'researcher' ? <ResearcherLayout /> : <AdminLayout />
}
