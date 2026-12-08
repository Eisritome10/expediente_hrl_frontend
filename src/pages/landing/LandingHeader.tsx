import type { ReactElement } from 'react'
import { Button, Stack } from '@hrl/core-ui'
import { useActiveSection } from '@/pages/landing/useActiveSection'
import type { LandingNavLink } from '@/pages/landing/landing-content'

export function LandingHeader(props: { links: LandingNavLink[]; onLogin: () => void }): ReactElement {
  const { links, onLogin } = props
  const activeSection = useActiveSection(links.map((link) => link.href.slice(1)))

  return (
    <header className="ex-landing__header">
      <Stack direction="row" className="ex-landing__header-inner">
        <Stack direction="row" className="ex-landing__brand">
          <img src="/icono-hrl.png" alt="Hospital Regional de Loreto" className="ex-landing__logo" />
          <div className="ex-landing__brand-copy">
            <p className="ex-landing__brand-title">HOSPITAL REGIONAL DE LORETO</p>
            <p className="ex-landing__brand-subtitle">OADI · Investigación</p>
          </div>
        </Stack>

        {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
        <Stack as="nav" direction="row" aria-label="Secciones" className="ex-landing__nav">
          {links.map((link) => (
            <a
              key={link.href}
              className="ex-landing__nav-link"
              href={link.href}
              aria-current={activeSection === link.href.slice(1) ? 'location' : undefined}
            >
              {link.label}
            </a>
          ))}
        </Stack>

        <Button data-slot="button" size="sm" className="ex-landing__login" onClick={onLogin}>
          Iniciar sesión
        </Button>
      </Stack>
    </header>
  )
}
