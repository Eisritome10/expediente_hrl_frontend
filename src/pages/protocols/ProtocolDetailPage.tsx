import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ClockCounterClockwiseIcon,
  DownloadSimpleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { downloadProtocolEthicsCertificate } from '@/api/protocols'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Card as StructuredCard, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/shadcn/card'
import { Separator } from '@/components/shadcn/separator'
import { Skeleton } from '@/components/ui/Skeleton'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { useProtocol } from '@/hooks/useProtocols'
import { useProtocolReviewsList } from '@/hooks/useProtocolReviews'
import { ProtocolStatusBadge } from '@/pages/protocols/ProtocolStatusBadge'
import { ProtocolReviewDialog } from '@/pages/protocols/ProtocolReviewDialog'
import { ProtocolCorrectDialog } from '@/pages/protocols/ProtocolCorrectDialog'
import { PendingObservationPanel } from '@/pages/protocols/PendingObservationPanel'
import { ProtocolReviewTimeline } from '@/pages/protocols/ProtocolReviewTimeline'
import { readCorrectionDraft, type ProtocolCorrectionDraft } from '@/pages/protocols/protocol-correction-draft'

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-2">
      <dt className="text-xs font-medium text-text-muted uppercase">{label}</dt>
      <dd className="text-sm text-text">{value || '—'}</dd>
    </div>
  )
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1 text-sm font-semibold text-text">{title}</h3>
      <dl className="divide-y divide-border">{children}</dl>
    </section>
  )
}

const riskLevelLabels: Record<string, string> = {
  NO_RISK: 'Sin riesgo',
  MINIMAL_RISK: 'Riesgo mínimo',
  MODERATE_RISK: 'Riesgo moderado',
  HIGH_RISK: 'Alto riesgo',
}

export function ProtocolDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { data: protocol, isPending, isError } = useProtocol(id ?? null)
  const { data: reviewsData, isPending: loadingReviews } = useProtocolReviewsList(id ?? null, { limit: 100 })
  const { run } = useDownloadTask()

  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [correctionDraft, setCorrectionDraft] = useState<ProtocolCorrectionDraft | undefined>(() => readCorrectionDraft(location.state))
  const [correctDialogOpen, setCorrectDialogOpen] = useState(() => readCorrectionDraft(location.state) !== undefined)

  useEffect(() => {
    if (readCorrectionDraft(location.state)) navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  const isObserved = protocol?.status === 'CIC_OBSERVED' || protocol?.status === 'CIEI_OBSERVED'
  const isFinalized = protocol?.status === 'FINALIZED'

  const ethicsCertificate = protocol?.ethicsCertificate ?? null
  const isExpired = ethicsCertificate
    ? ethicsCertificate.status === 'EXPIRADO' || new Date(ethicsCertificate.fechaExpiracion) < new Date()
    : false

  async function handleDownloadCertificate() {
    if (!protocol) return
    try {
      const file = await run('Descargando constancia…', () => downloadProtocolEthicsCertificate(protocol.id))
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `constancia-etica-${protocol.expedientNumber.replace('/', '-')}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('No se pudo descargar la constancia. Intenta nuevamente.')
    }
  }

  // El CIC queda cerrado cuando el protocolo ya entró en la fase del CIEI o cuando
  // el último dictamen del CIC fue APPROVED (las revisiones llegan ordenadas de más reciente a más antigua).
  const lastCicOutcome = reviewsData?.data.find((review) => review.committee === 'CIC')?.outcome ?? null
  const cicClosed =
    protocol?.status === 'CIEI_OBSERVED' ||
    protocol?.status === 'CIEI_CORRECTED' ||
    protocol?.status === 'FINALIZED' ||
    lastCicOutcome === 'APPROVED'

  // La observación que hay que corregir: el último dictamen OBSERVED del comité en cuyo estado está el protocolo.
  const observingCommittee = protocol?.status === 'CIEI_OBSERVED' ? 'CIEI' : 'CIC'
  const pendingObservation =
    reviewsData?.data.find((review) => review.outcome === 'OBSERVED' && review.committee === observingCommittee) ?? null

  // El pago de revisión se registra al crear el protocolo; enmienda y convenio quedan exonerados.
  const paymentValue: ReactNode = (() => {
    if (!protocol) return ''
    if (protocol.isAmendment || protocol.agreement) return 'Exonerado (S/ 0.00)'
    if (protocol.reviewPayment != null) {
      const comprobante = [protocol.receiptType, protocol.reviewReceipt].filter(Boolean).join(' ')
      return `S/ ${protocol.reviewPayment.toFixed(2)}${comprobante ? ` (${comprobante})` : ''}`
    }
    return 'No registrado'
  })()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => navigate('/protocolos')} aria-label="Volver a protocolos">
            <ArrowLeftIcon size={16} />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-text">{protocol ? protocol.expedientNumber : 'Protocolo'}</h1>
              {protocol && <ProtocolStatusBadge status={protocol.status} />}
            </div>
            <p className="text-sm text-text-muted">Detalle del protocolo de investigación.</p>
          </div>
        </div>

        {protocol && (
          <div className="flex items-center gap-2">
            {!isFinalized && (
              <Button onClick={() => setReviewDialogOpen(true)} disabled={loadingReviews} className="gap-1.5">
                <CheckCircleIcon size={16} />
                Registrar dictamen
              </Button>
            )}
            {isFinalized && (
              <Button
                variant="secondary"
                onClick={handleDownloadCertificate}
                className="gap-1.5"
              >
                <DownloadSimpleIcon size={16} />
                Descargar constancia CIEI
              </Button>
            )}
          </div>
        )}
      </div>

      {isError && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <WarningCircleIcon size={18} className="shrink-0" />
          No se pudo cargar el protocolo. Verifica tu conexión e intenta nuevamente.
        </div>
      )}

      {isPending && (
        <Card className="p-6">
          <Skeleton className="mb-3 h-4 w-1/3" />
          <Skeleton className="mb-3 h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </Card>
      )}

      {protocol && (
        <>
          {isObserved && (
            <PendingObservationPanel
              observation={pendingObservation}
              onCorrect={() => {
                setCorrectionDraft(undefined)
                setCorrectDialogOpen(true)
              }}
            />
          )}

          <StructuredCard>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClockCounterClockwiseIcon size={18} className="text-text-muted" aria-hidden />
                Historial de dictámenes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingReviews ? (
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : (reviewsData && reviewsData.data.length > 0) || protocol.corrections.length > 0 ? (
                <ProtocolReviewTimeline
                  reviews={reviewsData?.data ?? []}
                  corrections={protocol.corrections}
                  pendingId={isObserved ? pendingObservation?.id : undefined}
                />
              ) : (
                <p className="text-sm text-text-muted">Aún no hay dictámenes. El primero lo registra el CIC.</p>
              )}
            </CardContent>
          </StructuredCard>

          <StructuredCard>
            <CardHeader>
              <CardTitle>Datos del protocolo</CardTitle>
              <CardDescription>Expediente, evaluación, equipo, institución y pago.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <DetailSection title="Expediente">
                <Row label="Título" value={protocol.title} />
                <Row label="Diseño del estudio" value={protocol.studyDesign} />
                <Row label="Lugar de ejecución" value={protocol.executionLocation} />
                <Row label="Fecha de recepción" value={protocol.receptionDate.slice(0, 10)} />
                <Row label="Institucional" value={protocol.isInstitutional ? 'Sí' : 'No'} />
              </DetailSection>
              <Separator />
              <DetailSection title="Evaluación ética">
                {protocol.usesClinicalHistory && (
                  <Row label="Certificado de buenas prácticas" value={protocol.goodPracticesCertificate ? 'Sí' : 'No'} />
                )}
                {ethicsCertificate ? (
                  <>
                    <Row label="Codificación del documento" value={ethicsCertificate.codigoDocumento} />
                    <Row label="Código de Inscripción" value={ethicsCertificate.codigoInscripcion} />
                    <Row
                      label="Estado de constancia"
                      value={<Badge tone={isExpired ? 'danger' : 'success'}>{isExpired ? 'Expirada' : 'Vigente'}</Badge>}
                    />
                    <Row label="Fecha de emisión" value={ethicsCertificate.fechaEmision.slice(0, 10)} />
                    <Row label="Vigencia hasta" value={ethicsCertificate.fechaExpiracion.slice(0, 10)} />
                    <div className="pt-3">
                      <Button
                        variant="secondary"
                        onClick={handleDownloadCertificate}
                        size="sm"
                        className="gap-1.5"
                      >
                        <DownloadSimpleIcon size={16} />
                        Descargar constancia en PDF
                      </Button>
                    </div>
                  </>
                ) : (
                  // Datos históricos: ya no se piden al registrar, pero los protocolos antiguos pueden tenerlos.
                  protocol.hasEthicsCertificate && (
                    <Row
                      label="Constancia ética"
                      value={[protocol.ethicsCertificateId, protocol.ethicsCertificateDate?.slice(0, 10)].filter(Boolean).join(', ')}
                    />
                  )
                )}
                {protocol.informedConsent && <Row label="Consentimiento informado" value="Sí" />}
                {protocol.departmentDirectedPermission && (
                  <Row label="Departamento dirigido" value={protocol.departmentDirectedPermission} />
                )}
                <Row
                  label="Nivel de riesgo (CIEI)"
                  value={
                    protocol.riskLevel
                      ? (riskLevelLabels[protocol.riskLevel] ?? protocol.riskLevel)
                      : 'Lo establece el CIEI'
                  }
                />
              </DetailSection>
              <Separator />
              <DetailSection title="Equipo y líneas">
                <Row
                  label="Investigador principal"
                  value={`${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`}
                />
                <Row
                  label="Coinvestigadores"
                  value={protocol.coinvestigators.map((r) => `${r.firstName} ${r.lastName}`).join(', ')}
                />
                <Row label="Asesores" value={protocol.advisors.map((r) => `${r.firstName} ${r.lastName}`).join(', ')} />
                <Row label="Línea HRL" value={protocol.hrlResearchLine.name} />
                <Row label="Línea Meta 2030" value={protocol.meta2030ResearchLine.name} />
              </DetailSection>
              <Separator />
              <DetailSection title="Institución y modalidad">
                <Row label="Institución" value={protocol.institution?.name ?? ''} />
                <Row label="Facultad" value={protocol.faculty?.name ?? ''} />
                <Row label="Destinos" value={protocol.destinations.map((d) => d.name).join(', ')} />
                <Row label="Modalidad" value={`${protocol.modality.name} · S/ ${protocol.modality.fee.toFixed(2)}`} />
              </DetailSection>
              <Separator />
              <DetailSection title="Pago e historia clínica">
                {protocol.reviewPurpose && <Row label="Propósito de revisión" value={protocol.reviewPurpose} />}
                {protocol.reviewDate && <Row label="Fecha de revisión (histórica)" value={protocol.reviewDate.slice(0, 10)} />}
                <Row label="Enmienda" value={protocol.isAmendment ? 'Sí' : 'No'} />
                {protocol.originalProtocol && (
                  <Row
                    label="Enmienda de"
                    value={
                      <Link to={`/protocolos/${protocol.originalProtocol.id}`} className="text-brand-700 hover:underline">
                        {protocol.originalProtocol.expedientNumber}
                      </Link>
                    }
                  />
                )}
                <Row
                  label="Convenio"
                  value={protocol.agreement ? `Sí: ${protocol.agreement.name}` : protocol.isAgreement ? 'Sí' : 'No'}
                />
                <Row label="Pago de revisión" value={paymentValue} />
                <Row label="Uso de historias clínicas" value={protocol.usesClinicalHistory ? 'Sí' : 'No'} />
                {protocol.usesClinicalHistory && (
                  <Row label="Requiere revisión de HC de estadística" value={protocol.requiresClinicalHistoryReview ? 'Sí' : 'No'} />
                )}
                {protocol.usesClinicalHistory && protocol.requiresClinicalHistoryReview && (
                  <Row
                    label="Detalle de HC de estadística"
                    value={`S/ ${(protocol.clinicalHistoryReviewAmount ?? 0).toFixed(2)} (${protocol.clinicalHistoryReceiptType ?? ''} ${protocol.clinicalHistoryReceiptNumber ?? ''})`}
                  />
                )}
              </DetailSection>
            </CardContent>
          </StructuredCard>

          <ProtocolReviewDialog
            open={reviewDialogOpen}
            onClose={() => setReviewDialogOpen(false)}
            protocol={protocol}
            cicClosed={cicClosed}
          />

          <ProtocolCorrectDialog
            open={correctDialogOpen && isObserved}
            onClose={() => {
              setCorrectDialogOpen(false)
              setCorrectionDraft(undefined)
            }}
            draft={correctionDraft}
            protocol={protocol}
            observation={pendingObservation}
          />
        </>
      )}
    </div>
  )
}
