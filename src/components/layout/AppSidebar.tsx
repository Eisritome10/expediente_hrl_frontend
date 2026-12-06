import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { NAV_GROUPS, type NavDestination } from '@/lib/navigation'

export function AppSidebar({ destinations, switches, active }: { destinations: NavDestination[]; switches: NavDestination[]; active?: string }) {
  const { state, isMobile, setOpenMobile } = useSidebar()
  const [catalogsOpen, setCatalogsOpen] = useState(false)
  const iconMode = state === 'collapsed' && !isMobile
  const items = (entries: NavDestination[]) => (
    <SidebarMenu className="list-none">
      {entries.map((item) => (
        <SidebarMenuItem key={`${item.label}-${item.to}`}>
          <SidebarMenuButton asChild isActive={active === item.to} tooltip={item.label} className={item.to === '/comite/protocolos' ? 'inline-flex min-h-11 min-w-11 items-center group-data-[collapsible=icon]:-mx-1.5 group-data-[collapsible=icon]:justify-center' : 'h-8'}>
            <Link to={item.to} aria-label={item.label} aria-current={active === item.to ? 'page' : undefined} onClick={() => setOpenMobile(false)}>
              <item.icon aria-hidden="true" /><span data-slot="nav-label">{item.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
  return (
    <Sidebar collapsible="icon" mobileSide="top">
      <SidebarHeader>
        <SidebarMenu className="list-none">
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="h-auto min-h-12 group-data-[collapsible=icon]:min-h-8" tooltip="OADI">
              <Link to={destinations[0]?.to ?? '/'} aria-label="OADI: inicio" onClick={() => setOpenMobile(false)}>
                <img data-slot="brand-logo" src="/icono-hrl.png" alt="" className="size-6 shrink-0 object-contain" />
                <span data-slot="brand-name" className="whitespace-normal text-xs leading-4 font-semibold">Hospital Regional de Loreto · OADI</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="group-data-[collapsible=icon]:overflow-y-auto">
        <nav data-slot="main-navigation" aria-label="Menú principal">
          <SidebarGroup><SidebarGroupContent>{items([...switches, ...destinations.filter((item) => item.group === null)])}</SidebarGroupContent></SidebarGroup>
          {NAV_GROUPS.map((group) => {
            const entries = destinations.filter((item) => item.group === group.id)
            if (!entries.length) return null
            return group.collapsible ? (
              <Collapsible key={group.id} open={iconMode || catalogsOpen} onOpenChange={setCatalogsOpen}>
                <SidebarGroup>
                  {!iconMode && <SidebarGroupLabel asChild><CollapsibleTrigger className="w-full cursor-pointer justify-between">{group.title}<ChevronDown aria-hidden="true" className="size-4" /></CollapsibleTrigger></SidebarGroupLabel>}
                  <CollapsibleContent><SidebarGroupContent>{items(entries)}</SidebarGroupContent></CollapsibleContent>
                </SidebarGroup>
              </Collapsible>
            ) : (
              <SidebarGroup key={group.id}>
                <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
                <SidebarGroupContent>{items(entries)}</SidebarGroupContent>
              </SidebarGroup>
            )
          })}
        </nav>
      </SidebarContent>
    </Sidebar>
  )
}
