import { ignoreNonUserBlur } from '@/lib/field-blur'
import { useId, type ReactNode } from 'react'
import { backdropForHour, cx, HrlLogo, Stack } from '@hrl/core-ui'

export function AuthScreen({ title, description, children, footer, back }: {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  /** Enlace adicional de retorno que se ubica junto al pie de la tarjeta. */
  back?: ReactNode
}) {
  const titleId = useId()
  const backdrop = backdropForHour(new Date().getHours())

  return (
    <div
      data-slot="auth-screen"
      onBlurCapture={ignoreNonUserBlur}
      className={cx('hrl-nuevo', 'hrl-login', `hrl-login--${backdrop}`)}
    >
      <main data-slot="auth-main" className="hrl-login__tarjeta" aria-labelledby={titleId}>
        <HrlLogo width={260} className="hrl-login__logo" />
        <p data-slot="auth-brand-name" className="hrl-login__subtitulo">OADI · Expediente</p>
        <h1 data-slot="auth-title" id={titleId} className="hrl-login__titulo">{title}</h1>
        {description != null && (
          <p data-slot="auth-description" className="hrl-login__intro">{description}</p>
        )}
        <Stack gap={4} data-slot="auth-content" className="ex-auth__content">
          {children}
        </Stack>
        {(footer != null || back != null) && (
          <div data-slot="auth-footer" className="hrl-login__pie">
            <Stack gap={1} align="center" className="ex-auth__login-footer">
              {footer}
              {back}
            </Stack>
          </div>
        )}
      </main>
    </div>
  )
}
