import { formatDateOnly } from '@/lib/date-format'
import type { JSX, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon, Skeleton, Stack } from '@hrl/core-ui'
import { ProtocolCommitteeBadge } from '@/features/protocolos/components/ProtocolCommitteeBadge'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import type { Protocol } from '@/types/entities'

const cardClassName = 'ex-protocolo-card'

export function ProtocolCard({ protocol, to = `/protocolos/${protocol.id}`, note }: {
  protocol: Protocol
  to?: string
  note?: ReactNode
}): JSX.Element {
  const receptionDate = formatDateOnly(protocol.receptionDate)
  const metaParts = [
    protocol.modality?.name,
    protocol.institution?.name ?? 'Institucional (HRL)',
  ].filter(Boolean)

  return (
    <Link data-slot="protocol-card" to={to} className={cardClassName}>
      <Stack direction="row" align="center" justify="between" gap={2} className="ex-protocolo-card-row">
        <Stack direction="row" align="center" gap={2} className="ex-protocolo-card-heading">
          <span className="ex-protocolo-card-number">{protocol.expedientNumber}</span>
          <ProtocolCommitteeBadge currentCommittee={protocol.currentCommittee} />
        </Stack>
        <div className="ex-protocolo-no-shrink"><ProtocolStatusBadge stage={protocol.stage} /></div>
      </Stack>
      <Stack gap={1}>
        <h3 className="ex-protocolo-card-title">{protocol.title}</h3>
        {note && <div className="ex-protocolo-card-note">{note}</div>}
        {metaParts.length > 0 && <p className="ex-protocolo-card-meta">{metaParts.join(' · ')}</p>}
      </Stack>
      <Stack direction="row" align="center" justify="between" gap={2} className="ex-protocolo-card-row">
        <Stack direction="row" align="center" gap={1} className="ex-protocolo-card-person">
          <Icon name="sh-profile" className="ex-protocolo-card-icon" />
          <span className="ex-protocolo-card-investigator">
            <span className="ex-protocolo-sr-only">Investigador principal: </span>
            {protocol.principalInvestigator.firstName} {protocol.principalInvestigator.lastName}
          </span>
        </Stack>
        <span className="ex-protocolo-card-open">
          <time dateTime={protocol.receptionDate} className="ex-protocolo-card-date">
            <span className="ex-protocolo-sr-only">Recepción: </span>{receptionDate}
          </time>
          <Icon name="sh-chevron" size={14} className="ex-protocolo-card-icon" aria-hidden="true" />
        </span>
      </Stack>
    </Link>
  )
}

export function ProtocolCardSkeleton(): JSX.Element {
  return (
    <div data-slot="protocol-card-skeleton" aria-hidden="true" className={cardClassName}>
      <Stack direction="row" align="center" justify="between" gap={2} className="ex-protocolo-card-row">
        <Stack direction="row" align="center" gap={2} className="ex-protocolo-card-heading">
          <Skeleton height="var(--space-4)" width="calc(var(--space-6) * 2.5)" />
          <Skeleton height="var(--space-5)" width="calc(var(--space-5) * 2)" />
        </Stack>
        <Skeleton height="var(--space-5)" width="calc(var(--space-6) * 2.5)" />
      </Stack>
      <Stack gap={1} className="ex-protocolo-card-lines">
        <Skeleton height="var(--space-4)" width="100%" />
        <Skeleton height="var(--space-4)" width="75%" />
      </Stack>
      <Stack direction="row" align="center" justify="between" gap={2} className="ex-protocolo-card-row">
        <Skeleton height="var(--space-4)" width="40%" />
        <Skeleton height="var(--space-4)" width="calc(var(--space-6) * 2.5)" />
      </Stack>
    </div>
  )
}
