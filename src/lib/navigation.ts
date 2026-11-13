import type { ComponentType } from 'react'
import {
  SquaresFourIcon,
  ClipboardTextIcon,
  BuildingsIcon,
  PaperPlaneTiltIcon,
  FlaskIcon,
  HandshakeIcon,
  TreeStructureIcon,
  UserGearIcon,
  ClockCounterClockwiseIcon,
  GearIcon,
  ArrowsLeftRightIcon,
  CertificateIcon,
} from '@phosphor-icons/react'
import type { UserRole } from '@/types/auth'

export type NavIcon = ComponentType<{ size?: number; weight?: 'regular' | 'bold'; className?: string }>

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

export const NAV_HOME: NavDestination = { label: 'Inicio', to: '/', icon: SquaresFourIcon, group: null, keywords: ['dashboard', 'resumen'] }

export const NAV_MODE_RESEARCHER: NavDestination = { label: 'Modo investigador', to: '/mis-protocolos', icon: ArrowsLeftRightIcon, group: null }

export const NAV_MODE_ADMIN: NavDestination = { label: 'Modo administrativo', to: '/', icon: ArrowsLeftRightIcon, group: null }

export const NAV_RESEARCHER_DESTINATIONS: NavDestination[] = [
  { label: 'Mis protocolos', to: '/mis-protocolos', icon: ClipboardTextIcon, group: null },
  { label: 'Mis constancias', to: '/mis-constancias', icon: CertificateIcon, group: null },
]

/** Ajustes de la cuenta: no va en el menú lateral, se llega desde el menú de usuario y el header del investigador. */
export const NAV_SETTINGS: NavDestination = { label: 'Ajustes', to: '/ajustes', icon: GearIcon, group: null, keywords: ['cuenta', 'contrasena', 'correo', 'perfil'] }

export const NAV_DESTINATIONS: NavDestination[] = [
  { label: 'Protocolos', to: '/protocolos', icon: ClipboardTextIcon, group: 'daily', keywords: ['expediente', 'dictamen', 'revision'] },
  { label: 'Instituciones', to: '/instituciones', icon: BuildingsIcon, group: 'people', keywords: ['universidad', 'hospital', 'facultad', 'facultades'] },
  { label: 'Usuarios', to: '/usuarios', icon: UserGearIcon, group: 'people', keywords: ['cuentas', 'roles', 'acceso'], roles: ['OADI_ADMIN'] },
  { label: 'Auditoría', to: '/auditoria', icon: ClockCounterClockwiseIcon, group: 'people', keywords: ['historial', 'registro', 'cambios', 'trazabilidad'], roles: ['OADI_ADMIN'] },
  { label: 'Destinos', to: '/destinos', icon: PaperPlaneTiltIcon, group: 'catalogs' },
  { label: 'Modalidades', to: '/modalidades', icon: FlaskIcon, group: 'catalogs', keywords: ['pregrado', 'posgrado', 'tarifa'] },
  { label: 'Convenios', to: '/convenios', icon: HandshakeIcon, group: 'catalogs', keywords: ['exoneracion'] },
  { label: 'Líneas de investigación', to: '/lineas-investigacion', icon: TreeStructureIcon, group: 'catalogs', keywords: ['meta 2030', 'hrl'] },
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

export interface Crumb {
  label: string
  /** Sin `to`, la miga es solo contexto (por ejemplo el grupo del menú). */
  to?: string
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

  const detail = pathname === '/protocolos/nuevo' ? 'Nuevo protocolo' : pathname !== destination.to ? 'Detalle' : null
  crumbs.push(detail ? { label: destination.label, to: destination.to } : { label: destination.label })
  if (detail) crumbs.push({ label: detail })
  return crumbs
}
