import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, User } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'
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

/** Tarjeta de una persona: foto arriba (o iniciales si no hay) y, debajo, cargo, nombre y detalle. */
function TeamCard({ member }: { member: TeamMember }) {
  return (
    <article data-slot="landing-person" className="overflow-hidden bg-card">
      <div data-slot="landing-person-photo" className="grid aspect-[4/4.2] place-items-center bg-muted">
        {member.photo ? (
          <img data-slot="landing-person-image" src={member.photo} alt="" loading="lazy" className="size-full object-cover object-top" />
        ) : (
          <Avatar size="lg" aria-hidden="true">
            <AvatarFallback>
              {member.name.replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '?'}
            </AvatarFallback>
          </Avatar>
        )}
      </div>
      <div data-slot="landing-person-body" className="grid gap-1 p-4 text-left">
        <span data-slot="landing-person-role" className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">{member.role}</span>
        <h3 data-slot="landing-person-name" className="text-sm font-semibold">{member.name}</h3>
        {member.detail ? <span data-slot="landing-person-detail" className="text-xs text-muted-foreground">{member.detail}</span> : null}
      </div>
    </article>
  )
}

function TeamSection({ id, title, description, members, cardMin = 200 }: { id: string; title: string; description: string; members: TeamMember[]; cardMin?: number }) {
  return (
    <section data-slot="landing-section" id={id} className="scroll-mt-[72px] py-8" aria-labelledby={`${id}-title`}>
      <header data-slot="landing-section-header" className="mb-5 flex flex-col gap-3">
        <h2 data-slot="landing-section-title" id={`${id}-title`} className="text-base font-semibold">{title}</h2>
        <p data-slot="landing-section-lead" className="max-w-[75ch] text-sm leading-relaxed text-muted-foreground">{description}</p>
      </header>
      <div
        data-slot="landing-team-grid"
        className={cn('grid gap-4', cardMin === 300
          ? 'grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))]'
          : 'grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))]')}
      >
        {members.map((member, index) => (
          <TeamCard key={`${member.name}-${index}`} member={member} />
        ))}
      </div>
    </section>
  )
}

/** Pantalla pública previa al inicio de sesión: presenta el sistema y a las personas detrás de él. */
export function LandingPage() {
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const goToLogin = () => navigate('/login')

  // Fuera de AppShell nadie aplica el tema guardado: se aplica acá para no perder la preferencia.
  useEffect(() => {
    setTheme(theme)
  }, [theme, setTheme])

  return (
    <div data-slot="landing" className="min-h-dvh bg-background font-sans text-sm text-foreground">
      <header data-slot="landing-topbar" className="sticky top-0 z-10 bg-card">
        <div data-slot="landing-topbar-inner" className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 min-[861px]:gap-5">
          <div data-slot="landing-brand" className="flex min-w-0 items-center gap-2">
            <img data-slot="landing-logo" src="/icono-hrl.png" alt="" className="size-8 shrink-0 object-contain" />
            <span data-slot="landing-brand-name" className="min-w-0 text-xs font-semibold">Hospital Regional de Loreto · OADI</span>
          </div>
          <nav data-slot="landing-nav" className="ml-5 hidden items-center gap-5 text-sm font-medium text-muted-foreground min-[861px]:flex" aria-label="Secciones">
            <a data-slot="landing-nav-link" className="hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" href="#como-funciona">Cómo funciona</a>
            <a data-slot="landing-nav-link" className="hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" href="#equipo-oadi">{STAFF_TITLE}</a>
            <a data-slot="landing-nav-link" className="hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" href="#desarrollo">{DEVELOPERS_TITLE}</a>
          </nav>
          <Button size="sm" className="ml-auto" onClick={goToLogin}>
            <User aria-hidden="true" />
            Iniciar sesión
          </Button>
        </div>
      </header>

      <main data-slot="landing-main" className="mx-auto w-full max-w-6xl px-4">
        <section data-slot="landing-hero" className="grid scroll-mt-[72px] grid-cols-1 items-center gap-8 py-8 min-[861px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" aria-labelledby="landing-title">
          <div data-slot="landing-hero-copy" className="flex min-w-0 flex-col items-start gap-4">
            <span data-slot="landing-hero-eyebrow" className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">{HERO.eyebrow}</span>
            <h1 data-slot="landing-hero-title" id="landing-title" className="max-w-[28ch] text-2xl leading-tight font-semibold">{HERO.title}</h1>
            <p data-slot="landing-hero-description" className="max-w-[52ch] text-sm leading-relaxed text-muted-foreground">{HERO.description}</p>
            <div data-slot="landing-hero-actions" className="flex flex-wrap items-center gap-4">
              <Button onClick={goToLogin}>
                <ArrowRight aria-hidden="true" />
                Iniciar sesión
              </Button>
              <a data-slot="landing-hero-link" className="text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" href="#como-funciona">Conocer el proceso</a>
            </div>
          </div>
          <section data-slot="landing-progress">
            <Card>
              <CardHeader>
                <h2 data-slot="landing-progress-title" className="text-sm font-semibold">Así avanza tu protocolo</h2>
                <p data-slot="landing-progress-help" className="text-xs text-muted-foreground">Cuatro etapas, siempre visibles en tu cuenta.</p>
              </CardHeader>
              <CardContent>
                <ol data-slot="landing-journey" className="grid list-none gap-3">
                  {PROCESS_STEPS.map((step, index) => (
                    <li data-slot="landing-journey-step" key={step.title} className="flex items-center gap-3 font-medium">
                      <span data-slot="landing-journey-index" className="inline-grid size-7 shrink-0 place-items-center bg-muted font-mono text-sm tabular-nums">{index + 1}</span>
                      <span>{step.title}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </section>
        </section>

        <section data-slot="landing-section" id="como-funciona" className="scroll-mt-[72px] py-8" aria-labelledby="como-funciona-title">
          <header data-slot="landing-section-header" className="mb-5 flex flex-col gap-3">
            <h2 data-slot="landing-section-title" id="como-funciona-title" className="text-base font-semibold">Cómo funciona</h2>
            <p data-slot="landing-section-lead" className="max-w-[75ch] text-sm leading-relaxed text-muted-foreground">Del registro a la constancia, cada etapa queda a la vista de quien investiga.</p>
          </header>
          <div data-slot="landing-steps" className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
            {PROCESS_STEPS.map((step, index) => (
              <article data-slot="landing-step" key={step.title} className="bg-card p-5">
                <span data-slot="landing-step-number" aria-hidden="true" className="inline-grid size-8 place-items-center bg-muted font-mono text-xs tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                <h3 data-slot="landing-step-title" className="mt-3 mb-2 text-sm font-semibold">{step.title}</h3>
                <p data-slot="landing-step-text" className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <TeamSection id="equipo-oadi" title={STAFF_TITLE} description={STAFF_DESCRIPTION} members={STAFF} />
        <TeamSection id="desarrollo" title={DEVELOPERS_TITLE} description={DEVELOPERS_DESCRIPTION} members={DEVELOPERS} cardMin={300} />
      </main>

      <footer data-slot="landing-footer" className="mt-8 bg-card">
        <div data-slot="landing-footer-inner" className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-5 px-4 py-3">
          <img data-slot="landing-footer-logo" src="/icono-hrl.png" alt="Hospital Regional de Loreto" className="size-11 shrink-0 object-contain" />
          <div data-slot="landing-footer-text" className="grid min-w-0 gap-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">
            <strong data-slot="landing-footer-name" className="font-semibold text-foreground">{SYSTEM_NAME}</strong>
            <span>Hospital Regional de Loreto “Felipe Arriola Iglesias”</span>
            <span>
              Consultas al CIEI: <a data-slot="landing-contact" className="font-medium hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </span>
          </div>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={goToLogin}>
            Iniciar sesión
          </Button>
        </div>
      </footer>
    </div>
  )
}
