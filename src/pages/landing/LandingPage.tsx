import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Grid, Icon, Stack, cx, type IconName } from '@hrl/core-ui'
import { apiAssetUrl } from '@/api/client'
import { listPublicTeam, type PublicTeam, type PublicTeamMember } from '@/api/public-team'
import { useTheme } from '@/lib/theme'
import {
  ABOUT,
  ABOUT_DESCRIPTION,
  ABOUT_TITLE,
  CONTACT_EMAIL,
  DEVELOPERS_DESCRIPTION,
  DEVELOPERS_TITLE,
  DOCUMENT_GROUPS,
  DOCUMENTS_DESCRIPTION,
  DOCUMENTS_TITLE,
  HERO,
  HOSPITAL_NAME,
  PROCESS_DESCRIPTION,
  PROCESS_STEPS,
  STAFF_DESCRIPTION,
  STAFF_GROUPS,
  STAFF_TITLE,
  SYSTEM_NAME,
  type TeamMember,
} from '@/pages/landing/landing-content'

const EMPTY_TEAM: PublicTeam = { OADI: [], CIC: [], CIEI: [], DEVELOPER: [] }

const STEP_ICONS: IconName[] = ['sh-bulletin', 'sh-search', 'sh-shield', 'sh-stamp']

function toTeamMember(member: PublicTeamMember): TeamMember {
  return {
    name: member.name,
    role: member.position,
    detail: member.detail ?? undefined,
    photo: member.photoUrl ? apiAssetUrl(member.photoUrl) : undefined,
  }
}

function visibleMembers(members: PublicTeamMember[] | undefined): TeamMember[] {
  return (members ?? []).filter((member) => member.isVisible).map(toTeamMember)
}

function initialsOf(name: string): string {
  return (
    name
      .replace(/^(dra?|lic|abog|mg|mag)\.?\s+/i, '')
      .replace(/[^\p{L}\s]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase() || 'HRL'
  )
}

function SectionHeading({
  id,
  eyebrow,
  title,
  description,
}: {
  id: string
  eyebrow: string
  title: string
  description?: string
}) {
  return (
    <header className="ex-landing__heading">
      <span className="ex-landing__eyebrow">
        <span className="ex-landing__dot" aria-hidden="true" />
        {eyebrow}
      </span>
      <h2 id={id} className="ex-landing__section-title">
        {title}
      </h2>
      {description && <p className="ex-landing__section-description">{description}</p>}
    </header>
  )
}

function StepNumber({ value, size = 'md' }: { value: number; size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={cx('ex-landing__step-number', size === 'sm' && 'ex-landing__step-number--small')}
    >
      {String(value).padStart(2, '0')}
    </span>
  )
}

function TeamCard({ member }: { member: TeamMember }) {
  const [showDetail, setShowDetail] = useState(false)
  const hasDetail = Boolean(member.detail)

  return (
    <Stack as="article" direction="column" className="ex-landing__team-card">
      <div className="ex-landing__portrait">
        <div className="ex-landing__portrait-stripe" />

        {member.photo ? (
          <img
            src={member.photo}
            alt={`Fotografía de ${member.name}`}
            loading="lazy"
            className="ex-landing__photo"
          />
        ) : (
          <Stack direction="row" className="ex-landing__portrait-fallback">
            <span className="ex-landing__avatar">{initialsOf(member.name)}</span>
          </Stack>
        )}

        {showDetail && hasDetail && (
          <div className="ex-landing__detail">
            <p className="ex-landing__detail-name">{member.name}</p>
            <p className="ex-landing__detail-role">{member.role}</p>
            <p className="ex-landing__detail-copy">{member.detail}</p>
          </div>
        )}
      </div>

      <Stack direction="column" className="ex-landing__member-body">
        {member.role && (
          <span className="ex-landing__member-role">
            {member.role}
          </span>
        )}
        <h4 className="ex-landing__member-name">{member.name}</h4>
        {hasDetail && (
          <Button
            tone="link"
            type="button"
            onClick={() => setShowDetail((visible) => !visible)}
            aria-expanded={showDetail}
            className="ex-landing__profile-toggle"
          >
            {showDetail ? 'Ocultar perfil' : 'Ver perfil'}
            <Icon name="sh-arrow-right" size={16} className={cx('ex-landing__profile-arrow', showDetail && 'ex-landing__profile-arrow--open')} aria-hidden="true" />
          </Button>
        )}
      </Stack>
    </Stack>
  )
}

/** Con pocas personas el carrusel deja huecos: hasta este número se muestran en una fila fija. */
const MAX_STATIC_MEMBERS = 3

function TeamMembers({ id, members }: { id: string; members: TeamMember[] }) {
  if (members.length <= MAX_STATIC_MEMBERS) return <TeamGrid members={members} />
  return <TeamCarousel id={id} members={members} />
}

function TeamGrid({ members }: { members: TeamMember[] }) {
  return (
    <div className="ex-landing__team-grid">
      <Stack as="ul" direction="row" className="ex-landing__team-list">
        {members.map((member, index) => (
          <li key={`${member.name}-${index}`} className="ex-landing__team-item">
            <TeamCard member={member} />
          </li>
        ))}
      </Stack>
    </div>
  )
}

function TeamCarousel({ id, members }: { id: string; members: TeamMember[] }) {
  const [activeIndex, setActiveIndex] = useState(0)
  // La rotación automática se detiene mientras el usuario mira o navega el carrusel.
  const [paused, setPaused] = useState(false)
  const total = members.length

  useEffect(() => {
    if (total <= 1 || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % total)
    }, 5000)

    return () => window.clearInterval(timer)
  }, [total, paused])

  const previous = () => setActiveIndex((current) => (current - 1 + total) % total)
  const next = () => setActiveIndex((current) => (current + 1) % total)

  return (
    <div className="ex-landing__carousel">
      <div
        className="ex-landing__carousel-decoration"
        aria-hidden="true"
      />

      <Stack
        direction="row"
        className="ex-landing__carousel-stage"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div className="ex-landing__carousel-perspective">
          {members.map((member, index) => {
            let offset = index - activeIndex
            if (offset > total / 2) offset -= total
            if (offset < -total / 2) offset += total

            const isCenter = offset === 0
            if (Math.abs(offset) > 1) return null

            return (
              <div
                key={`${id}-member-${index}`}
                // En celular solo se ve la tarjeta central, a casi todo el ancho.
                aria-hidden={!isCenter}
                className={cx('ex-landing__slide', !isCenter && 'ex-landing__slide--neighbor')}
                style={{
                  transform: `translateX(calc(-50% + ${offset * 105}%)) translateY(-50%) scale(${isCenter ? 1 : 0.84}) rotateY(${offset * -14}deg)`,
                  opacity: isCenter ? 1 : 0.7,
                  zIndex: isCenter ? 20 : 10,
                  transition: 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1), opacity 900ms ease',
                }}
              >
                <div className={cx('ex-landing__slide-card', isCenter ? 'ex-landing__slide-card--center' : 'ex-landing__slide-card--neighbor')}>
                  <TeamCard member={member} />
                </div>
              </div>
            )
          })}
        </div>

        {total > 1 && (
          <>
            <Button
              data-slot="button"
              aria-label="Integrante anterior"
              className="ex-landing__carousel-previous"
              onClick={previous}
            >
              <Icon name="sh-arrow-right" size={20} className="ex-landing__previous-icon" />
            </Button>
            <Button
              data-slot="button"
              aria-label="Siguiente integrante"
              className="ex-landing__carousel-next"
              onClick={next}
            >
              <Icon name="sh-arrow-right" size={20} className="ex-landing__icon-medium" />
            </Button>
          </>
        )}
      </Stack>

      {total > 1 && (
        <Stack direction="row" className="ex-landing__carousel-status" aria-live="polite">
          <span className="ex-landing__carousel-current">
            {String(activeIndex + 1).padStart(2, '0')}
          </span>
          <div className="ex-landing__progress-track">
            <div
              className="ex-landing__progress-value"
              style={{ width: `${((activeIndex + 1) / total) * 100}%` }}
            />
          </div>
          <span className="ex-landing__carousel-total">{String(total).padStart(2, '0')}</span>
        </Stack>
      )}
    </div>
  )
}

export function LandingPage() {
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const goToLogin = () => navigate('/login')
  const [team, setTeam] = useState<PublicTeam>(EMPTY_TEAM)
  const [teamStatus, setTeamStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    listPublicTeam()
      .then((data) => {
        if (cancelled) return
        setTeam(data)
        setTeamStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setTeamStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setTheme(theme)
  }, [theme, setTheme])

  const staffGroups = STAFF_GROUPS.map((group) => ({ ...group, members: visibleMembers(team[group.profile]) })).filter(
    (group) => group.members.length > 0,
  )
  const developerMembers = visibleMembers(team.DEVELOPER)

  const navLinks = [
    { href: '#quienes-somos', label: 'Quiénes somos' },
    { href: '#como-funciona', label: 'Cómo funciona' },
    ...(staffGroups.length > 0 ? [{ href: '#equipo', label: 'Equipo' }] : []),
    { href: '#documentos', label: 'Documentos' },
  ]

  return (
    <div className="ex-landing">
      <header className="ex-landing__header">
        <Stack direction="row" className="ex-landing__header-inner">
          <Stack direction="row" className="ex-landing__brand">
            <img src="/icono-hrl.png" alt="Hospital Regional de Loreto" className="ex-landing__logo" />
            <div className="ex-landing__brand-copy">
              <p className="ex-landing__brand-title">HOSPITAL REGIONAL DE LORETO</p>
              <p className="ex-landing__brand-subtitle">OADI · Investigación</p>
            </div>
          </Stack>

          <Stack as="nav" direction="row" className="ex-landing__nav" aria-label="Secciones">
            {navLinks.map((link) => (
              <a key={link.href} className="ex-landing__nav-link" href={link.href}>
                {link.label}
              </a>
            ))}
          </Stack>

          <Button
            data-slot="button"
            size="sm"
            className="ex-landing__login"
            onClick={goToLogin}
          >
            <Icon name="sh-profile" size={16} className="ex-landing__icon-login" aria-hidden="true" />
            Iniciar sesión
          </Button>
        </Stack>
      </header>

      <main className="ex-landing__main">
        {/* Portada */}
        <section className="ex-landing__hero" aria-labelledby="landing-title">
          <div className="ex-landing__hero-decoration-top" aria-hidden="true" />
          <div className="ex-landing__hero-decoration-bottom" aria-hidden="true" />

          <Grid className="ex-landing__hero-grid">
            <Stack direction="column" className="ex-landing__hero-copy">
              <span className="ex-landing__eyebrow">
                <span className="ex-landing__dot" aria-hidden="true" />
                {HERO.eyebrow}
              </span>

              <h1 id="landing-title" className="ex-landing__hero-title">
                {HERO.title}
              </h1>

              <p className="ex-landing__hero-description">{HERO.description}</p>

              <Stack direction="row" className="ex-landing__hero-actions">
                <Button
                  data-slot="button"
                  onClick={goToLogin}
                  className="ex-landing__hero-login"
                >
                  <Icon name="sh-profile" size={16} className="ex-landing__icon-leading" aria-hidden="true" />
                  Iniciar sesión
                  <Icon name="sh-arrow-right" size={16} className="ex-landing__icon-trailing" aria-hidden="true" />
                </Button>
                <a
                  className="ex-landing__discover"
                  href="#como-funciona"
                >
                  Descubre cómo funciona
                  <Icon name="sh-arrow-right" size={16} className="ex-landing__icon-small" aria-hidden="true" />
                </a>
              </Stack>
            </Stack>

            <div className="ex-landing__journey-wrap">
              <div className="ex-landing__journey">
                <p className="ex-landing__journey-eyebrow">Tu investigación en 4 pasos</p>
                <h2 className="ex-landing__journey-title">Así avanza tu protocolo</h2>

                <ol className="ex-landing__journey-list">
                  {PROCESS_STEPS.map((step, index) => (
                    <Stack as="li" direction="row" key={step.title} className="ex-landing__journey-item">
                      <StepNumber value={index + 1} size="sm" />
                      <p className="ex-landing__journey-label">{step.title}</p>
                    </Stack>
                  ))}
                </ol>
              </div>
            </div>
          </Grid>
        </section>

        {/* Quiénes somos */}
        <section id="quienes-somos" className="ex-landing__about" aria-labelledby="quienes-somos-title">
          <SectionHeading id="quienes-somos-title" eyebrow="OADI · Hospital Regional de Loreto" title={ABOUT_TITLE} description={ABOUT_DESCRIPTION} />

          <Grid className="ex-landing__about-grid">
            {ABOUT.map((entry) => (
              <Stack as="article" direction="column" key={entry.badge} className="ex-landing__about-card">
                <Stack direction="row" className="ex-landing__about-heading">
                  <span className="ex-landing__about-badge">{entry.badge}</span>
                  <h3 className="ex-landing__about-title">{entry.title}</h3>
                </Stack>
                {entry.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 32)} className="ex-landing__about-copy">
                    {paragraph}
                  </p>
                ))}
              </Stack>
            ))}
          </Grid>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="ex-landing__section" aria-labelledby="como-funciona-title">
          <SectionHeading id="como-funciona-title" eyebrow="Ventanilla virtual" title="Cómo funciona" description={PROCESS_DESCRIPTION} />

          <Grid as="ol" className="ex-landing__steps">
            {PROCESS_STEPS.map((step, index) => {
              const StepIcon = STEP_ICONS[index % STEP_ICONS.length]
              return (
                <Stack
                  as="li"
                  direction="column"
                  key={step.title}
                  className="ex-landing__step-card"
                >
                  <Stack direction="row" className="ex-landing__step-heading">
                    <StepNumber value={index + 1} />
                    <div className="ex-landing__step-icon">
                      <Icon name={StepIcon} size={24} className="ex-landing__icon-large" aria-hidden="true" />
                    </div>
                  </Stack>
                  <p className="ex-landing__step-eyebrow">Etapa {index + 1} de 4</p>
                  <h3 className="ex-landing__step-title">{step.title}</h3>
                  <p className="ex-landing__step-copy">{step.description}</p>
                  <div className="ex-landing__step-bottom">
                    <div className="ex-landing__step-bar" />
                  </div>
                </Stack>
              )
            })}
          </Grid>
        </section>

        {teamStatus === 'loading' && (
          <p className="ex-landing__team-status" role="status">
            Cargando los equipos…
          </p>
        )}
        {teamStatus === 'error' && (
          <p className="ex-landing__team-status" role="status">
            No se pudo cargar el equipo. El resto de la página sigue disponible.
          </p>
        )}

        {/* Equipo responsable: OADI, CIC y CIEI */}
        {staffGroups.length > 0 && (
          <section id="equipo" className="ex-landing__section" aria-labelledby="equipo-title">
            <SectionHeading id="equipo-title" eyebrow="Hospital Regional de Loreto" title={STAFF_TITLE} description={STAFF_DESCRIPTION} />

            <div className="ex-landing__staff-groups">
              {staffGroups.map((group) => (
                <div key={group.id} id={group.id} className="ex-landing__anchor" role="group" aria-labelledby={`${group.id}-title`}>
                  <Stack direction="column" className="ex-landing__group-heading">
                    <h3 id={`${group.id}-title`} className="ex-landing__group-title">
                      {group.title}
                    </h3>
                    <p className="ex-landing__group-description">{group.description}</p>
                  </Stack>
                  <TeamMembers id={group.id} members={group.members} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Documentos y constancias */}
        <section id="documentos" className="ex-landing__section" aria-labelledby="documentos-title">
          <SectionHeading id="documentos-title" eyebrow="Materiales descargables" title={DOCUMENTS_TITLE} description={DOCUMENTS_DESCRIPTION} />

          <Grid className="ex-landing__documents">
            {DOCUMENT_GROUPS.map((group) => (
              <article key={group.title} className="ex-landing__document-card">
                <h3 className="ex-landing__document-heading">{group.title}</h3>
                <ul className="ex-landing__document-list">
                  {group.documents.map((document) => (
                    <Stack as="li" direction="row" key={document.file} className="ex-landing__document-row">
                      <span className="ex-landing__document-icon">
                        <Icon name="sh-doc" size={20} className="ex-landing__icon-medium" aria-hidden="true" />
                      </span>
                      <div className="ex-landing__document-body">
                        <p className="ex-landing__document-title">{document.title}</p>
                        <p className="ex-landing__document-reference">{document.reference}</p>
                      </div>
                      <a
                        href={document.file}
                        download
                        className="ex-landing__download"
                        aria-label={`Descargar ${document.title} (PDF)`}
                      >
                        <Icon name="sh-export" size={16} className="ex-landing__icon-small" aria-hidden="true" />
                        <span className="ex-landing__pdf-label">PDF</span>
                      </a>
                    </Stack>
                  ))}
                </ul>
              </article>
            ))}
          </Grid>
        </section>

        {/* Equipo de desarrollo */}
        {developerMembers.length > 0 && (
          <section id="desarrollo" className="ex-landing__section" aria-labelledby="desarrollo-title">
            <SectionHeading id="desarrollo-title" eyebrow="Ventanilla virtual" title={DEVELOPERS_TITLE} description={DEVELOPERS_DESCRIPTION} />
            <TeamMembers id="desarrollo" members={developerMembers} />
          </section>
        )}
      </main>

      <footer className="ex-landing__footer">
        <Stack direction="column" className="ex-landing__footer-inner">
          <Stack direction="row" className="ex-landing__footer-brand">
            <span className="ex-landing__footer-logo">
              <img src="/icono-hrl.png" alt="Hospital Regional de Loreto" className="ex-landing__footer-image" />
            </span>
            <div>
              <p className="ex-landing__footer-title">{SYSTEM_NAME}</p>
              <p className="ex-landing__footer-hospital">{HOSPITAL_NAME}</p>
            </div>
          </Stack>

          <div className="ex-landing__contact">
            <p className="ex-landing__contact-title">Contacto institucional · CIEI-HRL</p>
            <a className="ex-landing__email" href={`mailto:${CONTACT_EMAIL}`}>
              <Icon name="sh-inbox" size={16} className="ex-landing__icon-small" aria-hidden="true" />
              {CONTACT_EMAIL}
            </a>
          </div>

          <Button
            data-slot="button"
            className="ex-landing__footer-login"
            onClick={goToLogin}
          >
            Iniciar sesión
            <Icon name="sh-arrow-right" size={16} className="ex-landing__icon-trailing" aria-hidden="true" />
          </Button>
        </Stack>
        <div className="ex-landing__copyright">Hospital Regional de Loreto · OADI · Unidad de Investigación · Desarrollado por el grupo Thunders, practicantes del hospital</div>
      </footer>
    </div>
  )
}
