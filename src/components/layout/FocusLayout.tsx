import { ignoreNonUserBlur } from '@/lib/field-blur'
import { type ReactNode } from 'react'
import { Button, Icon, Stack } from '@hrl/core-ui'
import { Link } from 'react-router-dom'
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
    <Stack gap={1} data-slot="focus-layout" onBlurCapture={ignoreNonUserBlur} className="ex-focus">
      <Stack as="header" direction="row" align="center" gap={1} data-slot="focus-header" className="ex-focus__header">
        <img data-slot="focus-logo" src="/icono-hrl.png" alt="Hospital Regional de Loreto · OADI" className="ex-focus__logo" />
        <nav aria-label="Ruta de navegación" data-slot="breadcrumb" className="ex-focus__breadcrumbs">
          <ol data-slot="breadcrumb-list" className="ex-focus__crumb-list">
            {breadcrumbs.map((crumb, index) => (
              <li data-slot="breadcrumb-item" className="ex-focus__crumb-item" key={`${index}-${crumb.label}`}>
                {index > 0 && <span data-slot="breadcrumb-separator" role="presentation" aria-hidden="true"><Icon name="sh-chevron" size={14} /></span>}
                {index === breadcrumbs.length - 1 ? <span data-slot="breadcrumb-page" aria-current="page" title={crumb.label} className="ex-focus__crumb">{crumb.label}</span>
                  : crumb.to ? onNavigateCrumb ? (
                    // hrl-nativo: conserva el botón de navegación con data-form-dismiss y truncado de las migas.
                    <button data-form-dismiss data-slot="focus-crumb" type="button" title={crumb.label} className="ex-focus__crumb ex-focus__crumb-link" onClick={() => onNavigateCrumb(crumb.to!)}>{crumb.label}</button>
                  ) : <Link data-slot="breadcrumb-link" to={crumb.to} title={crumb.label} className="ex-focus__crumb ex-focus__crumb-link">{crumb.label}</Link>
                    : <span data-slot="focus-crumb-context" title={crumb.label} className="ex-focus__crumb">{crumb.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
        <div data-slot="focus-status" className="ex-focus__status">{status}</div>
        <Button data-form-dismiss type="button" tone="plain" size="sm" className="ex-focus__action" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'}>{theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}</Button>
        <Button data-form-dismiss type="button" tone="danger" size="sm" className="ex-focus__action" disabled={exitDisabled} onClick={onExit}>Salir</Button>
      </Stack>
      <Stack gap={1} data-slot="focus-body" className="ex-focus__body">
        {aside != null && <aside data-slot="focus-aside" className="ex-focus__aside">{aside}</aside>}
        <Stack gap={1} data-slot="focus-main-column" className="ex-focus__main-column">
          <main data-slot="focus-main" aria-label="Contenido del formulario" tabIndex={-1} className="ex-focus__main">
            <div data-slot="focus-content" className="ex-focus__content">{children}</div>
          </main>
          {footer != null && <footer data-slot="focus-footer" className="ex-focus__footer" style={{ paddingBottom: 'calc(var(--space-3) + env(safe-area-inset-bottom, 0px))' }}>{footer}</footer>}
        </Stack>
      </Stack>
    </Stack>
  )
}
