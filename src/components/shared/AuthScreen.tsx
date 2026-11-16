import { useId, type ReactNode } from 'react'
import { backdropForHour, HrlLogo, Sprite, Stack } from '@hrl/core-ui'

/** Pantalla propia sobre las piezas públicas y las clases de acceso del kit. */
export function AuthScreen({ title, description, children, footer }: {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  const titleId = useId()
  const backdrop = backdropForHour(new Date().getHours())

  return (
    <div className={`hrl-nuevo hrl-login hrl-login--${backdrop}`}>
      <Sprite />
      <main className="hrl-login__tarjeta" aria-labelledby={titleId}>
        <HrlLogo width="calc(var(--space-6) * 8)" className="hrl-login__logo ex-auth-logo" />
        <h1 id={titleId} className="hrl-login__titulo">{title}</h1>
        {description != null && <p className="hrl-login__intro">{description}</p>}
        <Stack gap={4} className="ex-auth-content">{children}</Stack>
        {footer != null && <div className="hrl-login__pie">{footer}</div>}
      </main>
    </div>
  )
}
