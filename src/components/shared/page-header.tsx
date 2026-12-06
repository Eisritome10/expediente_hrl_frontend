import { Fragment, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import type { Crumb } from '@/lib/navigation'

export const PAGE_ACTIONS_ID = 'page-actions'

function subscribeToActions(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.body, { childList: true, subtree: true })
  return () => observer.disconnect()
}

function getActionsTarget() {
  return document.getElementById(PAGE_ACTIONS_ID)
}

function getServerTarget() {
  return null
}

export function PageBreadcrumbs({ breadcrumbs }: { breadcrumbs: Crumb[] }) {
  return (
    <Breadcrumb aria-label="Ruta de navegación" className="min-w-0 flex-1">
        <BreadcrumbList className="list-none flex-nowrap overflow-hidden text-xs">
          {breadcrumbs.map((crumb, index) => (
            <Fragment key={`${index}-${crumb.label}`}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem className="min-w-0 shrink">
                {index === breadcrumbs.length - 1 ? <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                  : crumb.to ? <BreadcrumbLink asChild><Link to={crumb.to} className="inline-flex min-h-11 min-w-11 max-w-full items-center"><span className="truncate">{crumb.label}</span></Link></BreadcrumbLink>
                    : <span data-slot="breadcrumb-context" className="truncate">{crumb.label}</span>}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
    </Breadcrumb>
  )
}

export function PageHeader({ title, breadcrumbs }: { title: string; breadcrumbs: Crumb[] }) {
  return (
    <div data-slot="page-header" className="flex min-w-0 flex-wrap items-center gap-3">
      <div data-slot="page-heading" className="min-w-0 flex-1 basis-full sm:basis-auto">
        {breadcrumbs.length > 0 && <PageBreadcrumbs breadcrumbs={breadcrumbs} />}
        <h1 data-slot="page-title" className="section-heading truncate text-title font-semibold before:bg-warning">{title}</h1>
      </div>
      <div data-slot="page-actions" className="min-w-0 max-w-full max-sm:w-full [&:has(>div:empty)]:hidden">
        <div id={PAGE_ACTIONS_ID} data-slot="page-actions-target" className="flex min-w-0 flex-wrap items-center gap-2 empty:hidden **:max-w-full" />
      </div>
    </div>
  )
}

export function PageActions({ children }: { children: ReactNode }) {
  const target = useSyncExternalStore(subscribeToActions, getActionsTarget, getServerTarget)
  return target ? createPortal(children, target) : null
}
