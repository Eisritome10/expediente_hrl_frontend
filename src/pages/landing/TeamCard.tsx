import { useState, type ReactElement } from 'react'
import { Button, Icon, Stack, cx } from '@hrl/core-ui'
import { initialsOf } from '@/pages/landing/landing-team'
import type { TeamMember } from '@/pages/landing/landing-content'

export function TeamCard({ member }: { member: TeamMember }): ReactElement {
  const [showDetail, setShowDetail] = useState(false)
  const hasDetail = Boolean(member.detail)

  return (
    <Stack as="article" direction="column" className="ex-landing__team-card">
      <div className="ex-landing__portrait">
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
        {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
        {member.role && <p className="ex-landing__member-role">{member.role}</p>}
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
            <Icon
              name="sh-arrow-right"
              size={16}
              className={cx('ex-landing__profile-arrow', showDetail && 'ex-landing__profile-arrow--open')}
              aria-hidden="true"
            />
          </Button>
        )}
      </Stack>
    </Stack>
  )
}
