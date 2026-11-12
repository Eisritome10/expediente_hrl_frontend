import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { readStoredViewMode, resolveViewMode, storeViewMode, type ViewMode } from '@/lib/view-mode'

export function useViewMode(): ViewMode {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const mode = resolveViewMode(pathname, user?.role, readStoredViewMode())

  useEffect(() => {
    if (pathname !== '/ajustes') storeViewMode(mode)
  }, [pathname, mode])

  return mode
}
