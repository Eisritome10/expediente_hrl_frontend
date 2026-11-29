import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom'
import { Alert, Badge, Button, Card, Icon, PageActions, Skeleton, Stack } from '@hrl/core-ui'
import { notify } from '@/lib/notify'
import { downloadProtocolEthicsCertificate } from '@/api/protocols'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { useAuth } from '@/hooks/useAuth'
import { useProtocol } from '@/hooks/useProtocols'
import { useAllProtocolReviews } from '@/hooks/useProtocolReviews'
import { ProtocolStatusBadge } from '@/pages/protocols/ProtocolStatusBadge'
import { ProtocolCommitteeBadge } from '@/pages/protocols/ProtocolCommitteeBadge'
import { EthicsAssessmentDialog } from '@/pages/protocols/EthicsAssessmentDialog'
import { ProtocolReviewDialog } from '@/pages/protocols/ProtocolReviewDialog'
import { ProtocolCorrectDialog } from '@/pages/protocols/ProtocolCorrectDialog'
import { PendingObservationPanel } from '@/pages/protocols/PendingObservationPanel'
import { pendingReviews } from '@/pages/protocols/pending-reviews'
import { ProtocolReviewTimeline } from '@/pages/protocols/ProtocolReviewTimeline'
import { ProtocolHistoryCard } from '@/pages/protocols/ProtocolHistoryCard'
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
  const roles = Array.from(new Set([...(user?.roles ?? []), ...(user?.role ? [user.role] : [])]))
  const canManage = roles.includes('SUPERADMIN') || roles.includes('ADMIN')
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { data: protocol, isPending, isError, error } = useProtocol(id ?? null)
  const { data: reviewsData, isPending: loadingReviews, isError: reviewsError } = useAllProtocolReviews(id ?? null)
  const { run } = useDownloadTask()

  const [reviewAction, setReviewAction] = useState<'observe' | 'approve' | null>(null)
  const [ethicsDialogOpen, setEthicsDialogOpen] = useState(false)
  const autoOpenedFor = useRef<string | null>(null)
  const [correctionDraft, setCorrectionDraft] = useState<ProtocolCorrectionDraft | undefined>(() => readCorrectionDraft(location.state))
  const [selectedObservationId, setSelectedObservationId] = useState<string | undefined>(() => readCorrectionDraft(location.state)?.observationId)
  const [correctDialogOpen, setCorrectDialogOpen] = useState(() => readCorrectionDraft(location.state) !== undefined)

  useEffect(() => {
    if (readCorrectionDraft(location.state)) navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    if (committee && error instanceof ApiError && error.status === 404) navigate('/comite/protocolos', { replace: true })
  }, [committee, error, navigate])

  const isObserved = protocol?.status === 'CIC_OBSERVED' || protocol?.status === 'CIEI_OBSERVED'
  const isFinalized = protocol?.status === 'FINALIZED'
  const canCorrect = canManage || (roles.includes('CIC') && protocol?.status === 'CIC_OBSERVED') || (roles.includes('CIEI') && protocol?.status === 'CIEI_OBSERVED')

  const ethicsCertificate = protocol?.ethicsCertificate ?? null
  const isExpired = ethicsCertificate
    ? ethicsCertificate.status === 'EXPIRADO' || new Date(ethicsCertificate.expiresAt) < new Date()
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

  const canAssessEthics = cicClosed && !isFinalized && (roles.includes('CIEI') || roles.includes('SUPERADMIN'))
  const missingEthics = Boolean(cicClosed && !isFinalized && protocol && (!protocol.riskLevel || !protocol.reviewType))
  useEffect(() => {
    if (protocol && canAssessEthics && missingEthics && !loadingReviews && !reviewsError && autoOpenedFor.current !== protocol.id) {
      autoOpenedFor.current = protocol.id
      setEthicsDialogOpen(true)
    }
  }, [protocol, canAssessEthics, missingEthics, loadingReviews, reviewsError])

  const pending = pendingReviews(protocol?.status, reviewsData?.data ?? [])
  const pendingItems = pending.flatMap((review) => review.observations.map((observation) => ({
    ...review, observations: [observation], observationId: observation.id ?? undefined,
  })))
  const pendingObservation = pendingItems.find((item) => item.observationId === selectedObservationId) ?? null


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
        <Button tone="ghost" onClick={() => navigate(committee ? '/comite/protocolos' : '/protocolos')} aria-label="Volver a protocolos">
          <Icon name="sh-arrow-right" className="ex-protocol-chevron-back" />
        </Button>
        <Stack direction="row" align="center" justify="end" gap={2} wrap className="ex-protocol-heading-actions">
          {protocol && canAssessEthics && missingEthics && !loadingReviews && !reviewsError && (
            <Button tone="ghost" onClick={() => setEthicsDialogOpen(true)}>Realizar evaluación ética</Button>
          )}
          {protocol && !isFinalized && !loadingReviews && !reviewsError && !missingEthics && (roles.includes('SUPERADMIN') || roles.includes(cicClosed ? 'CIEI' : 'CIC')) && (
            <>
              <Button tone="ghost" icon="sh-crit" onClick={() => setReviewAction('observe')}>Observar</Button>
              {!isObserved && <Button icon="sh-ok" onClick={() => setReviewAction('approve')}>Aprobar</Button>}
            </>
          )}
          {protocol && isFinalized && !committee && (
            <Button tone="ghost" icon="sh-export" onClick={handleDownloadCertificate}>Descargar constancia CIEI</Button>
          )}
        </Stack>
      </PageActions>

      {protocol && <Stack direction="row" align="center" gap={2}><span className="ex-protocol-label">N° de expediente</span><Badge label={protocol.expedientNumber} /></Stack>}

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
          {isObserved && loadingReviews && <Skeleton width="100%" height="96px" />}
          {isObserved && reviewsError && <Alert tone="error">No se pudieron cargar las observaciones. Actualiza la página para intentarlo nuevamente.</Alert>}
          {isObserved && !loadingReviews && !reviewsError && (pendingItems.length ? pendingItems.map((observation) => (
            <PendingObservationPanel key={observation.observationId ?? observation.id} observation={observation} committeeView={committee}
              onCorrect={canCorrect && observation.observationId ? () => { setSelectedObservationId(observation.observationId); setCorrectionDraft(undefined); setCorrectDialogOpen(true) } : undefined} />
          )) : <PendingObservationPanel observation={null} committeeView={committee} />)}

          <ProtocolHistoryCard title="Historial de dictámenes">
            {loadingReviews ? (
              <Stack gap={3}>
                <Skeleton width="33%" />
                <Skeleton width="66%" />
              </Stack>
            ) : (reviewsData && reviewsData.data.length > 0) || protocol.corrections.length > 0 ? (
              <ProtocolReviewTimeline
                reviews={reviewsData?.data ?? []}
                corrections={protocol.corrections}
                pendingIds={pending.map((review) => review.id)}
              />
            ) : (
              // hrl-nativo: texto de estado vacío del historial.
              <p className="ex-protocol-text">Aún no hay dictámenes. El primero lo registra el CIC.</p>
            )}
          </ProtocolHistoryCard>

          <Card title="Datos del protocolo" subtitle="Expediente, evaluación, equipo, institución y pago."
            meta={<Stack direction="row" wrap align="center" gap={2}>
              <Badge label={protocol.expedientNumber} />
              {missingEthics ? <Badge tone="warn" label="Falta evaluación ética" /> : <ProtocolStatusBadge status={protocol.status} />}
              <Stack direction="row" align="center" gap={1}>
                {/* hrl-nativo: etiqueta textual del comité junto al estado del protocolo. */}
                <span>Comité:</span>
                <ProtocolCommitteeBadge currentCommittee={protocol.currentCommittee} />
              </Stack>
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
                    <Row label="Codificación del documento" value={ethicsCertificate.documentCode} />
                    <Row label="Código de Inscripción" value={ethicsCertificate.registrationCode} />
                    <Row
                      label="Estado de constancia"
                      value={<Badge tone={isExpired ? 'crit' : 'ok'} label={isExpired ? 'Expirada' : 'Vigente'} />}
                    />
                    <Row label="Fecha de emisión" value={ethicsCertificate.issuedAt.slice(0, 10)} />
                    <Row label="Vigencia hasta" value={ethicsCertificate.expiresAt.slice(0, 10)} />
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
                {Boolean(protocol.attachedDocuments?.length) && (
                  <Row
                    label="Documentos adjuntados"
                    value={
                      <ul>
                        {protocol.attachedDocuments.map((document) => <li key={document}>{document}</li>)}
                      </ul>
                    }
                  />
                )}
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
              <DetailSection title="Pago, Técnicas e Instrumentos">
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

          {ethicsDialogOpen && canAssessEthics && <EthicsAssessmentDialog protocol={protocol} onClose={() => setEthicsDialogOpen(false)} />}

          <ProtocolReviewDialog
            action={reviewAction}
            onClose={() => setReviewAction(null)}
            protocol={protocol}
            cicClosed={cicClosed}
          />

          <ProtocolCorrectDialog
            open={correctDialogOpen && isObserved}
            onClose={() => {
              setCorrectDialogOpen(false)
              setCorrectionDraft(undefined)
              setSelectedObservationId(undefined)
            }}
            draft={correctionDraft}
            observationId={selectedObservationId}
            protocol={protocol}
            observation={pendingObservation}
          />
        </>
      )}
    </Stack>
  )
}
