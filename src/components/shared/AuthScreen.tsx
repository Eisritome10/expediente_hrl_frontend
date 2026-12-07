import { ignoreNonUserBlur } from '@/lib/field-blur'
import { useId, type ReactNode } from 'react'
import { Button, HrlLogo, Stack } from '@hrl/core-ui'
import { useTheme } from '@/lib/theme'

export function AuthScreen({ title, description, children, footer, back }: {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  /** Enlace de retorno que se muestra encima de la tarjeta. */
  back?: ReactNode
}) {
  const titleId = useId()
  const { theme, toggleTheme } = useTheme()

  return (
    <Stack gap={4} data-slot="auth-screen" onBlurCapture={ignoreNonUserBlur} className="ex-auth-screen">
      <main data-slot="auth-main" className="ex-auth-screen__main" aria-labelledby={titleId}>
        {back != null && <div data-slot="auth-back" className="ex-auth-screen__back">{back}</div>}
        <Stack as="section" data-slot="card" gap={5} className="ex-surface ex-auth-screen__card">
          <Stack as="header" direction="row" align="center" gap={3} data-slot="auth-brand" className="ex-auth-screen__brand">
            <span data-slot="auth-logo" aria-hidden="true" className="ex-auth-screen__logo"><HrlLogo variant="mark" width="100%" /></span>
            <span data-slot="auth-brand-name" className="ex-auth-screen__brand-name">Hospital Regional de Loreto · OADI</span>
            <Button type="button" tone="plain" size="sm" className="ex-auth-screen__theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'}>{theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}</Button>
          </Stack>
          <Stack gap={2} data-slot="auth-heading">
            <h1 data-slot="auth-title" id={titleId} className="ex-auth-screen__title">{title}</h1>
            {description != null && <p data-slot="auth-description" className="ex-auth-screen__description">{description}</p>}
          </Stack>
          <Stack gap={4} data-slot="auth-content">{children}</Stack>
          {footer != null && <div data-slot="auth-footer" className="ex-auth-screen__footer">{footer}</div>}
        </Stack>
      </main>
    </Stack>
  )
}
