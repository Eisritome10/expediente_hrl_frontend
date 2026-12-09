import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppShell, cx, type ShellNotification } from '@hrl/core-ui'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { CommandPalette, searchShortcut } from '@/components/layout/CommandPalette'
import { useAuth } from '@/hooks/useAuth'
import { useMyNotifications } from '@/hooks/useNotifications'
import { useViewMode } from '@/hooks/useViewMode'
import { formatNotificationMeta, getNotificationDisplay } from '@/lib/notification-display'
import { NAV_GROUPS, NAV_HOME, NAV_MODE_ADMIN, NAV_MODE_RESEARCHER, NAV_RESEARCHER_DESTINATIONS, NAV_SETTINGS, destinationsOf, getBreadcrumbs, getResearcherBreadcrumbs, isPathInDestination, viewHasOwnSearch, type Crumb, type NavDestination } from '@/lib/navigation'
import { ShellBreadcrumbProvider } from '@/layouts/shell-breadcrumb.context'
import { USER_ROLE_LABELS } from '@/pages/users/user-roles'
import type { ViewMode } from '@/lib/view-mode'

type ShellMode = ViewMode | 'committee'
const collapsibleGroups = NAV_GROUPS.filter((group) => group.collapsible).map((group) => group.title)

export function AppShellLayout({ mode: requestedMode }: { mode?: ShellMode }) {
  const viewMode = useViewMode()
  const mode = requestedMode ?? viewMode
  return <ShellContent key={mode} mode={mode} />
}

function ShellContent({ mode }: { mode: ShellMode }) {
  const { pathname, search } = useLocation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const onSelect = useCallback((id: string) => { void navigate(id) }, [navigate])
  const roles = user?.roles ?? (user?.role ? [user.role] : [])
  const notificationsEnabled = mode !== 'admin' || roles.includes('SUPERADMIN')
  const { data: myNotifications } = useMyNotifications(notificationsEnabled)
  const accountName = user?.fullName?.trim() || user?.firstName?.trim() || 'Usuario'
  const accountRoles = (user?.roles ?? (user?.role ? [user.role] : [])).map((role) => USER_ROLE_LABELS[role]).join(' · ')
  const shellRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [readIds, setReadIds] = useState<Set<string | number>>(() => new Set())
  const [overrideCrumbs, setOverrideCrumbs] = useState<Crumb[] | null>(null)
  const destinations = useMemo<NavDestination[]>(() => mode === 'committee'
    ? [{ label: 'Inicio', to: '/comite', icon: 'sh-home', group: null }, { label: 'Protocolos del comité', to: '/comite/protocolos', icon: 'sh-doc', group: null }, { label: 'Tipos de observación', to: '/comite/tipos-observacion', icon: 'sh-lines', group: null }]
    : mode === 'researcher'
    ? NAV_RESEARCHER_DESTINATIONS
    : [NAV_HOME, ...NAV_GROUPS.flatMap((group) => destinationsOf(group.id, user?.role))],
  [mode, user?.role])
  const switchMode = mode === 'researcher'
    ? (user?.role === 'SUPERADMIN' || user?.role === 'ADMIN' ? NAV_MODE_ADMIN : null)
    : (user?.profileId != null && (user.roles?.includes('INVESTIGADOR') || (!user.roles && user.role === null)) ? NAV_MODE_RESEARCHER : null)
  const navItems = useMemo(() => {
    const switches: NavDestination[] = switchMode ? [switchMode] : []
    if (mode !== 'committee' && user?.roles?.some((role) => role === 'CIC' || role === 'CIEI')) {
      switches.push({ label: 'Modo comité', to: '/comite', icon: 'sh-shield', group: null })
    }
    return [...switches, ...destinations.filter((item) => item.group === null), ...destinations.filter((item) => item.group !== null)]
      .map((item) => ({ id: item.to, label: item.label, icon: item.icon, group: NAV_GROUPS.find((group) => group.id === item.group)?.title }))
  }, [destinations, switchMode, mode, user?.roles])
  const active = mode === 'committee' ? (pathname === '/comite' ? '/comite' : pathname === '/comite/tipos-observacion' ? '/comite/tipos-observacion' : '/comite/protocolos') : destinations.find((item) => isPathInDestination(pathname, item))?.to
  const crumbs = useMemo(() => mode === 'committee'
    ? pathname === '/ajustes' ? [{ label: 'Ajustes' }] : pathname === '/comite' ? [{ label: 'Inicio' }] : pathname === '/comite/tipos-observacion' ? [{ label: 'Tipos de observación' }] : pathname === '/comite/protocolos' ? [{ label: 'Protocolos del comité' }] : [{ label: 'Protocolos del comité', to: '/comite/protocolos' }, { label: 'Detalle' }]
    : mode === 'researcher'
    ? getResearcherBreadcrumbs(pathname)
    : getBreadcrumbs(pathname), [mode, pathname])
  const effectiveCrumbs = overrideCrumbs !== null ? overrideCrumbs : crumbs
  const title = effectiveCrumbs.at(-1)?.label ?? crumbs.at(-1)?.label
  const detailRoute = overrideCrumbs !== null || title === 'Detalle' || title === 'Nueva institución' || title === 'Editar institución'

  const notifications: ShellNotification[] = notificationsEnabled ? (myNotifications ?? []).map((notification) => {
    const unread = !notification.read && !readIds.has(notification.id)
    const display = getNotificationDisplay(notification, { mode, roles })
    return {
      id: notification.id, unread, icon: display.kind === 'correction' ? 'sh-lines' : 'sh-warn',
      color: 'var(--warning-text)', bg: 'var(--warning-soft)', title: notification.title,
      meta: formatNotificationMeta(notification.createdAt),
      body: <><span data-slot="notification-message">{notification.message}</span>
        {unread && <span data-slot="notification-unread" className="hrl-oculto-visual ex-notif-unread">No leída</span>}
        {display.href && <Link to={display.href} className="ex-link ex-shell-notification-link"
          aria-label={`${notification.title || display.label}: ${notification.message}. Ver protocolo`}
          onClick={() => {
            setReadIds((current) => new Set([...current, notification.id]))
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
          }}>Ver protocolo</Link>}
      </>,
    }
  }) : []
  useEffect(() => {
    const button = shellRef.current?.querySelector<HTMLButtonElement>('.hrl-topbar__inicio .hrl-barra-boton--primario[aria-label="Buscar en el sistema"]')
    if (!button) return
    button.dataset.shortcut = searchShortcut
  }, [mode])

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

  useGSAP(() => {
    if (!contentRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.fromTo(contentRef.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'all' })
  }, { dependencies: [pathname], scope: shellRef, revertOnUpdate: true })

  return (
    // hrl-nativo: contenedor de captura de migas y referencia de animación del shell.
    <div ref={shellRef} data-slot="app-shell" className={cx('ex-shell', detailRoute && 'ex-shell--detail', viewHasOwnSearch(pathname, search) && 'ex-shell--own-search', !notificationsEnabled && 'ex-shell--no-notif')}
      onClickCapture={(event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return
        const link = event.target.closest('.hrl-migas a[href^="/"]')
        const href = link?.getAttribute('href')
        if (href && event.currentTarget.contains(link)) { event.preventDefault(); void navigate(href) }
      }}>
      <AppShell brand="OADI" themeKey="hrl.theme" navItems={navItems} collapsibleGroups={collapsibleGroups}
        active={active} onSelect={onSelect} title={title ?? ''}
        breadcrumbs={(detailRoute ? effectiveCrumbs : effectiveCrumbs.slice(0, -1)).map((crumb, index) => ({ label: crumb.label, href: detailRoute && index === effectiveCrumbs.length - 1 ? undefined : crumb.to }))}
        user={{ name: accountName, role: accountRoles || undefined, email: user?.email ?? undefined }}
        accountItems={[
          { id: 'settings', label: 'Ajustes', icon: 'sh-gear', onSelect: () => { void navigate(NAV_SETTINGS.to) } },
          { id: 'logout', label: 'Cerrar sesión', icon: 'sh-logout', onSelect: () => { void logout() } },
        ]} onSignOut={() => { void logout() }} notifications={notifications}
        primaryAction={mode === 'admin' ? { icon: 'sh-search', label: 'Buscar en el sistema', description: `Buscar protocolos, instituciones o secciones (${searchShortcut})`, onClick: () => setSearchOpen(true) } : undefined}>
        {/* hrl-nativo: contenedor DOM requerido para la animación GSAP del contenido. */}
        <div ref={contentRef} data-slot="page-content" className="ex-shell-page"><ShellBreadcrumbProvider setCrumbs={setOverrideCrumbs}><Outlet /></ShellBreadcrumbProvider></div>
      </AppShell>
      {mode === 'admin' && <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />}
    </div>
  )
}
