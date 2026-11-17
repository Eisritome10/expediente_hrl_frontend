import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom'
import { Alert, Badge, Button, Card, Icon, PageActions, Skeleton, Stack } from '@hrl/core-ui'
import { notify } from '@/lib/notify'
import { downloadProtocolEthicsCertificate } from '@/api/protocols'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { useAuth } from '@/hooks/useAuth'
import { useProtocol } from '@/hooks/useProtocols'
import { useProtocolReviewsList } from '@/hooks/useProtocolReviews'
import { ProtocolStatusBadge } from '@/pages/protocols/ProtocolStatusBadge'
import { ProtocolReviewDialog } from '@/pages/protocols/ProtocolReviewDialog'
import { ProtocolCorrectDialog } from '@/pages/protocols/ProtocolCorrectDialog'
import { PendingObservationPanel } from '@/pages/protocols/PendingObservationPanel'
import { ProtocolReviewTimeline } from '@/pages/protocols/ProtocolReviewTimeline'
import { readCorrectionDraft, type ProtocolCorrectionDraft } from '@/pages/protocols/protocol-correction-draft'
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

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack as="section" gap={2} className="ex-protocol-detail-section">
      {/* hrl-nativo: subtítulo semántico y lista descriptiva; el kit no tiene lista de definiciones. */}
      <h3 className="ex-protocol-detail-heading">{title}</h3>
      <Stack as="dl" gap={1} className="ex-protocol-summary-list">{children}</Stack>
    </Stack>
  )
}

const riskLevelLabels: Record<string, string> = {
  NO_RISK: 'Sin riesgo',
  MINIMAL_RISK: 'Riesgo mínimo',
  MODERATE_RISK: 'Riesgo moderado',
  HIGH_RISK: 'Alto riesgo',
}

export function ProtocolDetailPage({ committee = false }: { committee?: boolean }) {
  const { user } = useAuth()
  const roles = user?.roles ?? (user?.role ? [user.role] : [])
  const canManage = roles.includes('SUPERADMIN') || roles.includes('ADMIN')
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { data: protocol, isPending, isError, error } = useProtocol(id ?? null)
  const { data: reviewsData, isPending: loadingReviews } = useProtocolReviewsList(id ?? null, { limit: 100 })
  const { run } = useDownloadTask()

  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [correctionDraft, setCorrectionDraft] = useState<ProtocolCorrectionDraft | undefined>(() => readCorrectionDraft(location.state))
  const [correctDialogOpen, setCorrectDialogOpen] = useState(() => readCorrectionDraft(location.state) !== undefined)

  useEffect(() => {
    if (readCorrectionDraft(location.state)) navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    if (committee && error instanceof ApiError && error.status === 404) navigate('/comite', { replace: true })
  }, [committee, error, navigate])

  const isObserved = protocol?.status === 'CIC_OBSERVED' || protocol?.status === 'CIEI_OBSERVED'
  const isFinalized = protocol?.status === 'FINALIZED'
  const canCorrect = canManage || (roles.includes('CIC') && protocol?.status === 'CIC_OBSERVED')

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
      notify.error('No se pudo descargar la constancia. Intenta nuevamente.')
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
    <Stack gap={5}>
      <PageActions>
        {/* GAP-ICON: ArrowLeftIcon -> sh-arrow-right */}
        <Button tone="ghost" onClick={() => navigate(committee ? '/comite' : '/protocolos')} aria-label="Volver a protocolos">
          <Icon name="sh-arrow-right" className="ex-protocol-chevron-back" />
        </Button>
        {protocol && !isFinalized && (roles.includes('SUPERADMIN') || roles.includes(cicClosed ? 'CIEI' : 'CIC')) && (
          <Button icon="sh-ok" onClick={() => setReviewDialogOpen(true)} disabled={loadingReviews}>
            Registrar dictamen
          </Button>
        )}
        {protocol && isFinalized && !committee && (
          <Button tone="ghost" icon="sh-export" onClick={handleDownloadCertificate}>
            Descargar constancia CIEI
          </Button>
        )}
      </PageActions>

      {isError && (
        <Alert tone="error">No se pudo cargar el protocolo. Verifica tu conexión e intenta nuevamente.</Alert>
      )}

      {isPending && (
        <Card title="Protocolo">
          <Stack gap={3} aria-busy="true" aria-label="Cargando protocolo">
            <Skeleton width="33%" />
            <Skeleton width="66%" />
            <Skeleton width="50%" />
          </Stack>
        </Card>
      )}

      {protocol && (
        <>
          {isObserved && (
            <PendingObservationPanel
              observation={pendingObservation}
              onCorrect={canCorrect ? () => {
                setCorrectionDraft(undefined)
                setCorrectDialogOpen(true)
              } : undefined}
            />
          )}

          <Card title={
            <Stack as="span" direction="row" align="center" gap={2}>
              {/* GAP-ICON: ClockCounterClockwiseIcon -> sh-clock */}
              <Icon name="sh-clock" />
              Historial de dictámenes
            </Stack>
          }>
            {loadingReviews ? (
              <Stack gap={3}>
                <Skeleton width="33%" />
                <Skeleton width="66%" />
              </Stack>
            ) : (reviewsData && reviewsData.data.length > 0) || protocol.corrections.length > 0 ? (
              <ProtocolReviewTimeline
                reviews={reviewsData?.data ?? []}
                corrections={protocol.corrections}
                pendingId={isObserved ? pendingObservation?.id : undefined}
              />
            ) : (
              // hrl-nativo: texto de estado vacío del historial.
              <p className="ex-protocol-text">Aún no hay dictámenes. El primero lo registra el CIC.</p>
            )}
          </Card>

          <Card title="Datos del protocolo" subtitle="Expediente, evaluación, equipo, institución y pago."
            meta={<Stack direction="row" wrap align="center" gap={2}>
              <Badge label={protocol.expedientNumber} />
              <ProtocolStatusBadge status={protocol.status} />
            </Stack>}>
            <Stack gap={5}>
              <DetailSection title="Expediente">
                <Row label="Título" value={protocol.title} />
                <Row label="Diseño del estudio" value={protocol.studyDesign} />
                <Row label="Lugar de ejecución" value={protocol.executionLocation} />
                <Row label="Fecha de recepción" value={protocol.receptionDate.slice(0, 10)} />
                <Row label="Institucional" value={protocol.isInstitutional ? 'Sí' : 'No'} />
              </DetailSection>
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
                      value={<Badge tone={isExpired ? 'crit' : 'ok'} label={isExpired ? 'Expirada' : 'Vigente'} />}
                    />
                    <Row label="Fecha de emisión" value={ethicsCertificate.fechaEmision.slice(0, 10)} />
                    <Row label="Vigencia hasta" value={ethicsCertificate.fechaExpiracion.slice(0, 10)} />
                    <Stack align="start" gap={2}>
                      <Button
                        tone="ghost"
                        onClick={handleDownloadCertificate}
                        size="sm"
                        icon="sh-export"
                      >
                        Descargar constancia en PDF
                      </Button>
                    </Stack>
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
                <Row
                  label="Nivel de riesgo (CIEI)"
                  value={
                    protocol.riskLevel
                      ? (riskLevelLabels[protocol.riskLevel] ?? protocol.riskLevel)
                      : isFinalized ? 'Sin registrar' : 'Lo establece el CIEI durante la evaluación ética'
                  }
                />
                <Row
                  label="Tipo de revisión (CIEI)"
                  value={protocol.reviewType?.name ?? (isFinalized ? 'Sin registrar' : 'Lo establece el CIEI durante la evaluación ética')}
                />
              </DetailSection>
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
              <DetailSection title="Institución y modalidad">
                <Row label="Institución" value={protocol.institution?.name ?? ''} />
                <Row label="Facultad" value={protocol.faculty?.name ?? ''} />
                <Row label="Destinos" value={protocol.destinations.map((d) => d.name).join(', ')} />
                <Row label="Modalidad" value={`${protocol.modality.name} · S/ ${protocol.modality.fee.toFixed(2)}`} />
              </DetailSection>
              <DetailSection title="Pago e historia clínica">
                {protocol.reviewPurpose && <Row label="Propósito de revisión" value={protocol.reviewPurpose} />}
                {protocol.reviewDate && <Row label="Fecha de revisión (histórica)" value={protocol.reviewDate.slice(0, 10)} />}
                <Row label="Enmienda" value={protocol.isAmendment ? 'Sí' : 'No'} />
                {protocol.originalProtocol && (
                  <Row
                    label="Enmienda de"
                    value={
                      // hrl-nativo: enlace de React Router para navegar a la enmienda sin recargar.
                      <Link to={`/protocolos/${protocol.originalProtocol.id}`} className="ex-protocol-detail-link">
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
            </Stack>
          </Card>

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
    </Stack>
  )
}
