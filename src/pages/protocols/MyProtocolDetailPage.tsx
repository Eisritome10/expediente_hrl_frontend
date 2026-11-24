import type { ReactNode } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Alert, Badge, Button, Card, EmptyState, Icon, PageActions, Skeleton, Stack } from '@hrl/core-ui'
import { useDownloadMyCertificate } from '@/hooks/useDownloadMyCertificate'
import { useMyProtocol } from '@/hooks/useProtocols'
import { ProtocolStatusBadge } from '@/pages/protocols/ProtocolStatusBadge'
import { PendingObservationPanel } from '@/pages/protocols/PendingObservationPanel'
import { pendingReviews } from '@/pages/protocols/pending-reviews'
import { ProtocolJourney } from '@/pages/protocols/ProtocolJourney'
import { ProtocolReviewTimeline } from '@/pages/protocols/ProtocolReviewTimeline'
import { ProtocolHistoryCard } from '@/pages/protocols/ProtocolHistoryCard'
import { formatReviewDate } from '@/pages/protocols/protocol-review-labels'
import { RESEARCHER_STATUS_HINT } from '@/pages/protocols/protocol-status'
import { ApiError } from '@/types/common'

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    // hrl-nativo: términos y valores semánticos de la lista de datos del protocolo.
    <Stack gap={1} className="ex-protocol-summary-row">
      <dt className="ex-protocol-summary-label">{label}</dt>
      <dd className="ex-protocol-summary-value">{value || '—'}</dd>
    </Stack>
  )
}

export function MyProtocolDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: protocol, isPending, isError, error } = useMyProtocol(id ?? null)
  const download = useDownloadMyCertificate()

  const isNotLinked = error instanceof ApiError && error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'
  const isNotFound = error instanceof ApiError && error.status === 404

  const reviews = protocol?.reviews ?? []
  const isObserved = protocol?.status === 'CIC_OBSERVED' || protocol?.status === 'CIEI_OBSERVED'
  const pending = pendingReviews(protocol?.status, reviews)
  const pendingItems = pending.flatMap((review) => review.observations.map((observation) => ({ ...review, observations: [observation], observationId: observation.id })))

  return (
    <Stack gap={5}>
      <PageActions>
        {/* GAP-ICON: ArrowLeftIcon -> sh-arrow-right */}
        <Button tone="ghost" onClick={() => navigate('/mis-protocolos')} aria-label="Volver a mis protocolos">
          <Icon name="sh-arrow-right" className="ex-protocol-chevron-back" />
        </Button>
        {!isNotLinked && !isNotFound && !isError && protocol?.status === 'FINALIZED' && (
          <Button icon="sh-export" onClick={() => download(protocol)}>
            Descargar constancia CIEI
          </Button>
        )}
      </PageActions>
      {protocol && (
        <Stack gap={2}>
          <Stack direction="row" wrap align="center" gap={2}>
            <Badge label={protocol.expedientNumber} />
            <ProtocolStatusBadge status={protocol.status} audience="researcher" />
          </Stack>
          {/* hrl-nativo: indicación de seguimiento específica del estado del protocolo. */}
          <p className="ex-protocol-text">{RESEARCHER_STATUS_HINT[protocol.status]}</p>
        </Stack>
      )}

      {isNotLinked ? (
        // GAP-ICON: LinkBreakIcon -> sh-close
        <EmptyState
          icon="sh-close"
          title="Tu cuenta aún no está vinculada a un investigador"
          body="Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador."
        />
      ) : isNotFound ? (
        <EmptyState
          icon="sh-doc"
          title="No encontramos este protocolo"
          body="El protocolo no existe o no está asociado a tu cuenta de investigador."
        />
      ) : isError ? (
        <Alert tone="error">No se pudo cargar el protocolo. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : isPending || !protocol ? (
        <Card title="Protocolo">
          <Stack gap={3} aria-busy="true" aria-label="Cargando protocolo">
            <Skeleton width="33%" />
            <Skeleton width="66%" />
            <Skeleton width="50%" />
          </Stack>
        </Card>
      ) : (
        <>
          <ProtocolJourney protocol={protocol} />

          {isObserved && (pendingItems.length ? pendingItems.map((observation) => <PendingObservationPanel key={observation.observationId ?? observation.id} observation={observation} />) : <PendingObservationPanel observation={null} />)}

          <Card title="Datos del protocolo">
            <Stack as="dl" gap={1} className="ex-protocol-summary-list">
              <Row label="Título" value={protocol.title} />
              {protocol.originalProtocol && (
                <Row label="Enmienda de" value={`N° ${protocol.originalProtocol.expedientNumber}`} />
              )}
              <Row label="Fecha de recepción" value={formatReviewDate(protocol.receptionDate)} />
              {protocol.reviewType && <Row label="Tipo de revisión" value={protocol.reviewType.name} />}
              <Row
                label="Investigador principal"
                value={`${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`}
              />
            </Stack>
          </Card>

          <ProtocolHistoryCard title="Historial del seguimiento">
            {reviews.length > 0 || protocol.corrections.length > 0 ? (
              <ProtocolReviewTimeline
                reviews={reviews}
                corrections={protocol.corrections}
                pendingIds={pending.map((review) => review.id)}
              />
            ) : (
              // hrl-nativo: texto de estado vacío del historial.
              <p className="ex-protocol-text">Aún no hay novedades. La primera la registra el Comité de Investigación Científica (CIC).</p>
            )}
          </ProtocolHistoryCard>
        </>
      )}
    </Stack>
  )
}
