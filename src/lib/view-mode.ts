import type { UserRole } from '@/types/auth'

export type ViewMode = 'admin' | 'researcher' | 'committee'

export const VIEW_MODE_STORAGE_KEY = 'hrl.viewMode'

export function readStoredViewMode(): ViewMode | null {
  try {
    const mode = sessionStorage.getItem(VIEW_MODE_STORAGE_KEY)
    return mode === 'admin' || mode === 'researcher' || mode === 'committee' ? mode : null
  } catch {
    return null
  }
}

export function storeViewMode(mode: ViewMode) {
  try {
    sessionStorage.setItem(VIEW_MODE_STORAGE_KEY, mode)
  } catch {
    // La navegación sigue funcionando si el almacenamiento no está disponible.
  }
}

export function isResearcherPath(pathname: string): boolean {
  return pathname === '/mis-protocolos' || pathname.startsWith('/mis-protocolos/') ||
    pathname === '/mis-constancias' || pathname.startsWith('/mis-constancias/')
}

export function resolveViewMode(pathname: string, role: UserRole | null | undefined, stored: ViewMode | null): ViewMode {
  if (isResearcherPath(pathname)) return 'researcher'
  if (pathname === '/comite' || pathname.startsWith('/comite/')) return 'committee'
  if (pathname === '/ajustes') return stored ?? (role === 'CIC' || role === 'CIEI' ? 'committee' : role === null ? 'researcher' : 'admin')
  if (role === null || role === 'INVESTIGADOR') return 'researcher'
  return 'admin'
}
