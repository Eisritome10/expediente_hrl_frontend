import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ListIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/shadcn/breadcrumb'
import { UserMenu } from '@/components/layout/UserMenu'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { Tooltip } from '@/components/ui/Tooltip'
import { getBreadcrumbs } from '@/lib/navigation'

export function Topbar({ onOpenSearch, onOpenNav }: { onOpenSearch: () => void; onOpenNav: () => void }) {
  const { pathname } = useLocation()
  const crumbs = getBreadcrumbs(pathname)

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-3 sm:gap-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-1">
        <Tooltip content="Abrir menú" side="bottom">
          <button
            type="button"
            onClick={onOpenNav}
            aria-label="Abrir menú"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg text-text transition-colors hover:bg-wash focus-visible:ring-2 focus-visible:ring-brand-500/50 focus-visible:outline-none lg:hidden"
          >
            <ListIcon size={22} aria-hidden />
          </button>
        </Tooltip>
        <Breadcrumb aria-label="Ubicación" className="min-w-0">
          <BreadcrumbList>
            {crumbs.map((crumb, index) => {
              const isLast = index === crumbs.length - 1
              return (
                <Fragment key={`${crumb.label}-${index}`}>
                  {index > 0 && <BreadcrumbSeparator className="hidden sm:flex" />}
                  {isLast ? (
                    <BreadcrumbItem className="min-w-0">
                      <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                    </BreadcrumbItem>
                  ) : (
                    <BreadcrumbItem className="hidden min-w-0 sm:inline-flex">
                      {crumb.to ? (
                        <BreadcrumbLink asChild>
                          <Link to={crumb.to} className="truncate">{crumb.label}</Link>
                        </BreadcrumbLink>
                      ) : (
                        <span className="truncate">{crumb.label}</span>
                      )}
                    </BreadcrumbItem>
                  )}
                </Fragment>
              )
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        <Tooltip content="Buscar (Ctrl K)" side="bottom">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Buscar en el sistema"
            aria-keyshortcuts="Control+K"
            className="flex size-10 items-center justify-center gap-2.5 rounded-lg border border-border-strong bg-surface text-sm text-text-muted transition-colors hover:border-text-muted hover:text-text focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:outline-none sm:w-60 sm:justify-start sm:px-3 lg:w-72"
          >
            <MagnifyingGlassIcon size={16} aria-hidden />
            <span className="hidden flex-1 text-left sm:block">Buscar</span>
            <kbd className="hidden rounded border border-border bg-surface-muted px-1.5 py-0.5 font-sans text-[11px] text-text-muted sm:inline-flex">
              Ctrl K
            </kbd>
          </button>
        </Tooltip>

        <ThemeToggle />

        <UserMenu />
      </div>
    </header>
  )
}
