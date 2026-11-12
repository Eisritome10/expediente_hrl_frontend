import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ListIcon } from '@phosphor-icons/react'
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
import { getResearcherBreadcrumbs } from '@/lib/navigation'

export function ResearcherTopbar({ onOpenNav }: { onOpenNav: () => void }) {
  const { pathname } = useLocation()
  const crumbs = getResearcherBreadcrumbs(pathname)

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
        <ThemeToggle />

        <UserMenu />
      </div>
    </header>
  )
}
