import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Bell, TriangleAlert, Search, Sun, Moon, LogOut, Settings, UserRound, Shield, LayoutDashboard, FileText, ListChecks, Menu } from 'lucide-react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { CommandPalette, searchShortcut } from '@/components/layout/CommandPalette'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { PageBreadcrumbs, PageHeader } from '@/components/shared/page-header'
import { SidebarProvider, SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useAuth } from '@/hooks/useAuth'
import { useMyNotifications } from '@/hooks/useNotifications'
import { useViewMode } from '@/hooks/useViewMode'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { formatNotificationMeta, getNotificationDisplay } from '@/lib/notification-display'
import { NAV_GROUPS, NAV_HOME, NAV_MODE_ADMIN, NAV_MODE_RESEARCHER, NAV_RESEARCHER_DESTINATIONS, NAV_SETTINGS, destinationsOf, getBreadcrumbs, getResearcherBreadcrumbs, isPathInDestination, viewHasOwnSearch, usesListLayout, type NavDestination } from '@/lib/navigation'
import { USER_ROLE_LABELS } from '@/pages/users/user-roles'
import type { ViewMode } from '@/lib/view-mode'

type ShellMode = ViewMode | 'committee'

function ShellMenuTrigger() {
  const { openMobile, setOpenMobile } = useSidebar()

  return (
    <>
      <Button type="button" variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0 lg:hidden" aria-label="Abrir menú lateral" aria-expanded={openMobile} onClick={() => setOpenMobile(true)}>
        <Menu aria-hidden="true" />
      </Button>
      <SidebarTrigger className="min-h-11 min-w-11 shrink-0 max-lg:hidden" aria-label="Alternar menú lateral" />
    </>
  )
}

export function AppShellLayout({ mode: requestedMode }: { mode?: ShellMode }) {
  const viewMode = useViewMode()
  const mode = requestedMode ?? viewMode
  return <ShellContent key={mode} mode={mode} />
}

function ShellContent({ mode }: { mode: ShellMode }) {
  const { pathname, search } = useLocation()
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const roles = user?.roles ?? (user?.role ? [user.role] : [])
  const notificationsEnabled = mode !== 'admin' || roles.includes('SUPERADMIN')
  const { data: myNotifications } = useMyNotifications(notificationsEnabled)
  const accountName = user?.fullName?.trim() || user?.firstName?.trim() || 'Usuario'
  const accountRoles = (user?.roles ?? (user?.role ? [user.role] : [])).map((role) => USER_ROLE_LABELS[role]).join(' · ')
  const shellRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [readIds, setReadIds] = useState<Set<string | number>>(() => new Set())
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try { return localStorage.getItem('hrl_menu') !== 'plegado' } catch { return true }
  })
  const onSidebarChange = (open: boolean) => {
    setSidebarOpen(open)
    try { localStorage.setItem('hrl_menu', open ? 'desplegado' : 'plegado') } catch { /* La navegación funciona sin almacenamiento. */ }
  }
  const destinations = useMemo(() => mode === 'committee'
    ? [{ label: 'Inicio', to: '/comite', icon: LayoutDashboard, group: null }, { label: 'Protocolos del comité', to: '/comite/protocolos', icon: FileText, group: null }, { label: 'Tipos de observación', to: '/comite/tipos-observacion', icon: ListChecks, group: null }]
    : mode === 'researcher'
    ? NAV_RESEARCHER_DESTINATIONS
    : [NAV_HOME, ...NAV_GROUPS.flatMap((group) => destinationsOf(group.id, user?.role))],
  [mode, user?.role])
  const switchMode = mode === 'researcher'
    ? (user?.role === 'SUPERADMIN' || user?.role === 'ADMIN' ? NAV_MODE_ADMIN : null)
    : (user?.profileId != null && (user.roles?.includes('INVESTIGADOR') || (!user.roles && user.role === null)) ? NAV_MODE_RESEARCHER : null)
  const switches: NavDestination[] = switchMode ? [switchMode] : []
  if (mode !== 'committee' && user?.roles?.some((role) => role === 'CIC' || role === 'CIEI')) {
    switches.push({ label: 'Modo comité', to: '/comite', icon: Shield, group: null })
  }
  const active = mode === 'committee' ? (pathname === '/comite' ? '/comite' : pathname === '/comite/tipos-observacion' ? '/comite/tipos-observacion' : '/comite/protocolos') : destinations.find((item) => isPathInDestination(pathname, item))?.to
  const crumbs = useMemo(() => mode === 'committee'
    ? pathname === '/ajustes' ? [{ label: 'Ajustes' }] : pathname === '/comite' ? [{ label: 'Inicio' }] : pathname === '/comite/tipos-observacion' ? [{ label: 'Tipos de observación' }] : pathname === '/comite/protocolos' ? [{ label: 'Protocolos del comité' }] : [{ label: 'Protocolos del comité', to: '/comite/protocolos' }, { label: 'Detalle' }]
    : mode === 'researcher'
    ? getResearcherBreadcrumbs(pathname)
    : getBreadcrumbs(pathname), [mode, pathname])
  const title = crumbs.at(-1)?.label

  const notifications = (myNotifications ?? []).map((notification) => ({ ...notification, unread: !notification.read && !readIds.has(notification.id) }))
  const unread = notifications.filter((notification) => notification.unread).length
  const notificationTabs = [
    { label: 'Todas', entries: notifications },
    { label: 'No leídas', entries: notifications.filter((notification) => notification.unread) },
    { label: 'Archivadas', entries: notifications.filter((notification) => !notification.unread) },
  ]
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

  const notificationBell = (
    <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative min-h-11 min-w-11" aria-label={`Notificaciones${unread ? `: ${unread} sin leer` : ''}`}>
          <Bell aria-hidden="true" />
          {unread > 0 && <span data-slot="unread-count" className="absolute -right-1 -top-1 min-w-4 bg-foreground px-1 font-mono text-2xs text-background tabular-nums">{unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[calc(100vw-2rem)] max-w-md p-3">
        <div data-slot="notifications-heading" className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 data-slot="notifications-title" className="text-section font-semibold">Notificaciones</h2>
          <Button variant="ghost" size="sm" className="min-h-11" disabled={!unread} onClick={() => setReadIds(new Set(notifications.map((notification) => notification.id)))}>Marcar leídas</Button>
        </div>
        <Tabs defaultValue="Todas">
          <TabsList className="w-full" aria-label="Filtrar notificaciones">
            {notificationTabs.map((tab) => <TabsTrigger key={tab.label} value={tab.label}>{tab.label}<span data-slot="notification-count" className="font-mono tabular-nums">{tab.entries.length}</span></TabsTrigger>)}
          </TabsList>
          {notificationTabs.map((tab) => (
            <TabsContent key={tab.label} value={tab.label} className="max-h-80 overflow-y-auto">
              {tab.entries.length === 0 ? <div data-slot="notifications-empty" className="space-y-2 py-6 text-center">
                <p data-slot="notifications-empty-title" className="font-medium">Sin notificaciones</p>
                <p data-slot="notifications-empty-description" className="text-xs text-muted-foreground">No hay avisos por ahora. Aquí aparecerán los plazos que se acercan, los envíos y las observaciones.</p>
              </div> : tab.entries.map((notification) => {
                const display = getNotificationDisplay(notification, { mode, roles })
                const Icon = display.kind === 'correction' ? ListChecks : TriangleAlert
                const className = cn('flex gap-3 p-3', notification.unread && 'bg-muted')
                const content = <>
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-warning-foreground" />
                  <div data-slot="notification-body" className="min-w-0 space-y-1">
                    <p data-slot="notification-title" className="font-semibold">{notification.title}</p>
                    <p data-slot="notification-message" className="break-words text-sm">{notification.message}</p>
                    <p data-slot="notification-date" className="font-mono text-xs text-muted-foreground tabular-nums">{formatNotificationMeta(notification.createdAt)}</p>
                    {notification.unread && <span data-slot="notification-unread" className="sr-only">No leída</span>}
                  </div>
                </>
                return display.href ? (
                  <Link key={notification.id} data-slot="notification" to={display.href}
                    className={cn(className, 'min-h-11 rounded-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2')}
                    aria-label={`${notification.title || display.label}: ${notification.message}. Ver protocolo`}
                    onClick={() => {
                      setReadIds((current) => new Set([...current, notification.id]))
                      setNotificationsOpen(false)
                    }}>
                    {content}
                  </Link>
                ) : <div key={notification.id} data-slot="notification" className={className}>{content}</div>
              })}
            </TabsContent>
          ))}
        </Tabs>
      </PopoverContent>
    </Popover>
  )

  return (
    <div ref={shellRef} data-slot="app-shell" className="min-h-svh bg-background font-sans text-sm text-foreground">
      <a data-slot="skip-link" href="#contenido-principal" className="sr-only fixed left-4 top-2 z-50 bg-primary p-3 text-primary-foreground! focus:not-sr-only focus:fixed focus:p-3 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" onClick={(event) => {
        event.preventDefault()
        document.getElementById('contenido-principal')?.focus()
      }}>Saltar al contenido</a>
      <SidebarProvider open={sidebarOpen} onOpenChange={onSidebarChange}>
        <AppSidebar destinations={destinations} switches={switches} active={active} />
        <div data-slot="shell-main" className="flex min-w-0 flex-1 flex-col">
          <header data-slot="shell-topbar" className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-3 bg-card px-4">
            <ShellMenuTrigger />
            <PageBreadcrumbs breadcrumbs={crumbs} />
            <div className="ml-auto flex items-center gap-3">
              {mode === 'admin' && <Button variant="ghost" className={cn('min-h-11 min-w-11 shrink-0 bg-muted px-2 focus-visible:outline-solid sm:w-56 sm:justify-start', viewHasOwnSearch(pathname, search) && 'hidden md:inline-flex')} aria-label="Buscar en el sistema" aria-keyshortcuts="Control+K Meta+K" onClick={() => setSearchOpen(true)}>
                <Search aria-hidden="true" className="shrink-0" />
                <span className="hidden min-w-0 truncate sm:inline">Buscar opciones…</span>
                <kbd aria-hidden="true" className="ml-auto hidden shrink-0 font-mono text-2xs text-muted-foreground sm:inline">{searchShortcut}</kbd>
              </Button>}
              {notificationsEnabled && notificationBell}
            </div>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'}>{theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}</Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="min-h-11 min-w-11 max-w-48 gap-2" aria-label={`Cuenta de ${accountName}: ${accountRoles}`}>
                  <UserRound aria-hidden="true" className="shrink-0" />
                  <span data-slot="account-summary" className="hidden min-w-0 flex-col text-left sm:flex">
                    <span data-slot="account-name" className="truncate text-xs font-medium">{accountName}</span>
                    <span data-slot="account-roles" className="truncate text-2xs text-muted-foreground">{accountRoles}</span>
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-w-[calc(100vw-2rem)]">
                <DropdownMenuLabel><p data-slot="account-menu-name" className="break-words">{accountName}</p><p data-slot="account-menu-roles" className="text-xs font-normal text-muted-foreground">{accountRoles}</p></DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link to={NAV_SETTINGS.to}><Settings aria-hidden="true" />Ajustes</Link></DropdownMenuItem>
                <DropdownMenuItem onSelect={() => { void logout() }}><LogOut aria-hidden="true" />Cerrar sesión</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <main data-slot="page-main" id="contenido-principal" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">
            <div data-slot="page-heading-area" className={cn('mx-auto w-full max-w-6xl bg-background p-4', usesListLayout(pathname) && 'pb-0')}><PageHeader title={title ?? ''} breadcrumbs={[]} /></div>
            <div ref={contentRef} data-slot="page-content" className={cn('bg-background font-sans text-sm text-foreground mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-4 p-4', usesListLayout(pathname) && 'pt-3', mode === 'researcher' && pathname !== '/mis-protocolos' && pathname !== '/mis-constancias' && 'mx-auto w-full max-w-6xl')}>
              <Outlet />
            </div>
          </main>
          {mode === 'admin' && <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />}
        </div>
      </SidebarProvider>
    </div>
  )
}
