import type { ReactElement } from 'react'
import { Stack } from '@hrl/core-ui'
import { SectionHeading } from '@/pages/landing/SectionHeading'
import { TeamCard } from '@/pages/landing/TeamCard'
import { TeamCarousel } from '@/pages/landing/TeamCarousel'
import { MAX_STATIC_MEMBERS, type TeamStatus, type TeamGroupView } from '@/pages/landing/landing-team'
import {
  DEVELOPERS_DESCRIPTION,
  DEVELOPERS_TITLE,
  STAFF_DESCRIPTION,
  STAFF_TITLE,
  type TeamMember,
} from '@/pages/landing/landing-content'

function TeamGrid({ members }: { members: TeamMember[] }): ReactElement {
  return (
    <Stack as="ul" direction="row" className="ex-landing__team-list">
      {members.map((member, index) => (
        <li key={`${member.name}-${index}`} className="ex-landing__team-item">
          <TeamCard member={member} />
        </li>
      ))}
    </Stack>
  )
}

function TeamMembers({ id, members }: { id: string; members: TeamMember[] }): ReactElement {
  if (members.length <= MAX_STATIC_MEMBERS) return <TeamGrid members={members} />
  return <TeamCarousel id={id} members={members} />
}

export function TeamSection({
  status,
  groups,
}: {
  status: TeamStatus
  groups: TeamGroupView[]
}): ReactElement | null {
  if (status !== 'ready') {
    return (
      <div className="ex-landing__band ex-landing__band--white ex-landing__team-status-band">
        <div className="ex-landing__container">
          <p className="ex-landing__team-status" role="status">
            {status === 'loading'
              ? 'Cargando los equipos…'
              : 'No se pudo cargar el equipo. El resto de la página sigue disponible.'}
          </p>
        </div>
      </div>
    )
  }

  if (groups.length === 0) return null

  return (
    <section
      id="equipo"
      className="ex-landing__band ex-landing__band--white ex-landing__team"
      aria-labelledby="equipo-title"
    >
      <div className="ex-landing__container">
        <SectionHeading id="equipo-title" title={STAFF_TITLE} description={STAFF_DESCRIPTION} />

        {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
        <div className="ex-landing__staff-groups">
          {groups.map((group) => (
            <div
              key={group.id}
              id={group.id}
              role="group"
              aria-labelledby={`${group.id}-title`}
              className="ex-landing__group"
              data-reveal="up"
            >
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
      </div>
    </section>
  )
}

export function DevelopersSection({ members }: { members: TeamMember[] }): ReactElement | null {
  if (members.length === 0) return null

  return (
    <section
      id="desarrollo"
      className="ex-landing__band ex-landing__band--white ex-landing__developers"
      aria-labelledby="desarrollo-title"
    >
      <div className="ex-landing__container">
        <SectionHeading
          id="desarrollo-title"
          title={DEVELOPERS_TITLE}
          description={DEVELOPERS_DESCRIPTION}
        />
        <TeamMembers id="desarrollo" members={members} />
      </div>
    </section>
  )
}
