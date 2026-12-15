import { ignoreNonUserBlur } from '@/lib/field-blur'
import { createContext, type ReactNode, useMemo, useState } from 'react'
import { Button, cx, Icon, Stack } from '@hrl/core-ui'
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

/** Retroceso publicado por el pie (`WizardFooter`) para la flecha de la barra superior móvil. */
export interface FocusBack {
  onPrevious(): void
  disabled?: boolean
  label: string
}

export interface FocusBackContextValue {
  setBack(back: FocusBack | null): void
}

export const FocusBackContext = createContext<FocusBackContextValue | null>(null)

function ThemeIcon({ theme }: { theme: 'light' | 'dark' }) {
  if (theme === 'dark') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    )
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
    </svg>
  )
}

export function FocusLayout({ breadcrumbs, onNavigateCrumb, status, onExit, exitDisabled, aside, footer, children }: FocusLayoutProps) {
  const { theme, toggleTheme } = useTheme()
  const themeLabel = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  const [back, setBack] = useState<FocusBack | null>(null)
  const backContext = useMemo<FocusBackContextValue>(() => ({ setBack }), [])

  return (
    <FocusBackContext.Provider value={backContext}>
      <Stack gap={1} data-slot="focus-layout" onBlurCapture={ignoreNonUserBlur} className={cx('ex-focus', aside == null && 'ex-focus--single')}>
        <Stack as="header" direction="row" align="center" gap={1} data-slot="focus-header" className="ex-focus__header">
          {back !== null && (
            // hrl-nativo: la flecha de retroceso es un botón de icono propio de la barra superior.
            <button
              data-form-dismiss
              data-slot="focus-back"
              type="button"
              className="ex-focus__back"
              aria-label={back.label}
              title={back.label}
              disabled={back.disabled}
              onClick={back.onPrevious}
            >
              <Icon name="sh-chevron" size={18} className="ex-icon--back" aria-hidden="true" />
            </button>
          )}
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
          {status != null && <div data-slot="focus-status" className="ex-focus__status">{status}</div>}
          <button
            data-form-dismiss
            data-slot="focus-theme-toggle"
            type="button"
            className="ex-focus__theme-toggle"
            onClick={toggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
          >
            <ThemeIcon theme={theme} />
          </button>
          <Button data-form-dismiss type="button" tone="danger" size="sm" className="ex-focus__action" disabled={exitDisabled} onClick={onExit}>
            <Icon name="sh-logout" size={14} aria-hidden="true" />
            Salir
          </Button>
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
    </FocusBackContext.Provider>
  )
}
