import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ClipboardList,
  Download,
  FileCheck,
  FileText,
  Mail,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react'
import { apiAssetUrl } from '@/api/client'
import { listPublicTeam, type PublicTeam, type PublicTeamMember } from '@/api/public-team'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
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

// Paleta tomada de la difusión institucional de la ventanilla: verdes vivos con acento lima sobre fondo claro.
// forest #0E4D2B (títulos) · primary #1E8B3E (acciones y números) · lime #9BCB3C (acentos) · mint #F3FAEE (fondo)

const EMPTY_TEAM: PublicTeam = { OADI: [], CIC: [], CIEI: [], DEVELOPER: [] }

const STEP_ICONS = [ClipboardList, Search, ShieldCheck, FileCheck]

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
    <header className="mx-auto mb-10 max-w-3xl text-center">
      <span className="inline-flex items-center gap-2 rounded-full bg-[#E3F2DA] px-4 py-1.5 text-xs font-extrabold tracking-[0.14em] text-[#1E8B3E] uppercase">
        <span className="size-2 rounded-full bg-[#9BCB3C]" aria-hidden="true" />
        {eyebrow}
      </span>
      <h2 id={id} className="mt-4 text-3xl font-extrabold tracking-tight text-[#0E4D2B] sm:text-4xl">
        {title}
      </h2>
      {description && <p className="mt-3 text-base leading-7 text-[#3F5A48]">{description}</p>}
    </header>
  )
}

function StepNumber({ value, size = 'md' }: { value: number; size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-[#1E8B3E] font-extrabold text-white shadow-[0_6px_16px_rgba(30,139,62,0.35)] ring-4 ring-[#E3F2DA] tabular-nums ${
        size === 'sm' ? 'size-9 text-sm' : 'size-12 text-lg'
      }`}
    >
      {String(value).padStart(2, '0')}
    </span>
  )
}

function TeamCard({ member }: { member: TeamMember }) {
  const [showDetail, setShowDetail] = useState(false)
  const hasDetail = Boolean(member.detail)

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#CFE6C3] bg-white shadow-[0_12px_32px_rgba(14,77,43,0.12)]">
      <div className="relative h-[270px] shrink-0 overflow-hidden bg-gradient-to-b from-[#F3FAEE] to-[#E3F2DA] sm:h-[290px]">
        <div className="absolute left-0 top-0 z-10 h-1.5 w-full bg-gradient-to-r from-[#0E4D2B] via-[#1E8B3E] to-[#9BCB3C]" />

        {member.photo ? (
          <img
            src={member.photo}
            alt={`Fotografía de ${member.name}`}
            loading="lazy"
            className="size-full object-cover object-top"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Avatar size="lg" className="size-28 rounded-full border-[5px] border-white shadow-xl">
              <AvatarFallback className="rounded-full bg-[#1E8B3E] text-3xl font-extrabold text-white">
                {initialsOf(member.name)}
              </AvatarFallback>
            </Avatar>
          </div>
        )}

        {showDetail && hasDetail && (
          <div className="absolute inset-0 z-20 overflow-y-auto bg-[#0E4D2B]/95 p-5 text-left text-white">
            <p className="text-base font-extrabold leading-snug">{member.name}</p>
            <p className="mt-1 text-sm font-bold text-[#C8E89A]">{member.role}</p>
            <p className="mt-3 whitespace-pre-line text-justify text-sm leading-relaxed hyphens-auto text-white/90">{member.detail}</p>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center px-4 py-5 text-center">
        {member.role && (
          <span className="max-w-full rounded-full bg-[#E3F2DA] px-3 py-1 text-xs font-extrabold tracking-wide text-[#1E6F33]">
            {member.role}
          </span>
        )}
        <h4 className="mt-3 w-full break-words text-lg font-extrabold leading-snug text-[#0E4D2B]">{member.name}</h4>
        {hasDetail && (
          <button
            type="button"
            onClick={() => setShowDetail((visible) => !visible)}
            aria-expanded={showDetail}
            className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-bold text-[#1E8B3E] underline-offset-4 hover:underline focus-visible:underline"
          >
            {showDetail ? 'Ocultar perfil' : 'Ver perfil'}
            <ArrowRight className={`size-4 transition-transform ${showDetail ? '-rotate-90' : 'rotate-90'}`} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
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
    <div className="rounded-[2rem] border border-[#CFE6C3] bg-gradient-to-br from-[#E3F2DA] via-[#F3FAEE] to-[#E3F2DA] p-5 sm:p-8">
      <ul className="flex flex-wrap justify-center gap-6">
        {members.map((member, index) => (
          <li key={`${member.name}-${index}`} className="h-[470px] w-full max-w-[340px]">
            <TeamCard member={member} />
          </li>
        ))}
      </ul>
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
    <div className="relative overflow-hidden rounded-[2rem] border border-[#CFE6C3] bg-gradient-to-br from-[#E3F2DA] via-[#F3FAEE] to-[#E3F2DA] px-4 py-3 sm:px-6 lg:px-8">
      <div
        className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full border-[45px] border-[#9BCB3C]/15"
        aria-hidden="true"
      />

      <div
        className="relative mx-auto flex h-[500px] w-full max-w-5xl items-center justify-center overflow-hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div className="absolute inset-0 [perspective:1400px]">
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
                className={`absolute left-1/2 top-1/2 h-[470px] w-[82%] sm:w-[46%] lg:w-[30%] ${
                  isCenter ? '' : 'hidden sm:block'
                }`}
                style={{
                  transform: `translateX(calc(-50% + ${offset * 105}%)) translateY(-50%) scale(${isCenter ? 1 : 0.84}) rotateY(${offset * -14}deg)`,
                  opacity: isCenter ? 1 : 0.7,
                  zIndex: isCenter ? 20 : 10,
                  transition: 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1), opacity 900ms ease',
                }}
              >
                <div className={`h-full rounded-3xl ${isCenter ? 'ring-2 ring-[#1E8B3E]' : 'pointer-events-none'}`}>
                  <TeamCard member={member} />
                </div>
              </div>
            )
          })}
        </div>

        {total > 1 && (
          <>
            <Button
              variant="outline"
              size="icon"
              aria-label="Integrante anterior"
              className="absolute left-0 top-1/2 z-30 size-11 -translate-y-1/2 rounded-full border-[#1E8B3E]/30 bg-white text-[#1E8B3E] shadow-lg hover:bg-[#1E8B3E] hover:text-white sm:left-2"
              onClick={previous}
            >
              <ArrowRight className="size-5 rotate-180" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Siguiente integrante"
              className="absolute right-0 top-1/2 z-30 size-11 -translate-y-1/2 rounded-full border-[#1E8B3E]/30 bg-white text-[#1E8B3E] shadow-lg hover:bg-[#1E8B3E] hover:text-white sm:right-2"
              onClick={next}
            >
              <ArrowRight className="size-5" />
            </Button>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="relative mb-2 flex items-center justify-center gap-3" aria-live="polite">
          <span className="text-sm font-extrabold tabular-nums text-[#1E8B3E]">
            {String(activeIndex + 1).padStart(2, '0')}
          </span>
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#1E8B3E]/15">
            <div
              className="h-full rounded-full bg-[#1E8B3E] transition-all duration-700"
              style={{ width: `${((activeIndex + 1) / total) * 100}%` }}
            />
          </div>
          <span className="text-sm font-bold tabular-nums text-[#1E8B3E]/70">{String(total).padStart(2, '0')}</span>
        </div>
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
    <div className="min-h-dvh bg-[#F3FAEE] font-landing text-[#0E4D2B] antialiased">
      <header className="sticky top-0 z-40 border-b border-[#CFE6C3] bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <img src="/icono-hrl.png" alt="Hospital Regional de Loreto" className="size-11 shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-wide text-[#0E4D2B]">HOSPITAL REGIONAL DE LORETO</p>
              <p className="text-xs font-semibold text-[#1E8B3E]">OADI · Investigación</p>
            </div>
          </div>

          <nav className="ml-auto hidden items-center gap-6 text-[15px] font-bold text-[#3F5A48] lg:flex" aria-label="Secciones">
            {navLinks.map((link) => (
              <a key={link.href} className="transition-colors hover:text-[#1E8B3E]" href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <Button
            size="sm"
            className="ml-auto h-10 rounded-full bg-[#1E8B3E] px-5 text-sm font-bold text-white shadow-md shadow-[#1E8B3E]/25 hover:bg-[#166A2F] lg:ml-0"
            onClick={goToLogin}
          >
            <User className="mr-1 size-4" aria-hidden="true" />
            Iniciar sesión
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Portada */}
        <section className="relative isolate mt-6 overflow-hidden rounded-[2rem] bg-white shadow-[0_10px_40px_rgba(14,77,43,0.08)]" aria-labelledby="landing-title">
          <div className="pointer-events-none absolute -right-24 -top-28 -z-10 size-96 rounded-full bg-[#E3F2DA]" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 -z-10 size-72 rounded-full bg-[#9BCB3C]/15" aria-hidden="true" />

          <div className="grid items-center gap-10 px-6 py-10 sm:px-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-14 lg:py-14">
            <div className="flex flex-col items-start">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#E3F2DA] px-4 py-1.5 text-xs font-extrabold tracking-[0.14em] text-[#1E8B3E] uppercase">
                <span className="size-2 rounded-full bg-[#9BCB3C]" aria-hidden="true" />
                {HERO.eyebrow}
              </span>

              <h1 id="landing-title" className="mt-6 max-w-2xl text-4xl leading-[1.1] font-black tracking-tight text-[#0E4D2B] sm:text-5xl">
                {HERO.title}
              </h1>

              <p className="mt-5 max-w-xl text-lg leading-8 text-[#3F5A48]">{HERO.description}</p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button
                  onClick={goToLogin}
                  className="h-12 rounded-full bg-[#1E8B3E] px-7 text-base font-bold text-white shadow-lg shadow-[#1E8B3E]/25 hover:bg-[#166A2F]"
                >
                  <User className="mr-2 size-4" aria-hidden="true" />
                  Iniciar sesión
                  <ArrowRight className="ml-2 size-4" aria-hidden="true" />
                </Button>
                <a
                  className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-[#9BCB3C] px-6 text-base font-bold text-[#0E4D2B] transition-colors hover:bg-[#E3F2DA]"
                  href="#como-funciona"
                >
                  Descubre cómo funciona
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div className="relative rounded-[1.7rem] border border-[#CFE6C3] bg-[#F3FAEE] p-6 sm:p-7">
                <p className="text-xs font-extrabold tracking-[0.14em] text-[#1E8B3E] uppercase">Tu investigación en 4 pasos</p>
                <h2 className="mt-1 text-2xl font-extrabold text-[#0E4D2B]">Así avanza tu protocolo</h2>

                <ol className="mt-5 space-y-3">
                  {PROCESS_STEPS.map((step, index) => (
                    <li key={step.title} className="flex items-center gap-4 rounded-2xl border border-[#CFE6C3] bg-white p-3">
                      <StepNumber value={index + 1} size="sm" />
                      <p className="text-base font-bold text-[#0E4D2B]">{step.title}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* Quiénes somos */}
        <section id="quienes-somos" className="scroll-mt-24 py-16 sm:py-20" aria-labelledby="quienes-somos-title">
          <SectionHeading id="quienes-somos-title" eyebrow="OADI · Hospital Regional de Loreto" title={ABOUT_TITLE} description={ABOUT_DESCRIPTION} />

          <div className="grid gap-5 md:grid-cols-2">
            {ABOUT.map((entry) => (
              <article key={entry.badge} className="flex flex-col rounded-3xl border border-[#CFE6C3] bg-white p-6 shadow-[0_5px_24px_rgba(14,77,43,0.06)] sm:p-7">
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-[#1E8B3E] px-3 py-1 text-xs font-extrabold tracking-wide text-white">{entry.badge}</span>
                  <h3 className="text-xl font-extrabold leading-snug text-[#0E4D2B]">{entry.title}</h3>
                </div>
                {entry.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 32)} className="mt-4 text-justify text-base leading-7 hyphens-auto text-[#3F5A48]">
                    {paragraph}
                  </p>
                ))}
              </article>
            ))}
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="scroll-mt-24 pb-16 sm:pb-20" aria-labelledby="como-funciona-title">
          <SectionHeading id="como-funciona-title" eyebrow="Ventanilla virtual" title="Cómo funciona" description={PROCESS_DESCRIPTION} />

          <ol className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {PROCESS_STEPS.map((step, index) => {
              const StepIcon = STEP_ICONS[index % STEP_ICONS.length]
              return (
                <li
                  key={step.title}
                  className="group relative flex h-full flex-col rounded-3xl border border-[#CFE6C3] bg-white p-6 shadow-[0_5px_24px_rgba(14,77,43,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[#9BCB3C] hover:shadow-[0_16px_35px_rgba(14,77,43,0.12)]"
                >
                  <div className="flex items-center justify-between">
                    <StepNumber value={index + 1} />
                    <div className="grid size-12 place-items-center rounded-2xl bg-[#E3F2DA] text-[#1E8B3E]">
                      <StepIcon className="size-6" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="mt-5 text-xs font-extrabold tracking-[0.12em] text-[#1E8B3E] uppercase">Etapa {index + 1} de 4</p>
                  <h3 className="mt-1 text-xl font-extrabold leading-snug text-[#0E4D2B]">{step.title}</h3>
                  <p className="mt-3 text-justify text-base leading-7 hyphens-auto text-[#3F5A48]">{step.description}</p>
                  <div className="mt-auto pt-6">
                    <div className="h-1.5 w-12 rounded-full bg-[#9BCB3C] transition-all group-hover:w-full group-hover:bg-[#1E8B3E]" />
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        {teamStatus === 'loading' && (
          <p className="pb-10 text-center text-base text-[#3F5A48]" role="status">
            Cargando los equipos…
          </p>
        )}
        {teamStatus === 'error' && (
          <p className="pb-10 text-center text-base text-[#3F5A48]" role="status">
            No se pudo cargar el equipo. El resto de la página sigue disponible.
          </p>
        )}

        {/* Equipo responsable: OADI, CIC y CIEI */}
        {staffGroups.length > 0 && (
          <section id="equipo" className="scroll-mt-24 pb-16 sm:pb-20" aria-labelledby="equipo-title">
            <SectionHeading id="equipo-title" eyebrow="Hospital Regional de Loreto" title={STAFF_TITLE} description={STAFF_DESCRIPTION} />

            <div className="space-y-14">
              {staffGroups.map((group) => (
                <div key={group.id} id={group.id} className="scroll-mt-24" role="group" aria-labelledby={`${group.id}-title`}>
                  <div className="mb-5 flex flex-col gap-1 border-l-4 border-[#9BCB3C] pl-4">
                    <h3 id={`${group.id}-title`} className="text-2xl font-extrabold text-[#0E4D2B]">
                      {group.title}
                    </h3>
                    <p className="text-base text-[#3F5A48]">{group.description}</p>
                  </div>
                  <TeamMembers id={group.id} members={group.members} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Documentos y constancias */}
        <section id="documentos" className="scroll-mt-24 pb-16 sm:pb-20" aria-labelledby="documentos-title">
          <SectionHeading id="documentos-title" eyebrow="Materiales descargables" title={DOCUMENTS_TITLE} description={DOCUMENTS_DESCRIPTION} />

          <div className="grid gap-6 lg:grid-cols-2">
            {DOCUMENT_GROUPS.map((group) => (
              <article key={group.title} className="rounded-3xl border border-[#CFE6C3] bg-white p-5 shadow-[0_5px_24px_rgba(14,77,43,0.06)] sm:p-6">
                <h3 className="text-xl font-extrabold text-[#0E4D2B]">{group.title}</h3>
                <ul className="mt-4 divide-y divide-[#E3F2DA]">
                  {group.documents.map((document) => (
                    <li key={document.file} className="flex items-start gap-3 py-3.5">
                      <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-[#E3F2DA] text-[#1E8B3E]">
                        <FileText className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-bold leading-snug text-[#0E4D2B]">{document.title}</p>
                        <p className="mt-0.5 text-sm leading-6 text-[#3F5A48]">{document.reference}</p>
                      </div>
                      <a
                        href={document.file}
                        download
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1E8B3E] px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#166A2F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E8B3E]"
                        aria-label={`Descargar ${document.title} (PDF)`}
                      >
                        <Download className="size-4" aria-hidden="true" />
                        <span className="hidden sm:inline">PDF</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* Equipo de desarrollo */}
        {developerMembers.length > 0 && (
          <section id="desarrollo" className="scroll-mt-24 pb-16 sm:pb-20" aria-labelledby="desarrollo-title">
            <SectionHeading id="desarrollo-title" eyebrow="Ventanilla virtual" title={DEVELOPERS_TITLE} description={DEVELOPERS_DESCRIPTION} />
            <TeamMembers id="desarrollo" members={developerMembers} />
          </section>
        )}
      </main>

      <footer className="border-t border-[#CFE6C3] bg-[#0E4D2B] text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white">
              <img src="/icono-hrl.png" alt="Hospital Regional de Loreto" className="size-11 object-contain" />
            </span>
            <div>
              <p className="text-base font-extrabold">{SYSTEM_NAME}</p>
              <p className="mt-1 text-sm text-white/75">{HOSPITAL_NAME}</p>
            </div>
          </div>

          <div className="md:ml-auto md:text-right">
            <p className="text-sm font-semibold text-[#C8E89A]">Contacto institucional · CIEI-HRL</p>
            <a className="mt-1 inline-flex items-center gap-2 text-base font-bold text-white hover:underline" href={`mailto:${CONTACT_EMAIL}`}>
              <Mail className="size-4" aria-hidden="true" />
              {CONTACT_EMAIL}
            </a>
          </div>

          <Button
            variant="outline"
            className="h-11 rounded-full border-[#9BCB3C] bg-transparent px-5 font-bold text-white hover:bg-[#9BCB3C] hover:text-[#0E4D2B] md:ml-4"
            onClick={goToLogin}
          >
            Iniciar sesión
            <ArrowRight className="ml-2 size-4" aria-hidden="true" />
          </Button>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">Hospital Regional de Loreto · OADI · Unidad de Investigación · Desarrollado por el grupo Thunders, practicantes del hospital</div>
      </footer>
    </div>
  )
}
