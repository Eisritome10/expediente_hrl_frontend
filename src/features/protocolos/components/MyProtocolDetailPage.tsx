import type { ReactNode } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageActions } from '@/components/shared/page-header'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { useDownloadMyCertificate } from '@/features/protocolos/hooks/useDownloadMyCertificate'
import { useMyProtocol } from '@/features/protocolos/hooks/useProtocols'
import { PendingObservationPanel } from '@/features/protocolos/components/PendingObservationPanel'
import { ProtocolSummaryHeader } from '@/features/protocolos/components/ProtocolSummaryHeader'
import { buildJourney } from '@/features/protocolos/components/protocol-journey'
import { ProtocolJourney } from '@/features/protocolos/components/ProtocolJourney'
import { formatReviewDate } from '@/features/protocolos/components/protocol-review-labels'
import { ApiError } from '@/types/common'

function Row({ label, value, mono = false }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div data-slot="protocol-detail-row" className="grid min-w-0 content-start gap-1">
      <dt data-slot="protocol-detail-label" className="font-mono text-2xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd data-slot="protocol-detail-value" className={cn('m-0 text-sm [overflow-wrap:anywhere]', mono && 'font-mono tabular-nums')}>{value || '—'}</dd>
    </div>
  )
}

function DetailCard({ title, meta, className, heading: Heading = 'h2', children }: { title: string; meta?: ReactNode; className?: string; heading?: 'h2' | 'h3'; children?: ReactNode }) {
  return (
    <section data-slot="protocol-detail-card" className={cn('@container/protocol min-w-0', className)}>
      <Card className="h-full min-w-0">
        <CardHeader className="flex flex-wrap items-start justify-between gap-3">
          <Heading data-slot="protocol-detail-title" className="section-heading text-section font-semibold">{title}</Heading>
          {meta}
        </CardHeader>
        <Separator className="mx-4 data-[orientation=horizontal]:w-auto" />
        {children && <CardContent>{children}</CardContent>}
      </Card>
    </section>
  )
}

export function MyProtocolDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: protocol, isPending, isError, error } = useMyProtocol(id ?? null)
  const download = useDownloadMyCertificate()

  const isNotLinked = error instanceof ApiError && error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'
  const isNotFound = error instanceof ApiError && error.status === 404

  const journey = protocol ? buildJourney(protocol) : null
  const reviews = protocol?.reviews ?? []

  return (
    <div data-slot="protocol-detail" className="mx-auto grid w-full max-w-6xl min-w-0 gap-5 text-sm">
      <PageActions>
        <Button variant="ghost" size="icon" onClick={() => navigate('/mis-protocolos')} aria-label="Volver a mis protocolos">
          <ArrowLeft aria-hidden="true" />
        </Button>
        {!isNotLinked && !isNotFound && !isError && protocol?.status === 'FINALIZED' && (
          <Button className="h-auto min-h-8 max-w-full whitespace-normal text-left" onClick={() => download(protocol)}>
            <Download aria-hidden="true" />
            Descargar constancia CIEI
          </Button>
        )}
      </PageActions>
      {protocol && journey && <ProtocolSummaryHeader
        expedientNumber={protocol.expedientNumber}
        currentCommittee={protocol.currentCommittee}
        stage={protocol.stage}
      />}

      {protocol && journey && !isPending && !isError && !isNotLinked && !isNotFound && <PendingObservationPanel key={protocol.id}
        reviews={reviews} corrections={protocol.corrections} status={protocol.status}
        currentCommittee={protocol.currentCommittee} expedientNumber={protocol.expedientNumber}
        emptyHistory="Aún no hay novedades. La primera la registra el Comité de Investigación Científica (CIC)." />}

      {isNotLinked ? (
        <div data-slot="protocol-empty" className="grid gap-2 py-8">
          <strong data-slot="protocol-empty-title" className="text-sm font-semibold">Tu cuenta aún no está vinculada a un investigador</strong>
          <p data-slot="protocol-empty-body" className="max-w-prose text-sm text-muted-foreground">Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador.</p>
        </div>
      ) : isNotFound ? (
        <div data-slot="protocol-empty" className="grid gap-2 py-8">
          <strong data-slot="protocol-empty-title" className="text-sm font-semibold">No encontramos este protocolo</strong>
          <p data-slot="protocol-empty-body" className="max-w-prose text-sm text-muted-foreground">El protocolo no existe o no está asociado a tu cuenta de investigador.</p>
        </div>
      ) : isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar el protocolo. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : isPending || !protocol ? (
        <DetailCard title="Protocolo">
          <div data-slot="protocol-layout" className="grid min-w-0 gap-3" aria-busy="true" aria-label="Cargando protocolo">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </DetailCard>
      ) : (
        <>
          <ProtocolJourney protocol={protocol} />

          <div data-slot="protocol-detail-sections" className="grid min-w-0 gap-4 lg:grid-cols-2">
            <DetailCard heading="h3" title="Expediente" className="lg:col-span-2">
              <dl data-slot="protocol-detail-list" className="grid min-w-0 gap-x-4 gap-y-3 @min-[360px]/protocol:grid-cols-2 @min-[800px]/protocol:grid-cols-3">
                <Row label="Título" value={protocol.title} />
                {protocol.originalProtocol && (
                  <Row label="Enmienda de" mono value={`N° ${protocol.originalProtocol.expedientNumber}`} />
                )}
                <Row label="Fecha de recepción" mono value={formatReviewDate(protocol.receptionDate)} />
              </dl>
            </DetailCard>
            {protocol.reviewType && (
              <DetailCard heading="h3" title="Evaluación ética">
                <dl data-slot="protocol-detail-list" className="grid min-w-0 gap-x-4 gap-y-3 @min-[360px]/protocol:grid-cols-2">
                  <Row label="Tipo de revisión" value={protocol.reviewType.name} />
                </dl>
              </DetailCard>
            )}
            <DetailCard heading="h3" title="Equipo y líneas" className={protocol.reviewType ? undefined : 'lg:col-span-2'}>
              <dl data-slot="protocol-detail-list" className="grid min-w-0 gap-x-4 gap-y-3 @min-[360px]/protocol:grid-cols-2 @min-[800px]/protocol:grid-cols-3">
                <Row
                  label="Investigador principal"
                  value={`${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`}
                />
              </dl>
            </DetailCard>
          </div>

        </>
      )}
    </div>
  )
}
