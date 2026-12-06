import { ignoreNonUserBlur } from '@/lib/field-blur'
import { Fragment, type ReactNode } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import type { Crumb } from '@/lib/navigation'
import { useTheme } from '@/lib/theme'

export interface FocusLayoutProps {
  breadcrumbs: Crumb[]
  onNavigateCrumb?(to: string): void
  status?: ReactNode
  onExit(): void
  exitDisabled?: boolean
  aside?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

export function FocusLayout({ breadcrumbs, onNavigateCrumb, status, onExit, exitDisabled, aside, footer, children }: FocusLayoutProps) {
  const { theme, toggleTheme } = useTheme()

  return (
    <div data-slot="focus-layout" onBlurCapture={ignoreNonUserBlur} className="flex h-dvh flex-col overflow-hidden bg-background font-sans text-sm text-foreground">
      <header data-slot="focus-header" className="flex min-h-11 shrink-0 items-center gap-1 bg-card px-3 py-0 sm:min-h-14 sm:gap-3 sm:px-4 sm:py-2">
        <img data-slot="focus-logo" src="/icono-hrl.png" alt="Hospital Regional de Loreto · OADI" className="size-6 shrink-0 object-contain" />
        <Breadcrumb aria-label="Ruta de navegación" className="min-w-0 flex-1">
          <BreadcrumbList className="list-none flex-nowrap overflow-hidden text-xs">
            {breadcrumbs.map((crumb, index) => (
              <Fragment key={`${index}-${crumb.label}`}>
                {index > 0 && <BreadcrumbSeparator />}
                <BreadcrumbItem className="min-w-0 max-w-32 shrink sm:max-w-64">
                  {index === breadcrumbs.length - 1 ? <BreadcrumbPage title={crumb.label} className="truncate">{crumb.label}</BreadcrumbPage>
                    : crumb.to ? <BreadcrumbLink asChild>
                      {onNavigateCrumb ? <button data-form-dismiss data-slot="focus-crumb" type="button" title={crumb.label} className="min-h-11 min-w-11 max-w-full cursor-pointer content-center truncate text-left" onClick={() => onNavigateCrumb(crumb.to!)}>{crumb.label}</button>
                        : <Link to={crumb.to} title={crumb.label} className="min-h-11 min-w-11 max-w-full content-center truncate">{crumb.label}</Link>}
                    </BreadcrumbLink>
                      : <span data-slot="focus-crumb-context" title={crumb.label} className="truncate">{crumb.label}</span>}
                </BreadcrumbItem>
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
        <div data-slot="focus-status" className="min-w-0 max-w-[30%] text-2xs sm:max-w-[45%] [&_[data-slot=badge]]:max-w-full [&_[data-slot=badge]]:flex-wrap [&_[data-slot=badge]]:whitespace-normal">{status}</div>
        <Button data-form-dismiss type="button" variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'}>
          {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </Button>
        <Button data-form-dismiss type="button" variant="destructive" size="sm" className="min-h-11 shrink-0" disabled={exitDisabled} onClick={onExit}>Salir</Button>
      </header>
      <div data-slot="focus-body" className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {aside != null && <aside data-slot="focus-aside" className="shrink-0 bg-card px-4 py-2 lg:w-72 lg:overflow-y-auto lg:p-4">{aside}</aside>}
        <div data-slot="focus-main-column" className="flex min-h-0 min-w-0 flex-1 flex-col">
          <main data-slot="focus-main" aria-label="Contenido del formulario" tabIndex={-1} className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-background p-4 focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2">
            <div data-slot="focus-content" className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
          {footer != null && <footer data-slot="focus-footer" className="shrink-0 bg-card px-4 py-3" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}>{footer}</footer>}
        </div>
      </div>
    </div>
  )
}
