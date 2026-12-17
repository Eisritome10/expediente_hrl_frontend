import { createContext, useContext, useEffect, useMemo, type ReactElement, type ReactNode } from 'react'
import type { Crumb } from '@/lib/navigation'

interface ShellBreadcrumbValue {
  setCrumbs: (crumbs: Crumb[] | null) => void
}

const ShellBreadcrumbContext = createContext<ShellBreadcrumbValue | null>(null)

/** Publica el setter del shell para que cada página de detalle aporte sus migas. */
export function ShellBreadcrumbProvider({ setCrumbs, children }: {
  setCrumbs: (crumbs: Crumb[] | null) => void
  children: ReactNode
}): ReactElement {
  const value = useMemo(() => ({ setCrumbs }), [setCrumbs])
  return <ShellBreadcrumbContext.Provider value={value}>{children}</ShellBreadcrumbContext.Provider>
}

/**
 * Publica las migas de la página montada y las retira al desmontar o al cambiar
 * de ruta, sin re-publicar cuando el contenido es equivalente.
 */
// oxlint-disable-next-line react/only-export-components -- el archivo co-loca el provider y su hook por contrato de la tanda.
export function useShellBreadcrumbs(crumbs: Crumb[] | null) {
  const setCrumbs = useContext(ShellBreadcrumbContext)?.setCrumbs
  const crumbsKey = crumbs ? JSON.stringify(crumbs) : ''
  const published = useMemo(() => (crumbsKey ? JSON.parse(crumbsKey) as Crumb[] : null), [crumbsKey])

  useEffect(() => {
    if (!setCrumbs) return
    setCrumbs(published)
    return () => setCrumbs(null)
  }, [published, setCrumbs])
}
