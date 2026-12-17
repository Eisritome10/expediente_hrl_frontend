import type { IconName } from '@hrl/core-ui'
import type { UserRole } from '@/types/auth'

export type NavIcon = IconName

export type NavGroupId = 'daily' | 'people' | 'catalogs'

export interface NavDestination {
  label: string
  to: string
  icon: NavIcon
  group: NavGroupId | null
  /** Palabras con las que también se debe encontrar la sección en la búsqueda. */
  keywords?: string[]
  /** Si se define, solo los roles indicados ven la sección. */
  roles?: UserRole[]
}

export interface NavGroup {
  id: NavGroupId
  title: string
  /** Los catálogos se editan poco: arrancan plegados para no competir con el trabajo diario. */
  collapsible: boolean
}

/** Fuente única del menú lateral, las migas de pan y la búsqueda global. */
export const NAV_GROUPS: NavGroup[] = [
  { id: 'daily', title: 'Trabajo diario', collapsible: false },
  { id: 'people', title: 'Personas e instituciones', collapsible: false },
  { id: 'catalogs', title: 'Catálogos', collapsible: true },
]

export const NAV_HOME: NavDestination = { label: 'Inicio', to: '/', icon: 'sh-home', group: null, keywords: ['dashboard', 'resumen'] }

export const NAV_MODE_RESEARCHER: NavDestination = { label: 'Modo investigador', to: '/mis-protocolos', icon: 'sh-swap', group: null }

export const NAV_MODE_ADMIN: NavDestination = { label: 'Modo administrativo', to: '/', icon: 'sh-swap', group: null }

export const NAV_RESEARCHER_DESTINATIONS: NavDestination[] = [
  { label: 'Mis protocolos', to: '/mis-protocolos', icon: 'sh-doc', group: null },
  { label: 'Mis constancias', to: '/mis-constancias', icon: 'sh-stamp', group: null },
]

/** Ajustes de la cuenta: no va en el menú lateral, se llega desde el menú de usuario y el header del investigador. */
export const NAV_SETTINGS: NavDestination = { label: 'Ajustes', to: '/ajustes', icon: 'sh-gear', group: null, keywords: ['cuenta', 'contrasena', 'correo', 'perfil'] }

export const NAV_DESTINATIONS: NavDestination[] = [
  { label: 'Protocolos', to: '/protocolos', icon: 'sh-doc', group: 'daily', keywords: ['expediente', 'dictamen', 'revision'] },
  { label: 'Instituciones', to: '/instituciones', icon: 'sh-door', group: 'people', keywords: ['universidad', 'hospital', 'facultad', 'facultades'], roles: ['SUPERADMIN'] },
  { label: 'Usuarios', to: '/usuarios', icon: 'sh-profile', group: 'people', keywords: ['cuentas', 'roles', 'acceso'], roles: ['SUPERADMIN'] },
  { label: 'Equipo público', to: '/equipo-publico', icon: 'sh-people', group: 'people', keywords: ['equipo', 'publico', 'foto', 'desarrolladores', 'oadi', 'web'], roles: ['SUPERADMIN'] },
  { label: 'Destinos', to: '/destinos', icon: 'sh-send', group: 'catalogs', roles: ['SUPERADMIN'] },
  { label: 'Modalidades', to: '/modalidades', icon: 'sh-flask', group: 'catalogs', keywords: ['pregrado', 'posgrado', 'tarifa'], roles: ['SUPERADMIN'] },
  { label: 'Convenios', to: '/convenios', icon: 'sh-swap', group: 'catalogs', keywords: ['exoneracion'], roles: ['SUPERADMIN'] },
  { label: 'Tipos de observación', to: '/tipos-observacion', icon: 'sh-lines', group: 'catalogs', roles: ['SUPERADMIN'] },
  { label: 'Documentos solicitables', to: '/documentos-solicitables', icon: 'sh-doc', group: 'catalogs', keywords: ['consentimiento', 'documento', 'observacion', 'tipo', 'tipos', 'adjunto'], roles: ['SUPERADMIN', 'ADMIN'] },
  { label: 'Tipos de revisión', to: '/tipos-revision', icon: 'sh-stamp', group: 'catalogs', keywords: ['revision', 'completa', 'expedita'], roles: ['SUPERADMIN'] },
  { label: 'Líneas de investigación', to: '/lineas-investigacion', icon: 'sh-chart', group: 'catalogs', keywords: ['meta 2030', 'hrl'], roles: ['SUPERADMIN'] },
]

export function destinationsOf(group: NavGroupId, userRole?: UserRole | null): NavDestination[] {
  return NAV_DESTINATIONS.filter(
    (destination) =>
      destination.group === group &&
      (!destination.roles || (userRole && destination.roles.includes(userRole))),
  )
}

export function isPathInDestination(pathname: string, destination: NavDestination): boolean {
  return pathname === destination.to || pathname.startsWith(`${destination.to}/`)
}

export function viewHasOwnSearch(pathname: string, search: string): boolean {
  if (pathname === '/protocolos') return new URLSearchParams(search).get('vista') !== 'borradores'

  return [
    '/instituciones',
    '/instituciones/nueva',
    '/destinos',
    '/modalidades',
    '/convenios',
    '/tipos-observacion',
    '/tipos-revision',
    '/documentos-solicitables',
    '/lineas-investigacion',
    '/usuarios',
    '/equipo-publico',
  ].includes(pathname) || /^\/instituciones\/[^/]+\/editar$/.test(pathname)
}

export function usesListLayout(pathname: string): boolean {
  return pathname === '/comite/tipos-observacion' || viewHasOwnSearch(pathname, '')
}

export interface Crumb {
  label: string
  /** Sin `to`, la miga es solo contexto (por ejemplo el grupo del menú). */
  to?: string
}

/** Etiquetas de las pestañas del detalle de protocolo en el hilo de Ariadna. */
export const PROTOCOL_DETAIL_TAB_LABELS: Record<string, string> = {
  information: 'Información',
  observations: 'Observaciones',
  history: 'Historial',
}

/** Migas del detalle: sección de origen, expediente y pestaña activa. */
export function buildProtocolDetailBreadcrumbs(params: {
  baseLabel: string
  baseTo: string
  expedientNumber: string
  sectionLabel?: string
}): Crumb[] {
  const section = params.sectionLabel?.trim() || 'Información'
  return [
    { label: params.baseLabel, to: params.baseTo },
    { label: `N° ${params.expedientNumber}` },
    { label: section },
  ]
}

export function getResearcherBreadcrumbs(pathname: string): Crumb[] {
  if (pathname === '/ajustes') return [{ label: 'Ajustes' }]
  if (pathname === '/mis-constancias') return [{ label: 'Mis constancias' }]
  if (pathname.startsWith('/mis-protocolos/')) {
    return [{ label: 'Mis protocolos', to: '/mis-protocolos' }, { label: 'Detalle' }]
  }
  return [{ label: 'Mis protocolos' }]
}

/** Dónde está la persona: grupo del menú, sección y, si aplica, la pantalla dentro de la sección. */
export function getBreadcrumbs(pathname: string): Crumb[] {
  if (pathname === '/') return [{ label: NAV_HOME.label }]
  if (pathname === NAV_SETTINGS.to) return [{ label: NAV_SETTINGS.label }]

  const destination = NAV_DESTINATIONS.find((item) => isPathInDestination(pathname, item))
  if (!destination) return [{ label: NAV_HOME.label, to: '/' }]

  const group = NAV_GROUPS.find((item) => item.id === destination.group)
  const crumbs: Crumb[] = []
  if (group && group.id !== 'daily') crumbs.push({ label: group.title })

  const detail = pathname === '/protocolos/nuevo' ? 'Nuevo protocolo' : pathname === '/instituciones/nueva' ? 'Nueva institución' : /^\/instituciones\/[^/]+\/editar$/.test(pathname) ? 'Editar institución' : pathname !== destination.to ? 'Detalle' : null
  crumbs.push(detail ? { label: destination.label, to: destination.to } : { label: destination.label })
  if (detail) crumbs.push({ label: detail })
  return crumbs
}
