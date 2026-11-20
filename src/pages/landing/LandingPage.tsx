import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar, Button, Card, Grid, HrlLogo, Icon, applyTheme, readTheme } from '@hrl/core-ui'
import {
  CONTACT_EMAIL,
  DEVELOPERS,
  DEVELOPERS_DESCRIPTION,
  DEVELOPERS_TITLE,
  HERO,
  PROCESS_STEPS,
  STAFF,
  STAFF_DESCRIPTION,
  STAFF_TITLE,
  SYSTEM_NAME,
  type TeamMember,
} from '@/pages/landing/landing-content'

const THEME_KEY = 'hrl.theme'

/** Tarjeta de una persona: foto arriba (o iniciales si no hay) y, debajo, cargo, nombre y detalle. */
function TeamCard({ member }: { member: TeamMember }) {
  return (
    <article className="ex-landing-person">
      <div className="ex-landing-person__photo">
        {member.photo ? (
          // hrl-nativo: el kit no tiene componente de imagen; la foto es decorativa y el nombre va debajo.
          <img src={member.photo} alt="" loading="lazy" />
        ) : (
          <Avatar name={member.name} size="lg" tone="info" />
        )}
      </div>
      <div className="ex-landing-person__body">
        <span className="ex-landing-person__role">{member.role}</span>
        <h3 className="ex-landing-person__name">{member.name}</h3>
        {member.detail ? <span className="ex-landing-person__detail">{member.detail}</span> : null}
      </div>
    </article>
  )
}

function TeamSection({ id, title, description, members, cardMin = 200 }: { id: string; title: string; description: string; members: TeamMember[]; cardMin?: number }) {
  return (
    <section id={id} className="ex-landing-section" aria-labelledby={`${id}-title`}>
      <header className="ex-landing-section__header">
        <h2 id={`${id}-title`} className="ex-landing-section__title">{title}</h2>
        <p className="ex-landing-section__lead">{description}</p>
      </header>
      <Grid min={cardMin} gap={4}>
        {members.map((member, index) => (
          <TeamCard key={`${member.name}-${index}`} member={member} />
        ))}
      </Grid>
    </section>
  )
}

/** Pantalla pública previa al inicio de sesión: presenta el sistema y a las personas detrás de él. */
export function LandingPage() {
  const navigate = useNavigate()
  const goToLogin = () => navigate('/login')

  // Fuera de AppShell nadie aplica el tema guardado: se aplica acá para no perder la preferencia.
  useEffect(() => {
    applyTheme(readTheme(THEME_KEY), THEME_KEY)
  }, [])

  return (
    // hrl-nativo: landmarks semánticos (header/main/section/footer), encabezados y enlaces ancla sin equivalente en el kit.
    <div className="hrl-nuevo ex-landing">
      <header className="ex-landing-topbar">
        <div className="ex-landing-topbar__inner">
          <HrlLogo variant="full" width={130} />
          <nav className="ex-landing-nav" aria-label="Secciones">
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#equipo-oadi">{STAFF_TITLE}</a>
            <a href="#desarrollo">{DEVELOPERS_TITLE}</a>
          </nav>
          <Button tone="cta" size="sm" icon="sh-profile" onClick={goToLogin}>
            Iniciar sesión
          </Button>
        </div>
      </header>

      <main>
        <section className="ex-landing-hero" aria-labelledby="landing-title">
          <div className="ex-landing-hero__copy">
            <span className="ex-landing-hero__eyebrow">{HERO.eyebrow}</span>
            <h1 id="landing-title" className="ex-landing-hero__title">{HERO.title}</h1>
            <p className="ex-landing-hero__description">{HERO.description}</p>
            <div className="ex-landing-hero__actions">
              <Button tone="cta" icon="sh-arrow-right" onClick={goToLogin}>
                Iniciar sesión
              </Button>
              {/* hrl-nativo: enlace ancla dentro de la misma página. */}
              <a className="ex-landing-hero__link" href="#como-funciona">Conocer el proceso</a>
            </div>
          </div>
          <Card title="Así avanza tu protocolo" subtitle="Cuatro etapas, siempre visibles en tu cuenta." accent="var(--primary)">
            <ol className="ex-landing-journey">
              {PROCESS_STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className="ex-landing-journey__index">{index + 1}</span>
                  <span>{step.title}</span>
                </li>
              ))}
            </ol>
          </Card>
        </section>

        <section id="como-funciona" className="ex-landing-section" aria-labelledby="como-funciona-title">
          <header className="ex-landing-section__header">
            <h2 id="como-funciona-title" className="ex-landing-section__title">Cómo funciona</h2>
            <p className="ex-landing-section__lead">Del registro a la constancia, cada etapa queda a la vista de quien investiga.</p>
          </header>
          <Grid min={220} gap={4}>
            {PROCESS_STEPS.map((step) => (
              <article key={step.title} className="ex-landing-step">
                <span className="ex-landing-step__icon"><Icon name={step.icon} size={22} /></span>
                <h3 className="ex-landing-step__title">{step.title}</h3>
                <p className="ex-landing-step__text">{step.description}</p>
              </article>
            ))}
          </Grid>
        </section>

        <TeamSection id="equipo-oadi" title={STAFF_TITLE} description={STAFF_DESCRIPTION} members={STAFF} />
        <TeamSection id="desarrollo" title={DEVELOPERS_TITLE} description={DEVELOPERS_DESCRIPTION} members={DEVELOPERS} cardMin={300} />
      </main>

      <footer className="ex-landing-footer">
        <div className="ex-landing-footer__inner">
          <HrlLogo variant="mark" width={44} />
          <div className="ex-landing-footer__text">
            <strong>{SYSTEM_NAME}</strong>
            <span>Hospital Regional de Loreto “Felipe Arriola Iglesias”</span>
            <span>
              Consultas al CIEI: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </span>
          </div>
          <Button tone="ghost" size="sm" onClick={goToLogin}>
            Iniciar sesión
          </Button>
        </div>
      </footer>
    </div>
  )
}
