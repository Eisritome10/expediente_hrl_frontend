import { formatDateOnly } from '@/lib/date-format'
import { RECEIPT_TYPE_LABELS } from '@/lib/comprobante'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom'
import { Alert, Button, Grid, Icon, Skeleton, Stack } from '@hrl/core-ui'
import { PageActions } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { notify } from '@/lib/notify'
import { downloadProtocolEthicsCertificate } from '@/api/protocols'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { useAuth } from '@/hooks/useAuth'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { useProtocol } from '@/features/protocolos/hooks/useProtocols'
import { useAllProtocolReviews } from '@/features/protocolos/hooks/useProtocolReviews'
import { useReviewDraftQuery } from '@/features/protocolos/hooks/useReviewDraft'
import { canObserveProtocol, observeBlockMessage, reviewCommitteeFor } from '@/features/protocolos/components/review-wizard-model'
import { canEditProtocol } from './protocol-edit-access'
import { DetailRow as Row, DetailSection, ProtocolDataCard, ProtocolDetailHero } from './ProtocolDetailLayout'
import { ProtocolJourney } from './ProtocolJourney'
import { staffJourneyProtocol } from './protocol-journey'
import { EthicsAssessmentDialog } from '@/features/protocolos/components/EthicsAssessmentDialog'
import { ProtocolReviewDialog } from '@/features/protocolos/components/ProtocolReviewDialog'
import { ProtocolFilesCard } from '@/features/protocolos/components/ProtocolFilesCard'
import { ProtocolReviewReportsProvider } from '@/features/protocolos/components/ProtocolReviewReportsCard'
import { ProtocolHistoryCard } from '@/features/protocolos/components/ProtocolHistoryCard'
import { ProtocolGeneralHistory } from '@/features/protocolos/components/ProtocolGeneralHistory'
import { canUploadProtocolFiles } from './protocol-file-rules'
import { canRegisterCorrection, registrationObservations } from './protocol-correction-submissions'
import { useProtocolSubmissions } from '@/features/protocolos/hooks/useProtocolFiles'
import { ProtocolObservations } from './ProtocolObservations'
import { ProtocolDetailTabs } from './ProtocolDetailTabs'
import { initialProtocolTab, partitionObservations, protocolObservationItems } from './protocol-observation-state.ts'
import type { Crumb } from '@/lib/navigation'
import { useShellBreadcrumbs } from '@/layouts/shell-breadcrumb.context'
import { readCorrectionDraft } from '@/features/protocolos/components/protocol-correction-draft'
import { ApiError } from '@/types/common'

function DetailCard({ title, subtitle, meta, children }: { title: string; subtitle?: string; meta?: ReactNode; children?: ReactNode }) {
  return (
    <section data-slot="protocol-detail-card" className="ex-protocolo-detail__card">
      {/* hrl-nativo: Card no reenvía los atributos y encabezados de esta composición. */}
      <section className="ex-surface ex-protocolo-detail__surface">
        <Stack as="header" direction="row" wrap justify="between" align="start" gap={3} className="ex-protocolo-detail__card-header">
          <Grid columns={1} gap={1} data-slot="protocol-detail-heading-group" className="ex-protocolo-detail__heading-group">
            <h2 data-slot="protocol-detail-title" className="ex-protocolo-detail__subtitle ex-protocolo-detail__subtitle--accent">{title}</h2>
            {subtitle && <p data-slot="protocol-detail-help" className="ex-protocolo-detail__help">{subtitle}</p>}
          </Grid>
          {meta}
        </Stack>
        <hr className="ex-protocolo-history__separator" />
        {children && <div className="ex-protocolo-detail__body">{children}</div>}
      </section>
    </section>
  )
}

const riskLevelLabels: Record<string, string> = {
  NO_RISK: 'Sin riesgo',
  MINIMAL_RISK: 'Riesgo mínimo',
  MODERATE_RISK: 'Riesgo moderado',
  HIGH_RISK: 'Alto riesgo',
}

const EMPTY_CRUMBS: Crumb[] = []

export function ProtocolDetailPage({ committee = false }: { committee?: boolean }) {
  const { user } = useAuth()
  const roles = Array.from(new Set([...(user?.roles ?? []), ...(user?.role ? [user.role] : [])]))
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const isDesktop = useIsDesktop()
  const { data: protocol, isPending, isError, error } = useProtocol(id ?? null)
  const { data: reviewsData, isPending: loadingReviews, isError: reviewsError, refetch: refetchReviews } = useAllProtocolReviews(id ?? null)
  const submissions = useProtocolSubmissions(id ?? null, 'staff')
  const { run } = useDownloadTask()

  const [reviewAction, setReviewAction] = useState<'approve' | null>(null)
  const [ethicsDialogOpen, setEthicsDialogOpen] = useState(false)
  const targetObservation = new URLSearchParams(location.search).get('observacion')
  const tabParam = new URLSearchParams(location.search).get('pestana')
  const [selectedTab, selectTab] = useState<{ target: string | null; value: string } | null>(null)
  const tab = selectedTab?.target === targetObservation ? selectedTab.value : null
  const setTab = (value: string) => selectTab({ target: targetObservation, value })
  const activeTab = tab ?? (protocol ? initialProtocolTab(protocol.status, targetObservation, tabParam) : 'information')
  const [dataOpen, setDataOpen] = useState(true)
  const autoOpenedFor = useRef<string | null>(null)
  useEffect(() => {
    const draft = readCorrectionDraft(location.state)
    if (draft && id) {
      navigate(`${committee ? '/comite' : '/protocolos'}/${id}/subsanar${draft.observationId ? `?observacion=${draft.observationId}` : ''}`, {
        replace: true, state: { correctionDraft: draft },
      })
    }
  }, [committee, id, location.state, navigate])

  useEffect(() => {
    if (committee && error instanceof ApiError && error.status === 404) navigate('/comite/protocolos', { replace: true })
  }, [committee, error, navigate])

  const isObserved = protocol?.status === 'CIC_OBSERVED' || protocol?.status === 'CIEI_OBSERVED'
  const isFinalized = protocol?.status === 'FINALIZED'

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
  const reviewCommittee = reviewCommitteeFor(cicClosed)
  const canObserve = Boolean(protocol && !isFinalized && !loadingReviews && !reviewsError && !missingEthics && canObserveProtocol(roles, cicClosed))
  // Con observaciones sin resolver no se ofrece un nuevo dictamen observado; se muestra el motivo.
  const observeBlock = loadingReviews || reviewsError ? null : observeBlockMessage(reviewsData?.data ?? [])
  const reviewDraft = useReviewDraftQuery(protocol?.id ?? null, reviewCommittee, { enabled: canObserve })
  useEffect(() => {
    if (protocol && canAssessEthics && missingEthics && !loadingReviews && !reviewsError && autoOpenedFor.current !== protocol.id) {
      autoOpenedFor.current = protocol.id
      setEthicsDialogOpen(true)
    }
  }, [protocol, canAssessEthics, missingEthics, loadingReviews, reviewsError])

  const registrationReady = !isError && !isPending && !loadingReviews && !reviewsError && submissions.isSuccess
  const correctableObservationIds = new Set(registrationObservations(protocol?.status, reviewsData?.data ?? [], submissions.data ?? []).registrable.map((observation) => observation.id))
  const canRegister = registrationReady && canRegisterCorrection(protocol?.status, roles)
    && correctableObservationIds.size > 0

  useShellBreadcrumbs(EMPTY_CRUMBS)

  // El pago de revisión se registra al crear el protocolo; enmienda y convenio quedan exonerados.
  const paymentValue: ReactNode = (() => {
    if (!protocol) return ''
    if (protocol.isAmendment || protocol.agreement) return 'Exonerado (S/ 0.00)'
    if (protocol.reviewPayment != null) {
      const comprobante = [RECEIPT_TYPE_LABELS[protocol.receiptType ?? ''], protocol.reviewReceipt].filter(Boolean).join(' ')
      return `S/ ${protocol.reviewPayment.toFixed(2)}${comprobante ? ` (${comprobante})` : ''}`
    }
    return 'No registrado'
  })()

  const reviewItems = useMemo(() => protocolObservationItems(reviewsData?.data ?? []), [reviewsData?.data])
  const observationCounts = useMemo(() => partitionObservations(reviewItems), [reviewItems])
  const pendingSubmission = useMemo(
    () => (submissions.data ?? []).some((submission) => submission.observations.some((observation) => observation.status === 'IN_REVIEW')),
    [submissions.data],
  )

  const canEdit = Boolean(protocol && canEditProtocol(roles, protocol.status, protocol.currentCommittee))
  const actionButtons = protocol && (
    <>
      {canEdit && (
        <Button tone="ghost" onClick={() => navigate(`${committee ? '/comite' : '/protocolos'}/${protocol.id}/editar`)}><Icon name="sh-pencil" />Editar protocolo</Button>
      )}
      {canAssessEthics && missingEthics && !loadingReviews && !reviewsError && (
        <Button tone="ghost" onClick={() => setEthicsDialogOpen(true)}>Realizar evaluación ética</Button>
      )}
      {canObserve && (
        <>
          {observeBlock
            ? <p className="ex-protocolo-detail__action-note">{observeBlock}</p>
            : <Button tone="danger" onClick={() => navigate(`${committee ? '/comite' : '/protocolos'}/${protocol.id}/observar`)}><Icon name="sh-warn" />{reviewDraft.data?.exists ? 'Continuar observación' : 'Observar'}</Button>}
          {!observeBlock && reviewDraft.data?.exists && <StatusBadge tone="neutral">Borrador</StatusBadge>}
          {!isObserved && <Button onClick={() => setReviewAction('approve')}><Icon name="sh-check" />Aprobar</Button>}
        </>
      )}
      {isFinalized && !committee && (
        <Button tone="ghost" onClick={handleDownloadCertificate}><Icon name="sh-export" />Descargar constancia CIEI</Button>
      )}
    </>
  )

  return (
    <Grid columns={1} gap={4} data-slot="protocol-detail" className="ex-protocolo-detail">
      <PageActions>
        <Button type="button" tone="plain" className="ex-protocolo-detail__back" onClick={() => navigate(committee ? '/comite/protocolos' : '/protocolos')}>
          <Icon name="sh-arrow-right" className="ex-icon--back" />
          <span>{isDesktop ? 'Volver a protocolos' : 'Protocolos'}</span>
        </Button>
        {isDesktop && actionButtons && (
          <Stack direction="row" wrap align="center" justify="end" gap={2} data-slot="protocol-layout" className="ex-protocolo-detail__actions">
            {actionButtons}
          </Stack>
        )}
      </PageActions>

      {protocol && (
        <ProtocolDetailHero
          expedientNumber={protocol.expedientNumber}
          currentCommittee={protocol.currentCommittee}
          stage={protocol.stage}
          isAmendment={protocol.isAmendment}
          title={protocol.title}
          meta={[
            { label: 'Investigador', value: `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}` },
            { label: 'Modalidad', value: protocol.modality.name },
            { label: 'Institución', value: protocol.institution?.name ?? 'Institucional (HRL)' },
            { label: 'Recepción', value: formatDateOnly(protocol.receptionDate) },
          ]}
        />
      )}

      {protocol && <ProtocolJourney protocol={staffJourneyProtocol(protocol, reviewsData?.data ?? protocol.reviews ?? [], pendingSubmission)} audience="staff" onJumpToTab={setTab} />}

      {isError && (
        <Alert tone="error">No se pudo cargar el protocolo. Verifica tu conexión e intenta nuevamente.</Alert>
      )}

      {isPending && (
        <DetailCard title="Protocolo">
          <Grid columns={1} gap={3} data-slot="protocol-layout" className="ex-protocolo-detail__loading" aria-busy="true" aria-label="Cargando protocolo">
            <Skeleton height="var(--space-4)" width="33.333%" />
            <Skeleton height="var(--space-4)" width="66.667%" />
            <Skeleton height="var(--space-4)" width="50%" />
          </Grid>
        </DetailCard>
      )}

      {protocol && (
        <>
          <ProtocolDetailTabs value={activeTab} onChange={setTab}
            count={observationCounts.active.length}
            observations={
              <ProtocolHistoryCard
                title="Observaciones"
                summary={loadingReviews ? undefined : `${observationCounts.active.length} ${observationCounts.active.length === 1 ? 'activa' : 'activas'}`}
              >
                {loadingReviews ? <p role="status" className="ex-protocolo-detail__status">Cargando observaciones…</p>
                  : reviewsError ? <Alert tone="error">No se pudieron cargar las observaciones.</Alert>
                  : <ProtocolReviewReportsProvider protocolId={protocol.id} scope="staff" status={protocol.status} reviews={reviewsData?.data ?? []}>
                      {reports => <ProtocolObservations protocolId={protocol.id} expedientNumber={protocol.expedientNumber} reviews={reviewsData?.data ?? []} submissions={submissions.data ?? []} protocolStatus={protocol.status} staff committee={committee} hideTitle reports={reports} canRegister={canRegister} registrableIds={correctableObservationIds} onCorrect={observationId => navigate(`${committee ? '/comite' : '/protocolos'}/${protocol.id}/subsanar?observacion=${encodeURIComponent(observationId)}`)} />}
                    </ProtocolReviewReportsProvider>}
              </ProtocolHistoryCard>
            }
            information={<>
          <ProtocolDataCard open={dataOpen} onToggle={() => setDataOpen(v => !v)} description="Expediente, evaluación, equipo, institución y pago.">
                <DetailSection title="Expediente" className="ex-protocolo-detail__section--wide">
                  <Row wide label="Título" value={protocol.title} />
                  <Row label="Diseño del estudio" value={protocol.studyDesign} />
                  <Row label="Lugar de ejecución" value={protocol.executionLocation} />
                  <Row label="Fecha de recepción" mono value={formatDateOnly(protocol.receptionDate)} />
                  <Row label="Institucional" value={protocol.isInstitutional ? 'Sí' : 'No'} />
                </DetailSection>
                <DetailSection title="Evaluación ética" className="ex-protocolo-detail__section--wide">
                  {protocol.usesClinicalHistory && (
                    <Row label="Certificado de buenas prácticas" value={protocol.goodPracticesCertificate ? 'Sí' : 'No'} />
                  )}
                  {ethicsCertificate ? (
                    <>
                      <Row label="Codificación del documento" mono value={ethicsCertificate.documentCode} />
                      <Row label="Código de Inscripción" mono value={ethicsCertificate.registrationCode} />
                      <Row
                        label="Estado de constancia"
                        value={<StatusBadge tone={isExpired ? 'danger' : 'success'}>{isExpired ? 'Expirada' : 'Vigente'}</StatusBadge>}
                      />
                      <Row label="Fecha de emisión" mono value={formatDateOnly(ethicsCertificate.issuedAt)} />
                      <Row label="Vigencia hasta" mono value={formatDateOnly(ethicsCertificate.expiresAt)} />
                      <Grid columns={1} gap={2} data-slot="protocol-layout" className="ex-protocolo-detail__download">
                        <Button
                          tone="ghost"
                          onClick={handleDownloadCertificate}
                          size="sm"
                          className="ex-protocolo-detail__button"
                        >
                          <Icon name="sh-export" />
                          Descargar constancia en PDF
                        </Button>
                      </Grid>
                    </>
                  ) : (
                    // Datos históricos: ya no se piden al registrar, pero los protocolos antiguos pueden tenerlos.
                    protocol.hasEthicsCertificate && (
                      <Row
                        label="Constancia ética"
                        mono
                        value={[protocol.ethicsCertificateId, formatDateOnly(protocol.ethicsCertificateDate ?? '')].filter(Boolean).join(', ')}
                      />
                    )
                  )}
                  {protocol.informedConsent && <Row label="Consentimiento informado" value="Sí" />}
                  {Boolean(protocol.attachedDocuments?.length) && (
                    <Row
                      wide
                      label="Documentos adjuntados"
                      value={
                        <ul data-slot="protocol-documents" className="ex-protocolo-detail__documents">
                          {protocol.attachedDocuments.map((document, index) => <li key={`${document}#${index}`}>{document}</li>)}
                        </ul>
                      }
                    />
                  )}
                  {protocol.riskLevel || protocol.reviewType ? (
                    <>
                      <Row
                        label="Nivel de riesgo (CIEI)"
                        value={
                          protocol.riskLevel
                            ? (riskLevelLabels[protocol.riskLevel] ?? protocol.riskLevel)
                            : isFinalized ? 'Sin registrar' : 'Pendiente'
                        }
                      />
                      <Row
                        label="Tipo de revisión (CIEI)"
                        value={protocol.reviewType?.name ?? (isFinalized ? 'Sin registrar' : 'Pendiente')}
                      />
                    </>
                  ) : (
                    <Row
                      wide
                      label="Evaluación ética (CIEI)"
                      value={isFinalized ? 'Sin registrar' : 'Pendiente — la establece el CIEI durante la evaluación ética'}
                    />
                  )}
                </DetailSection>
                <DetailSection title="Equipo y líneas">
                  <Row
                    wide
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
                <DetailSection title="Institución">
                  <Row wide label="Institución" value={protocol.institution?.name ?? 'Institucional (HRL)'} />
                  <Row label="Facultad" value={protocol.faculty?.name ?? ''} />
                  <Row label="Destinos" value={protocol.destinations.map((d) => d.name).join(', ')} />
                </DetailSection>
                <DetailSection title="Pago">
                  {protocol.reviewPurpose && <Row wide label="Propósito de revisión" value={protocol.reviewPurpose} />}
                  <Row label="Modalidad" mono value={`${protocol.modality.name} · S/ ${protocol.modality.fee.toFixed(2)}`} />
                  <Row
                    label="Convenio"
                    value={protocol.agreement ? `Sí: ${protocol.agreement.name}` : protocol.isAgreement ? 'Sí' : 'No'}
                  />
                  <Row label="Pago de revisión" mono value={paymentValue} />
                  {protocol.reviewDate && <Row label="Fecha de revisión (histórica)" mono value={formatDateOnly(protocol.reviewDate)} />}
                  <Row label="Enmienda" value={protocol.isAmendment ? 'Sí' : 'No'} />
                  {protocol.originalProtocol && (
                    <Row
                      label="Enmienda de" mono
                      value={
                        <Link to={`/protocolos/${protocol.originalProtocol.id}`} data-slot="protocol-amendment-link" className="ex-protocolo-detail__amendment">
                          {protocol.originalProtocol.expedientNumber}
                        </Link>
                      }
                    />
                  )}
                </DetailSection>
                <DetailSection title="Técnicas e Instrumentos">
                  <Row wide={!protocol.usesClinicalHistory || protocol.requiresClinicalHistoryReview} label="Uso de historias clínicas" value={protocol.usesClinicalHistory ? 'Sí' : 'No'} />
                  {protocol.usesClinicalHistory && (
                    <Row label="Requiere revisión de HC de estadística" value={protocol.requiresClinicalHistoryReview ? 'Sí' : 'No'} />
                  )}
                  {protocol.usesClinicalHistory && protocol.requiresClinicalHistoryReview && (
                    <Row
                      label="Detalle de HC de estadística"
                      mono
                      value={protocol.clinicalHistoryReviewAmount === 0 ||
                        ((protocol.isAgreement || protocol.agreement || protocol.isAmendment) &&
                          !protocol.clinicalHistoryReceiptType && !protocol.clinicalHistoryReceiptNumber)
                        ? 'Exonerado (S/ 0.00)'
                        : `S/ ${(protocol.clinicalHistoryReviewAmount ?? 0).toFixed(2)}${
                          protocol.clinicalHistoryReceiptType || protocol.clinicalHistoryReceiptNumber
                            ? ` (${[RECEIPT_TYPE_LABELS[protocol.clinicalHistoryReceiptType ?? ''], protocol.clinicalHistoryReceiptNumber].filter(Boolean).join(' ')})` : ''}`}
                    />
                  )}
                </DetailSection>
          </ProtocolDataCard>

          <ProtocolFilesCard key={protocol.id} protocolId={protocol.id} scope="staff" attachedDocuments={protocol.attachedDocuments} status={protocol.status} canUpload={canUploadProtocolFiles(user ?? null, protocol.status, protocol.currentCommittee)} hasPendingSubmission={pendingSubmission} onOpenObservations={() => setTab('observations')} />
          </>}
          history={<>
            <ProtocolHistoryCard title="Historial">
              <ProtocolReviewReportsProvider protocolId={protocol.id} scope="staff" status={protocol.status} reviews={reviewsData?.data ?? []}>
                {reports => <ProtocolGeneralHistory
                  protocol={protocol}
                  reviews={reviewsData?.data ?? []}
                  reviewsLoading={loadingReviews}
                  reviewsError={reviewsError}
                  onRetryReviews={() => void refetchReviews()}
                  submissions={submissions.data ?? []}
                  submissionsLoading={submissions.isPending}
                  submissionsError={submissions.isError}
                  onRetrySubmissions={() => void submissions.refetch()}
                  reports={reports}
                  committee={committee}
                />}
              </ProtocolReviewReportsProvider>
            </ProtocolHistoryCard>
          </>} />

          {!isDesktop && actionButtons && (
            <div className="ex-protocolo-detail__fab-bar" data-slot="protocol-detail-mobile-cta">
              {actionButtons}
            </div>
          )}

          {ethicsDialogOpen && canAssessEthics && <EthicsAssessmentDialog protocol={protocol} onClose={() => setEthicsDialogOpen(false)} />}

          <ProtocolReviewDialog
            key={`review-${protocol.id}`}
            action={reviewAction}
            onClose={() => setReviewAction(null)}
            protocol={protocol}
            cicClosed={cicClosed}
          />


        </>
      )}
    </Grid>
  )
}
