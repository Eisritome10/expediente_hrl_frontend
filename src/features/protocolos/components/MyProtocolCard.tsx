import type { JSX } from 'react'
import { Link } from 'react-router-dom'
import { Button, Icon, Skeleton, Stack } from '@hrl/core-ui'
import { StatusBadge } from '@/components/shared/status-badge'
import { useAuth } from '@/hooks/useAuth'
import { RESEARCHER_STAGE_HINT } from '@/features/protocolos/components/protocol-status'
import { ProtocolCommitteeBadge } from '@/features/protocolos/components/ProtocolCommitteeBadge'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import { formatDateOnly } from '@/lib/date-format'
import { getCertificateValidity, formatCertificateExpiry, CERTIFICATE_EXPIRY_WARNING_DAYS } from '@/lib/certificate-validity'
import type { MyProtocolSummary, ProtocolSummary } from '@/types/entities'

const cardClassName = 'ex-protocolo-card__body'

/** Tarjeta móvil de «Mis protocolos»: toda la tarjeta navega al detalle, sin enlaces anidados. */
export function MyProtocolCard({ protocol }: { protocol: ProtocolSummary }): JSX.Element {
  const { user } = useAuth()
  const isOwnProtocol = protocol.principalInvestigator.id === user?.profileId

  return (
    <Link data-slot="my-protocol-card" to={`/mis-protocolos/${protocol.id}`} className={cardClassName}>
      <Stack direction="row" align="center" justify="between" gap={2} className="ex-protocolo-card__top">
        <span data-slot="protocol-expedient" className="ex-protocolo-card__expedient">{protocol.expedientNumber}</span>
        <time dateTime={protocol.receptionDate} className="ex-protocolo-card__date">
          <span className="ex-protocolo-sr-only">Recepción: </span>{formatDateOnly(protocol.receptionDate)}
        </time>
      </Stack>
      <Stack direction="row" align="start" justify="between" gap={2}>
        <h3 className="ex-protocolo-card__title" data-slot="protocol-title">{protocol.title}</h3>
        <Icon name="sh-chevron" size={16} aria-hidden="true" className="ex-protocolo-card__chevron" />
      </Stack>
      <Stack direction="row" wrap align="center" gap={2} className="ex-protocolo-card__chips">
        <ProtocolCommitteeBadge currentCommittee={protocol.currentCommittee} />
        <ProtocolStatusBadge stage={protocol.stage} />
      </Stack>
      <p data-slot="protocol-status-hint" className="ex-protocolo-card__hint">{RESEARCHER_STAGE_HINT[protocol.stage]}</p>
      {!isOwnProtocol && (
        <p data-slot="protocol-principal" className="ex-protocolo-card__person">
          Investigador principal: {protocol.principalInvestigator.firstName} {protocol.principalInvestigator.lastName}
        </p>
      )}
    </Link>
  )
}

export function MyProtocolCardSkeleton(): JSX.Element {
  return (
    <div data-slot="my-protocol-card-skeleton" aria-hidden="true" className={cardClassName}>
      <Stack direction="row" align="center" justify="between" gap={2}>
        <Skeleton height="var(--space-4)" width="calc(var(--space-6) * 2.5)" />
        <Skeleton height="var(--space-4)" width="calc(var(--space-6) * 2.5)" />
      </Stack>
      <Skeleton height="var(--space-4)" width="100%" />
      <Skeleton height="var(--space-4)" width="75%" />
      <Stack direction="row" wrap align="center" gap={2}>
        <Skeleton height="var(--space-5)" width="calc(var(--space-5) * 2)" />
        <Skeleton height="var(--space-5)" width="calc(var(--space-5) * 2)" />
      </Stack>
    </div>
  )
}

/** Vigencia de la constancia: mismo criterio y textos que la columna «Vigencia». */
export function CertificateValidity({ protocol }: { protocol: MyProtocolSummary }): JSX.Element {
  const certificate = protocol.ethicsCertificate
  if (!certificate) return <span data-slot="certificate-meta" className="ex-protocolo-certificate-meta">No disponible</span>
  const validity = getCertificateValidity(certificate)
  const tone = validity.expired ? 'danger' : validity.daysRemaining <= CERTIFICATE_EXPIRY_WARNING_DAYS ? 'warning' : 'success'
  const label = validity.expired ? 'Vencida' : validity.daysRemaining <= CERTIFICATE_EXPIRY_WARNING_DAYS ? 'Por vencer' : 'Vigente'
  return (
    <Stack align="start" gap={1} data-slot="certificate-validity" className="ex-protocolo-status">
      <StatusBadge tone={tone}>{label}</StatusBadge>
      <span data-slot="certificate-meta" className="ex-protocolo-certificate-meta">{formatCertificateExpiry(validity, certificate.expiresAt)}</span>
    </Stack>
  )
}

/** Tarjeta compacta de «Mis constancias»: no es un enlace entero porque contiene el botón de descarga. */
export function MyCertificateCard({ protocol, onDownload }: {
  protocol: MyProtocolSummary
  onDownload(protocol: MyProtocolSummary): void
}): JSX.Element {
  return (
    <Stack gap={2} data-slot="my-certificate-card" className={cardClassName}>
      <Stack direction="row" align="center" justify="between" gap={2} className="ex-protocolo-card__top">
        <Link data-slot="protocol-expedient-link" className="ex-protocolo-link ex-protocolo-link--strong" to={`/mis-protocolos/${protocol.id}`}
          aria-label={`Ver protocolo ${protocol.expedientNumber}`}>
          {protocol.expedientNumber}
        </Link>
        <CertificateValidity protocol={protocol} />
      </Stack>
      <h3 data-slot="protocol-title" className="ex-protocolo-card__title">{protocol.title}</h3>
      <Button type="button" className="ex-protocolo-button ex-protocolo-card__action" onClick={() => onDownload(protocol)}>
        <Icon name="sh-export" />Descargar constancia
      </Button>
    </Stack>
  )
}

export function MyCertificateCardSkeleton(): JSX.Element {
  return (
    <div data-slot="my-certificate-card-skeleton" aria-hidden="true" className={cardClassName}>
      <Stack direction="row" align="center" justify="between" gap={2}>
        <Skeleton height="var(--space-4)" width="calc(var(--space-6) * 2.5)" />
        <Skeleton height="var(--space-5)" width="calc(var(--space-6) * 2.5)" />
      </Stack>
      <Skeleton height="var(--space-4)" width="100%" />
      <Skeleton height="var(--space-4)" width="75%" />
      <Skeleton height="calc(var(--space-6) * 1.5)" width="100%" />
    </div>
  )
}
