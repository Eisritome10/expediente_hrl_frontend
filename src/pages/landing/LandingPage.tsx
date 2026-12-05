import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, User, ClipboardList, Search, ShieldCheck, FileCheck } from 'lucide-react'
import { apiAssetUrl } from '@/api/client'
import { listPublicTeam, type PublicTeam, type PublicTeamMember } from '@/api/public-team'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/lib/theme'
import {
  CONTACT_EMAIL,
  DEVELOPERS_DESCRIPTION,
  DEVELOPERS_TITLE,
  HERO,
  PROCESS_STEPS,
  STAFF_DESCRIPTION,
  STAFF_TITLE,
  SYSTEM_NAME,
  type TeamMember,
} from '@/pages/landing/landing-content'

const EMPTY_TEAM: PublicTeam = { OADI: [], DEVELOPER: [] }

function toTeamMember(member: PublicTeamMember): TeamMember {
  return {
    name: member.name,
    role: member.position,
    detail: member.detail ?? undefined,
    photo: member.photoUrl ? apiAssetUrl(member.photoUrl) : undefined,
  }
}

function TeamCard({ member }: { member: TeamMember }) {
  const [showDescription, setShowDescription] = useState(false)

  const initials = member.name
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase() || 'HRL'

  const role = member.role.toLowerCase()
  const roleStyle = role.includes('cic')
    ? 'bg-blue-50 text-blue-700 ring-blue-200'
    : role.includes('ciei')
      ? 'bg-yellow-50 text-yellow-800 ring-yellow-200'
      : 'bg-emerald-50 text-emerald-800 ring-emerald-200'

  const detail = member.detail?.toLowerCase().includes('pendientes de confirmar')
    ? ''
    : member.detail

  return (
    <article className="group flex h-full min-h-[390px] flex-col overflow-hidden rounded-3xl border border-emerald-900/15 bg-[#E2EEE4] p-3 shadow-[0_12px_35px_rgba(0,70,35,0.14)] sm:min-h-[430px] sm:p-4">
      <div className="relative h-[250px] shrink-0 overflow-hidden rounded-2xl border border-emerald-900/10 bg-gradient-to-br from-[#E6F2E9] via-[#D4E9DA] to-[#B8D9C2] sm:h-[280px]">
        <div className="absolute left-0 top-0 z-10 h-1.5 w-full bg-gradient-to-r from-[#174A35] via-[#286447] to-[#64A879]" />

        <button
          type="button"
          onClick={() => setShowDescription((visible) => !visible)}
          aria-label={`Ver información de ${member.name || 'integrante'}`}
          aria-expanded={showDescription}
          className="absolute inset-0 z-20 flex size-full items-center justify-center"
        >
          {member.photo ? (
            <img
              src={member.photo}
              alt={`Fotografía de ${member.name}`}
              loading="lazy"
              className="w-full h-full object-contain object-center transition-transform duration-700"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="absolute -right-8 -top-8 size-36 rounded-full border-[20px] border-white/20" />
              <div className="absolute -bottom-12 -left-8 size-40 rounded-full bg-white/20" />
              <Avatar size="lg" className="relative size-24 rounded-full border-[5px] border-white shadow-xl sm:size-28">
                <AvatarFallback className="rounded-full bg-[#286447] text-2xl font-bold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </div>
          )}

          {showDescription && (
            <div className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto bg-[#123D2B]/95 p-5 text-center text-white">
              <span className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-emerald-200">
                Información del integrante
              </span>
              {member.name && (
                <span className="text-lg font-extrabold leading-snug sm:text-xl">
                  {member.name}
                </span>
              )}
              {member.role && (
                <span className="mt-3 text-sm font-semibold text-emerald-100">
                  {member.role}
                </span>
              )}
              {detail && (
                <span className="mt-2 text-sm leading-relaxed text-white/85">
                  {detail}
                </span>
              )}
              <span className="mt-4 rounded-full border border-white/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider">
                Clic para cerrar
              </span>
            </div>
          )}
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-2 py-5 text-center">
        {member.role && (
          <span className={`mb-3 max-w-full rounded-full px-4 py-2 text-[10px] font-bold uppercase leading-relaxed tracking-[0.10em] ring-1 sm:text-xs ${roleStyle}`}>
            {member.role}
          </span>
        )}

        {member.name && (
          <h3 className="w-full break-words text-lg font-extrabold leading-snug text-[#173B2A] sm:text-xl">
            {member.name}
          </h3>
        )}

        {detail && (
          <p className="mt-3 max-w-full break-words text-sm font-medium leading-relaxed text-slate-600">
            {detail}
          </p>
        )}
      </div>
    </article>
  )
}
function TeamSection({
  id,
  title,
  description,
  members,
}: {
  id: string
  title: string
  description: string
  members: TeamMember[]
}) {
  const [activeIndex, setActiveIndex] = useState(0)
  // La rotación automática se detiene mientras el usuario mira o navega el carrusel.
  const [paused, setPaused] = useState(false)

  const allMembers = members

  const total = allMembers.length

  useEffect(() => {
    if (total <= 1 || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % total)
    }, 5000)

    return () => window.clearInterval(timer)
  }, [total, paused])

  const previous = () => {
    setActiveIndex((current) => (current - 1 + total) % total)
  }

  const next = () => {
    setActiveIndex((current) => (current + 1) % total)
  }

  return (
    <section
      id={id}
      className="scroll-mt-[72px] border-t border-emerald-900/10 py-14 sm:py-16"
      aria-labelledby={`${id}-title`}
    >
      <header className="relative z-10 mb-7 px-2 text-center sm:mb-9">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#286447]/15 bg-[#F0F6EF]/80 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#286447]">
            <span className="size-2 rounded-full bg-[#286447]" />
            Hospital Regional de Loreto
          </span>

          <h2
            id={`${id}-title`}
            className="mt-2 text-3xl font-extrabold tracking-tight text-[#173B2A] sm:text-4xl lg:text-5xl"
          >
            {title}
          </h2>

          <p className="mx-auto mt-2 max-w-3xl text-sm leading-6 text-[#365746] sm:text-base">
            {description}
          </p>
        </header>
      <div className="relative overflow-hidden rounded-3xl border border-[#286447]/15 bg-gradient-to-br from-[#C5DCCB] via-[#D5E6D9] to-[#C5DCCB] px-4 py-2 sm:px-6 sm:py-3 lg:px-8 lg:py-4">
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full border-[45px] border-[#286447]/[0.06]" />

        

        {total > 0 && (
          <>
            <div
              className="relative mx-auto flex h-[480px] w-full max-w-5xl items-center justify-center overflow-hidden sm:h-[500px]"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
            >
              <div className="absolute inset-0 [perspective:1400px]">
                {allMembers.map((member, index) => {
                  let offset = index - activeIndex

                  if (offset > total / 2) offset -= total
                  if (offset < -total / 2) offset += total

                  const isCenter = offset === 0
                  const isVisible = Math.abs(offset) <= 1

                  if (!isVisible) return null

                  return (
                    <div
                      key={`${id}-member-${index}`}
                      // En celular solo se ve la tarjeta central, a casi todo el ancho.
                      className={`absolute left-1/2 top-1/2 w-[82%] sm:w-[46%] lg:w-[29%] ${
                        isCenter ? 'pointer-events-auto' : 'pointer-events-auto hidden sm:block'
                      }`}
                      style={{
                        transform: `translateX(calc(-50% + ${offset * 105}%)) translateY(-50%) scale(${isCenter ? 1 : 0.82}) rotateY(${offset * -16}deg)`,
                        opacity: isCenter ? 1 : 0.72,
                        zIndex: isCenter ? 20 : 10,
                        filter: isCenter ? 'none' : 'saturate(0.78)',
                        transition: 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1), opacity 900ms ease, filter 900ms ease',
                      }}
                    >
                      <div className={`overflow-hidden rounded-2xl ${
                        isCenter
                          ? 'ring-2 ring-[#286447] shadow-[0_25px_60px_rgba(23,59,42,0.25)]'
                          : 'shadow-[0_14px_35px_rgba(23,59,42,0.15)]'
                      }`}>
                        <TeamCard member={member} />
                      </div>
                    </div>
                  )
                })}
              </div>

              <Button
                variant="outline"
                size="icon"
                aria-label="Integrante anterior"
                className="absolute left-0 top-1/2 z-30 size-10 -translate-y-1/2 rounded-full border-[#286447]/25 bg-[#F0F6EF] text-[#286447] shadow-lg hover:bg-[#286447] hover:text-white sm:left-2 sm:size-12"
                onClick={previous}
              >
                <ArrowRight className="size-5 rotate-180" />
              </Button>

              <Button
                variant="outline"
                size="icon"
                aria-label="Siguiente integrante"
                className="absolute right-0 top-1/2 z-30 size-10 -translate-y-1/2 rounded-full border-[#286447]/25 bg-[#F0F6EF] text-[#286447] shadow-lg hover:bg-[#286447] hover:text-white sm:right-2 sm:size-12"
                onClick={next}
              >
                <ArrowRight className="size-5" />
              </Button>
            </div>

            <div className="relative mt-5 flex items-center justify-center gap-3">
              <span className="text-xs font-bold tabular-nums text-[#286447]">
                {String(activeIndex + 1).padStart(2, '0')}
              </span>

              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#286447]/15">
                <div
                  className="h-full rounded-full bg-[#286447] transition-all duration-700"
                  style={{ width: `${((activeIndex + 1) / total) * 100}%` }}
                />
              </div>

              <span className="text-xs font-semibold tabular-nums text-[#286447]/70">
                {String(total).padStart(2, '0')}
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
export function LandingPage() {
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const goToLogin = () => navigate('/login')
  const [team, setTeam] = useState<PublicTeam>(EMPTY_TEAM)
  const [teamStatus, setTeamStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  const stepIcons = [ClipboardList, Search, ShieldCheck, FileCheck]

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

  const staffMembers = team.OADI.filter((member) => member.isVisible).map(toTeamMember)
  const developerMembers = team.DEVELOPER.filter((member) => member.isVisible).map(toTeamMember)

  useEffect(() => {
    setTheme(theme)
  }, [theme, setTheme])

  return (
    <div className="min-h-dvh bg-[#D5E6D9] font-sans text-[#183B2A]">
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-[#E2EEE4]/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/icono-hrl.png"
              alt="Hospital Regional de Loreto"
              className="size-11 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold tracking-wide text-[#075C32] sm:text-sm">
                HOSPITAL REGIONAL DE LORETO
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                OADI · Investigación
              </p>
            </div>
          </div>

          <nav
            className="ml-auto hidden items-center gap-7 text-sm font-semibold text-slate-600 lg:flex"
            aria-label="Secciones"
          >
            <a className="transition-colors hover:text-[#286447]" href="#como-funciona">
              Cómo funciona
            </a>
            {staffMembers.length > 0 && (
              <a className="transition-colors hover:text-[#286447]" href="#equipo-oadi">
                {STAFF_TITLE}
              </a>
            )}
            {developerMembers.length > 0 && (
              <a className="transition-colors hover:text-[#286447]" href="#desarrollo">
                {DEVELOPERS_TITLE}
              </a>
            )}
          </nav>

          <Button
            size="sm"
            className="rounded-full bg-[#286447] px-4 font-semibold text-white shadow-md shadow-emerald-900/15 hover:bg-[#174A35]"
            onClick={goToLogin}
          >
            <User className="mr-1 size-4" aria-hidden="true" />
            Iniciar sesión
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <section
          className="relative isolate overflow-hidden pt-0 pb-4 sm:py-12 lg:py-16"
          aria-labelledby="landing-title"
        >
          <div className="absolute inset-0 -z-10 rounded-[2rem] bg-gradient-to-br from-[#C5DCCB] via-[#D5E6D9] to-[#C5DCCB]" />
          <div className="pointer-events-none absolute -right-24 -top-28 -z-10 size-96 rounded-full border-[55px] border-white/[0.06]" />
          <div className="pointer-events-none absolute -bottom-36 left-[35%] -z-10 size-80 rounded-full bg-[#E2EEE4]/[0.05] blur-2xl" />

          <div className="grid items-center gap-10 px-6 py-4 sm:px-10 sm:py-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-14 lg:py-14">
            <div className="flex flex-col items-start">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#C9D9CE] bg-[#C5DCCB] px-4 py-2 text-[10px] font-bold tracking-[0.18em] text-[#244B34] uppercase backdrop-blur">
                <span className="size-2 rounded-full bg-[#B7E5C5]" />
                {HERO.eyebrow}
              </span>

              <h1
                id="landing-title"
                className="mt-6 max-w-2xl text-3xl leading-[1.12] font-bold tracking-tight text-[#244B34] sm:text-4xl lg:text-5xl"
              >
                {HERO.title}
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-7 text-[#52675A] sm:text-base">
                {HERO.description}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button
                  onClick={goToLogin}
                  className="h-12 rounded-full bg-[#E2EEE4] px-6 font-bold text-[#006333] shadow-lg hover:bg-emerald-50"
                >
                  <User className="mr-2 size-4" />
                  Iniciar sesión
                  <ArrowRight className="ml-2 size-4" />
                </Button>

                <a
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-[#B8CDBD] px-6 text-sm font-semibold text-[#244B34] transition-colors hover:bg-[#C5DCCB]"
                  href="#como-funciona"
                >
                  Conocer el proceso
                  <ArrowRight className="size-4" />
                </a>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-[#52675A]">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="size-4" />
                  Seguimiento del protocolo
                </span>
                <span className="inline-flex items-center gap-2">
                  <FileCheck className="size-4" />
                  Constancia en PDF
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -inset-5 rounded-[2rem] bg-[#C5DCCB] blur-xl" />
              <div className="relative overflow-hidden rounded-[1.7rem] border border-white/50 bg-[#E2EEE4] p-5 shadow-2xl sm:p-7">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.17em] text-[#286447] uppercase">
                      Proceso de investigación
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-[#173B2A]">
                      Así avanza tu protocolo
                    </h2>
                  </div>
                  <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#D5E6D9] text-[#286447]">
                    <ClipboardList className="size-6" />
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                  Cuatro etapas para acompañar tu investigación.
                </p>

                <ol className="mt-5 space-y-3">
                  {PROCESS_STEPS.map((step, index) => {
                    const StepIcon = stepIcons[index % stepIcons.length]
                    return (
                      <li
                        key={step.title}
                        className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-[#F8FBF9] p-3 transition-all hover:border-emerald-200 hover:bg-[#EFF4F0]"
                      >
                        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#E7F0E9] text-[#286447]">
                          <StepIcon className="size-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold tracking-wider text-[#286447] uppercase">
                            Etapa {String(index + 1).padStart(2, '0')}
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-[#244B34]">
                            {step.title}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-slate-300">
                          0{index + 1}
                        </span>
                      </li>
                    )
                  })}
                </ol>

                <div className="mt-5 rounded-xl bg-[#EDF3EE] px-4 py-3">
                  <p className="text-xs font-semibold text-[#17643A]">
                    Tu investigación, acompañada en cada etapa.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="como-funciona"
          className="scroll-mt-24 py-14 sm:py-20"
          aria-labelledby="como-funciona-title"
        >
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#D5E6D9] px-4 py-2 text-[10px] font-bold tracking-[0.16em] text-[#286447] uppercase">
              <span className="size-2 rounded-full bg-[#286447]" />
              OADI · Hospital Regional de Loreto
            </span>

            <h2
              id="como-funciona-title"
              className="mt-5 text-2xl font-bold tracking-tight text-[#173B2A] sm:text-3xl lg:text-4xl"
            >
              Cómo funciona
            </h2>

            <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
              Del registro a la constancia, cada etapa queda a la vista de quien investiga.
              Conoce cómo se desarrolla el proceso de tu protocolo.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {PROCESS_STEPS.map((step, index) => {
              const StepIcon = stepIcons[index % stepIcons.length]
              const colors = [
                'bg-emerald-50 text-[#286447] border-emerald-100',
                'bg-blue-50 text-[#1F66AD] border-blue-100',
                'bg-amber-50 text-[#A87808] border-amber-100',
                'bg-teal-50 text-[#087C70] border-teal-100',
              ]
              return (
                <article
                  key={step.title}
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-[#E2EEE4] p-6 shadow-[0_5px_24px_rgba(20,70,40,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_16px_35px_rgba(20,70,40,0.10)]"
                >
                  <div className="flex items-center justify-between">
                    <div className={`grid size-14 place-items-center rounded-2xl border ${colors[index % colors.length]}`}>
                      <StepIcon className="size-7" />
                    </div>
                    <span className="text-3xl font-black tracking-tight text-slate-100 transition-colors group-hover:text-emerald-100">
                      0{index + 1}
                    </span>
                  </div>

                  <div className="mt-6 flex-1">
                    <p className="text-[10px] font-bold tracking-[0.15em] text-[#286447] uppercase">
                      Etapa {index + 1} de 4
                    </p>
                    <h3 className="mt-2 text-lg font-bold leading-snug text-[#173B2A]">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-slate-600">
                      {step.description}
                    </p>
                  </div>

                  <div className="mt-6 h-1 w-12 rounded-full bg-[#B8C9BC] transition-all group-hover:w-full group-hover:bg-[#286447]" />
                </article>
              )
            })}
          </div></section>

        {teamStatus === 'loading' && (
          <p className="py-6 text-center text-sm text-[#52675A]" role="status">
            Cargando los equipos…
          </p>
        )}
        {teamStatus === 'error' && (
          <p className="py-6 text-center text-sm text-[#52675A]" role="status">
            No se pudo cargar el equipo. El resto de la página sigue disponible.
          </p>
        )}
        {staffMembers.length > 0 && (
          <TeamSection
            id="equipo-oadi"
            title={STAFF_TITLE}
            description={STAFF_DESCRIPTION}
            members={staffMembers}
          />
        )}
        {developerMembers.length > 0 && (
          <TeamSection
            id="desarrollo"
            title={DEVELOPERS_TITLE}
            description={DEVELOPERS_DESCRIPTION}
            members={developerMembers}
          />
        )}
      </main>

      <footer className="mt-8 border-t border-emerald-900/10 bg-[#E2EEE4]">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-4 sm:px-6 md:flex-row md:items-center md:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/icono-hrl.png"
              alt="Hospital Regional de Loreto"
              className="size-12 shrink-0 object-contain"
            />
            <div>
              <p className="text-sm font-bold text-[#075C32]">
                {SYSTEM_NAME}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Hospital Regional de Loreto “Santiago Felipe Arriola Iglesias”
              </p>
            </div>
          </div>

          <div className="md:ml-auto md:text-right">
            <p className="text-xs text-slate-500">
              Consultas al CIEI
            </p>
            <a
              className="mt-1 inline-block text-sm font-semibold text-[#286447] hover:underline"
              href={`mailto:${CONTACT_EMAIL}`}
            >
              {CONTACT_EMAIL}
            </a>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="rounded-full border-emerald-200 text-[#286447] hover:bg-emerald-50 md:ml-4"
            onClick={goToLogin}
          >
            Iniciar sesión
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </div>

        <div className="border-t border-slate-100 py-4 text-center text-[11px] text-slate-400">
          Hospital Regional de Loreto · OADI
        </div>
      </footer>
    </div>
  )
}
