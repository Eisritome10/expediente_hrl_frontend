import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AppShell, Avatar, Button, DropdownMenu, Stack } from '@hrl/core-ui'
import type { ShellNotification } from '@hrl/core-ui'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { useAuth } from '@/hooks/useAuth'
import { useMyNotifications } from '@/hooks/useNotifications'
import { useViewMode } from '@/hooks/useViewMode'
import { formatNotificationMeta } from '@/lib/notification-display'
import {
  NAV_GROUPS, NAV_HOME, NAV_MODE_ADMIN, NAV_MODE_RESEARCHER,
  NAV_RESEARCHER_DESTINATIONS, NAV_SETTINGS, destinationsOf,
  getBreadcrumbs, getResearcherBreadcrumbs, isPathInDestination,
} from '@/lib/navigation'
import { USER_ROLE_LABELS } from '@/pages/users/user-roles'
import type { ViewMode } from '@/lib/view-mode'

const GRUPOS_PLEGABLES = NAV_GROUPS.filter((group) => group.collapsible).map((group) => group.title)

export function AppShellLayout({ mode: requestedMode }: { mode?: ViewMode | 'committee' }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const viewMode = useViewMode()
  const mode = requestedMode ?? viewMode
  const { data: myNotifications } = useMyNotifications(mode !== 'admin')
  const accountName = user?.fullName?.trim() || user?.firstName?.trim() || 'Usuario'
  const accountRoles = (user?.roles ?? (user?.role ? [user.role] : []))
    .map((role) => USER_ROLE_LABELS[role]).join(' · ')
  const shellRef = useRef<HTMLDivElement>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [headerActions, setHeaderActions] = useState<HTMLElement | null>(null)
  useEffect(() => { setHeaderActions(shellRef.current?.querySelector('#hrl-acciones-modulo') ?? null) }, [mode])
  // AppShell persiste el tema; sin preferencia previa se conserva el tema inicial.
  const [themeKey] = useState(() => {
    try {
      const stored = localStorage.getItem('hrl.theme')
      if (stored !== 'light' && stored !== 'dark') {
        localStorage.setItem('hrl.theme', document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
      }
    } catch {
      // AppShell también funciona sin persistencia.
    }
    return 'hrl.theme'
  })

  const destinations = useMemo(() => mode === 'committee'
    ? [{ label: 'Inicio', to: '/comite', icon: 'sh-table' as const, group: null }, { label: 'Protocolos del comité', to: '/comite/protocolos', icon: 'sh-doc' as const, group: null }, { label: 'Tipos de observación', to: '/comite/tipos-observacion', icon: 'sh-lines' as const, group: null }]
    : mode === 'researcher'
    ? NAV_RESEARCHER_DESTINATIONS
    : [NAV_HOME, ...NAV_GROUPS.flatMap((group) => destinationsOf(group.id, user?.role))],
  [mode, user?.role])
  const switchMode = mode === 'researcher'
    ? (user?.role === 'SUPERADMIN' || user?.role === 'ADMIN' ? NAV_MODE_ADMIN : null)
    : (user?.profileId != null && (user.roles?.includes('INVESTIGADOR') || (!user.roles && user.role === null)) ? NAV_MODE_RESEARCHER : null)
  const navItems = useMemo(() => {
    const items = destinations.map((item) => ({
      id: item.to,
      label: item.label,
      icon: item.icon,
      group: NAV_GROUPS.find((group) => group.id === item.group)?.title,
    }))
    const switches = switchMode ? [{ id: switchMode.to, label: switchMode.label, icon: switchMode.icon, group: undefined }] : []
    if (mode !== 'committee' && user?.roles?.some((role) => role === 'CIC' || role === 'CIEI')) {
      switches.push({ id: '/comite', label: 'Modo comité', icon: 'sh-shield', group: undefined })
    }
    return [...switches, ...items]
  }, [destinations, switchMode, user?.roles, mode])
  const active = mode === 'committee' ? (pathname === '/comite' ? '/comite' : pathname === '/comite/tipos-observacion' ? '/comite/tipos-observacion' : '/comite/protocolos') : destinations.find((item) => isPathInDestination(pathname, item))?.to
  const crumbs = useMemo(() => mode === 'committee'
    ? pathname === '/ajustes' ? [{ label: 'Ajustes' }] : pathname === '/comite' ? [{ label: 'Inicio' }] : pathname === '/comite/tipos-observacion' ? [{ label: 'Tipos de observación' }] : pathname === '/comite/protocolos' ? [{ label: 'Protocolos del comité' }] : [{ label: 'Protocolos del comité', to: '/comite/protocolos' }, { label: 'Detalle' }]
    : mode === 'researcher'
    ? getResearcherBreadcrumbs(pathname)
    : getBreadcrumbs(pathname), [mode, pathname])
  const title = crumbs.at(-1)?.label
  const subtitle = crumbs.slice(0, -1).map((crumb) => crumb.label).join(' / ')
  const visibleCrumbs = useMemo(() => mode === 'admin' && pathname === '/protocolos/nuevo'
    ? [{ label: 'Protocolos', to: '/protocolos' }]
    : crumbs, [mode, pathname, crumbs])
  const onSelect = useCallback((path: string) => navigate(path), [navigate])
  const notifications = useMemo<ShellNotification[]>(() => (myNotifications ?? []).map((n) => ({
    id: n.id,
    unread: !n.read,
    bg: 'var(--warning-soft)',
    color: 'var(--warning-text)',
    icon: 'sh-warn',
    title: n.title,
    body: n.message,
    meta: formatNotificationMeta(n.createdAt),
  })), [myNotifications])

  useEffect(() => {
    if (mode !== 'admin') return
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode])

  useEffect(() => {
    // El kit solo admite label/href en las migas. Sin href dibuja texto:
    // añadimos semántica de enlace e interceptamos ratón y teclado sin recargar.
    const steps = shellRef.current?.querySelectorAll('.hrl-migas__paso > span:last-child')
    const cleanups: (() => void)[] = []
    steps?.forEach((step, index) => {
      const path = visibleCrumbs[index]?.to
      if (!path) return
      step.setAttribute('role', 'link')
      step.setAttribute('tabindex', '0')
      step.classList.add('ex-shell-crumb')
      const onClick = (event: Event) => {
        event.preventDefault()
        navigate(path)
      }
      const onKeyDown = (event: Event) => {
        if ((event as KeyboardEvent).key === 'Enter') onClick(event)
      }
      step.addEventListener('click', onClick)
      step.addEventListener('keydown', onKeyDown)
      cleanups.push(() => {
        step.removeEventListener('click', onClick)
        step.removeEventListener('keydown', onKeyDown)
        step.removeAttribute('role')
        step.removeAttribute('tabindex')
        step.classList.remove('ex-shell-crumb')
      })
    })
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [visibleCrumbs, navigate])

  useGSAP(() => {
    const content = shellRef.current?.querySelector('.ex-shell-page')
    if (!content) return
    gsap.fromTo(content, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' })
  }, { dependencies: [pathname], scope: shellRef, revertOnUpdate: true })

  return (
    // hrl-nativo: contenedor de referencia para la animación y las migas del AppShell.
    <div ref={shellRef} className={`ex-shell-layout${mode === 'admin' ? ' ex-shell-layout-admin' : ''}`}>
      <AppShell
        key={mode}
        navItems={navItems}
        collapsibleGroups={GRUPOS_PLEGABLES}
        active={active}
        onSelect={onSelect}
        title={title}
        subtitle={subtitle}
        breadcrumbs={visibleCrumbs.map((crumb) => ({ label: crumb.label }))}
        brand="OADI"
        themeKey={themeKey}
        user={mode === 'admin' ? undefined : { name: accountName, role: accountRoles }}
        accountItems={[
          { id: 'ajustes', label: NAV_SETTINGS.label, icon: NAV_SETTINGS.icon, onSelect: () => navigate(NAV_SETTINGS.to) },
          { id: 'salir', label: 'Cerrar sesión', icon: 'sh-logout', onSelect: logout },
        ]}
        notifications={mode === 'admin' ? [] : notifications}
        onSignOut={logout}
        primaryAction={mode === 'admin' ? {
          icon: 'sh-search', label: 'Buscar en el sistema', description: 'Buscar (Ctrl K)',
          onClick: () => setSearchOpen(true),
        } : undefined}
      >
        {mode === 'admin' && headerActions && createPortal(
          <DropdownMenu label="Cuenta de usuario" align="right" items={[
            { id: 'ajustes', label: NAV_SETTINGS.label, icon: NAV_SETTINGS.icon, onSelect: () => navigate(NAV_SETTINGS.to) },
            { id: 'salir', label: 'Cerrar sesión', icon: 'sh-logout', onSelect: logout },
          ]} trigger={<Button tone="ghost" className="ex-header-account" aria-label={`Cuenta de ${accountName}: ${accountRoles}`}>
            <Avatar name={accountName} size="sm" />
            {/* hrl-nativo: textos de cuenta en la ranura de acciones del AppShell. */}
            <span className="ex-header-account-text">
              <span className="ex-header-account-name">{accountName}</span>
              <span className="ex-header-account-roles">{accountRoles}</span>
            </span>
          </Button>} />,
          headerActions,
        )}
        <Stack className={mode === 'researcher' ? `ex-shell-page ex-shell-page-researcher${pathname === '/mis-protocolos' || pathname === '/mis-constancias' ? ' ex-shell-page-researcher-list' : ''}` : 'ex-shell-page'}>
          <Outlet />
        </Stack>
        {mode === 'admin' && <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />}
      </AppShell>
    </div>
  )
}
