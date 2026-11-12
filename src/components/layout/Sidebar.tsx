import { Fragment, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { CaretDownIcon, HospitalIcon, SidebarSimpleIcon } from '@phosphor-icons/react'
import { Collapsible, CollapsibleTrigger } from '@/components/shadcn/collapsible'
import { Separator } from '@/components/shadcn/separator'
import { Sidebar as SidebarPrimitive, SidebarTrigger, useSidebar } from '@/components/shadcn/sidebar'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/shadcn/tooltip'
import { cn } from '@/lib/cn'
import { useAuth } from '@/hooks/useAuth'
import { useViewMode } from '@/hooks/useViewMode'
import type { ViewMode } from '@/lib/view-mode'
import {
  NAV_GROUPS,
  NAV_HOME,
  NAV_MODE_RESEARCHER,
  NAV_MODE_ADMIN,
  NAV_RESEARCHER_DESTINATIONS,
  destinationsOf,
  isPathInDestination,
  type NavDestination,
  type NavGroup,
} from '@/lib/navigation'
import type { UserRole } from '@/types/auth'

const CATALOGS_OPEN_KEY = 'hrl.nav.catalogsOpen'

function readStoredOpen(): boolean {
  try {
    return localStorage.getItem(CATALOGS_OPEN_KEY) === '1'
  } catch {
    return false
  }
}

function storeOpen(open: boolean) {
  try {
    localStorage.setItem(CATALOGS_OPEN_KEY, open ? '1' : '0')
  } catch {
    // Sin almacenamiento disponible el menú sigue funcionando; solo no recuerda el estado.
  }
}

function NavItem({ item, expanded, disableActive = false }: { item: NavDestination; expanded: boolean; disableActive?: boolean }) {
  const { pathname } = useLocation()
  const [isTooltipOpen, setIsTooltipOpen] = useState(false)
  const [wasExpanded, setWasExpanded] = useState(expanded)
  if (wasExpanded !== expanded) {
    setWasExpanded(expanded)
    if (expanded) setIsTooltipOpen(false)
  }
  const active = !disableActive && (item.to === '/' ? pathname === '/' : isPathInDestination(pathname, item))
  const link = (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      aria-current={disableActive ? false : undefined}
      className={() => cn(
        'relative flex items-center gap-2.5 rounded-lg px-[11px] py-2 text-sm transition-[background-color,transform] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none',
        active
          ? 'bg-white/15 font-medium text-white before:absolute before:top-1/2 before:left-0 before:h-5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-white'
          : 'text-white/85 hover:bg-white/12',
      )}
    >
      <item.icon size={18} className="shrink-0" />
      <span className={cn('truncate whitespace-nowrap transition-opacity duration-150', !expanded && 'opacity-0')}>
        {item.label}
      </span>
    </NavLink>
  )

  return (
    <Tooltip open={isTooltipOpen && !expanded} onOpenChange={(next) => setIsTooltipOpen(next && !expanded)}>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  )
}

function FlatGroup({ group, userRole, expanded }: { group: NavGroup; userRole?: UserRole | null; expanded: boolean }) {
  return (
    <section aria-labelledby={`nav-${group.id}`}>
      <h2
        id={`nav-${group.id}`}
        className={expanded ? 'px-2.5 pb-2 text-xs font-semibold tracking-wide text-white/60 uppercase' : 'sr-only'}
      >
        {group.title}
      </h2>
      <ul className="space-y-1">
        {destinationsOf(group.id, userRole).map((item) => (
          <li key={item.to}>
            <NavItem item={item} expanded={expanded} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Grupo plegable: se abre solo cuando la persona está dentro de él y recuerda cómo lo dejó. */
function CollapsibleGroup({ group, userRole, expanded }: { group: NavGroup; userRole?: UserRole | null; expanded: boolean }) {
  const { pathname } = useLocation()
  const items = destinationsOf(group.id, userRole)
  const activeInside = items.some((item) => isPathInDestination(pathname, item))
  const [open, setOpen] = useState(() => readStoredOpen() || activeInside)
  const showItems = open || !expanded

  // Si se llega a una sección del grupo (por la búsqueda, un enlace o las migas), el grupo se abre para mostrar dónde está.
  const [wasInside, setWasInside] = useState(activeInside)
  if (wasInside !== activeInside) {
    setWasInside(activeInside)
    if (activeInside) setOpen(true)
  }

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    storeOpen(next)
  }

  const panelId = `nav-${group.id}-panel`

  return (
    <Collapsible open={open} onOpenChange={handleOpenChange} asChild>
      <section>
        <h2 className={cn('text-xs', !expanded && 'hidden')}>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 font-semibold tracking-wide text-white/70 uppercase transition-colors hover:bg-white/12 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
            >
              <span className="flex items-center gap-2">
                {group.title}
                <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-medium tracking-normal normal-case">
                  {items.length}
                </span>
              </span>
              <CaretDownIcon size={14} className={cn('transition-transform duration-200', open && 'rotate-180')} aria-hidden />
            </button>
          </CollapsibleTrigger>
        </h2>
        {/* La altura se anima con filas de grid (sin medir): el cambio de estado se ve, y inert saca los enlaces del foco al plegar. */}
        <div
          id={panelId}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
            showItems ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          )}
        >
          <ul className="min-h-0 space-y-1 overflow-hidden" inert={!showItems}>
            {items.map((item) => (
              <li key={item.to}>
                <NavItem item={item} expanded={expanded} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </Collapsible>
  )
}

function SidebarBrand({ expanded }: { expanded: boolean }) {
  return (
    <div className="flex items-center gap-2.5 px-[19px] py-5">
      <HospitalIcon size={26} weight="bold" className="shrink-0" />
      <div className={cn('leading-tight transition-opacity duration-150 whitespace-nowrap', !expanded && 'opacity-0')}>
        <p className="text-sm font-semibold">Hospital Regional</p>
        <p className="text-xs text-white/70">de Loreto</p>
      </div>
    </div>
  )
}

function SidebarNavigation({ expanded, userRole, personId, mode = 'admin' }: { expanded: boolean; userRole?: UserRole | null; personId?: string | null; mode?: ViewMode }) {
  return (
    <nav aria-label="Principal" className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden px-3 pb-6">
      {mode === 'researcher' ? (
        <>
          {userRole !== null && userRole !== undefined && (
            <>
              <NavItem item={NAV_MODE_ADMIN} expanded={expanded} disableActive />
              <Separator className="bg-white/10" />
            </>
          )}
          <ul className="space-y-1">
            {NAV_RESEARCHER_DESTINATIONS.map((item) => (
              <li key={item.to}>
                <NavItem item={item} expanded={expanded} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {personId != null && (
            <>
              <NavItem item={NAV_MODE_RESEARCHER} expanded={expanded} disableActive />
              <Separator className="bg-white/10" />
            </>
          )}
          <NavItem item={NAV_HOME} expanded={expanded} />
          {NAV_GROUPS.map((group) => (
            <Fragment key={group.id}>
              <Separator className="bg-white/10" />
              {group.collapsible ? (
                <CollapsibleGroup group={group} userRole={userRole} expanded={expanded} />
              ) : (
                <FlatGroup group={group} userRole={userRole} expanded={expanded} />
              )}
            </Fragment>
          ))}
        </>
      )}
    </nav>
  )
}

/** Cajón móvil: ancho fijo, siempre expandido, sin provider. */
export function Sidebar({ className, mode = 'admin' }: { className?: string; mode?: ViewMode }) {
  const { user } = useAuth()

  return (
    <aside className={cn('h-full w-64 shrink-0 flex-col bg-gradient-to-b from-chrome-from to-chrome-to text-white', className)}>
      <SidebarBrand expanded />
      <SidebarNavigation expanded userRole={user?.role} personId={user?.personId} mode={mode} />
    </aside>
  )
}

/** Escritorio: isla con rail y expansión flotante. Requiere SidebarProvider. */
export function DesktopSidebar({ mode = 'admin' }: { mode?: ViewMode }) {
  const { user } = useAuth()
  // Ambos layouts montan este sidebar: recuerda la vista al navegar hacia Ajustes.
  useViewMode()
  const { expanded, pinned } = useSidebar()
  const [isPinTooltipOpen, setIsPinTooltipOpen] = useState(false)
  const [wasPinExpanded, setWasPinExpanded] = useState(expanded)
  if (wasPinExpanded !== expanded) {
    setWasPinExpanded(expanded)
    if (expanded) setIsPinTooltipOpen(false)
  }

  return (
    <SidebarPrimitive className="bg-gradient-to-b from-chrome-from to-chrome-to text-white">
      <div className="flex h-full w-64 shrink-0 flex-col">
        <SidebarBrand expanded={expanded} />
        <SidebarNavigation expanded={expanded} userRole={user?.role} personId={user?.personId} mode={mode} />
        <div className="px-3 pb-3">
          <Separator className="mb-3 bg-white/10" />
          <Tooltip open={isPinTooltipOpen && !expanded} onOpenChange={(next) => setIsPinTooltipOpen(next && !expanded)}>
            <TooltipTrigger asChild>
              <SidebarTrigger
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-[11px] py-2 text-sm transition-[background-color,transform] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none',
                  pinned ? 'bg-white/15 font-medium text-white' : 'text-white/85 hover:bg-white/12',
                )}
              >
                <SidebarSimpleIcon size={18} className="shrink-0" aria-hidden />
                <span className={cn('truncate whitespace-nowrap transition-opacity duration-150', !expanded && 'opacity-0')}>
                  Fijar menú
                </span>
              </SidebarTrigger>
            </TooltipTrigger>
            <TooltipContent side="right">Fijar menú expandido</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </SidebarPrimitive>
  )
}
