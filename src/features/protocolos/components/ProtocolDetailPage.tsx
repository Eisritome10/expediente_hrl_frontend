import { formatDateOnly } from '@/lib/date-format'
import { RECEIPT_TYPE_LABELS } from '@/lib/comprobante'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft, Check, ChevronDown, Download, TriangleAlert } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageActions } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { notify } from '@/lib/notify'
import { downloadProtocolEthicsCertificate } from '@/api/protocols'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { useAuth } from '@/hooks/useAuth'
import { useProtocol } from '@/features/protocolos/hooks/useProtocols'
import { useAllProtocolReviews } from '@/features/protocolos/hooks/useProtocolReviews'
import { useReviewDraftQuery } from '@/features/protocolos/hooks/useReviewDraft'
import { canObserveProtocol, reviewCommitteeFor } from '@/features/protocolos/components/review-wizard-model'
import { ProtocolJourney } from './ProtocolJourney'
import { staffJourneyProtocol } from './protocol-journey'
import { EthicsAssessmentDialog } from '@/features/protocolos/components/EthicsAssessmentDialog'
import { ProtocolReviewDialog } from '@/features/protocolos/components/ProtocolReviewDialog'
import { ProtocolFilesCard } from '@/features/protocolos/components/ProtocolFilesCard'
import { ProtocolReviewReportsProvider } from '@/features/protocolos/components/ProtocolReviewReportsCard'
import { ProtocolHistoryCard } from '@/features/protocolos/components/ProtocolHistoryCard'
import { CorrectionSubmissionsList } from '@/features/protocolos/components/CorrectionSubmissionsList'
import { canRegisterCorrection, registrationObservations } from './protocol-correction-submissions'
import { useProtocolSubmissions } from '@/features/protocolos/hooks/useProtocolFiles'
import { ProtocolObservations } from './ProtocolObservations'
import { ProtocolDetailTabs } from './ProtocolDetailTabs'
import { ObservationReports } from './ObservationReports'
import { ProtocolReviewTimeline } from './ProtocolReviewTimeline'
import { initialProtocolTab, partitionObservations, protocolObservationItems } from './protocol-observation-state.ts'
import { readCorrectionDraft } from '@/features/protocolos/components/protocol-correction-draft'
import { ApiError } from '@/types/common'

function Row({ label, value, mono = false }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div data-slot="protocol-detail-row" className="grid min-w-0 content-start gap-1">
      <dt data-slot="protocol-detail-label" className="font-mono text-2xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd data-slot="protocol-detail-value" className={cn('m-0 text-sm [overflow-wrap:anywhere]', mono && 'font-mono tabular-nums')}>{value || '—'}</dd>
    </div>
  )
}

function DetailCard({ title, subtitle, meta, children }: { title: string; subtitle?: string; meta?: ReactNode; children?: ReactNode }) {
  return (
    <section data-slot="protocol-detail-card" className="@container/protocol min-w-0">
      <Card>
        <CardHeader className="flex flex-wrap items-start justify-between gap-3">
          <div data-slot="protocol-detail-heading-group" className="grid min-w-0 gap-1">
            <h2 data-slot="protocol-detail-title" className="section-heading text-section font-semibold">{title}</h2>
            {subtitle && <p data-slot="protocol-detail-help" className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {meta}
        </CardHeader>
        <Separator className="mx-4 data-[orientation=horizontal]:w-auto" />
        {children && <CardContent>{children}</CardContent>}
      </Card>
    </section>
  )
}

function DetailSection({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <section data-slot="protocol-detail-section" className={cn('@container/protocol grid min-w-0 content-start gap-3', className)}>
      <h3 data-slot="protocol-detail-heading" className="section-heading text-section font-semibold">{title}</h3>
      <dl data-slot="protocol-detail-list" className="grid min-w-0 gap-x-4 gap-y-3 @min-[360px]/protocol:grid-cols-2 @min-[800px]/protocol:grid-cols-3">{children}</dl>
    </section>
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
  const submissions = useProtocolSubmissions(id ?? null, 'staff')
  const { run } = useDownloadTask()

  const [reviewAction, setReviewAction] = useState<'approve' | null>(null)
  const [ethicsDialogOpen, setEthicsDialogOpen] = useState(false)
  const targetObservation = new URLSearchParams(location.search).get('observacion')
  const [selectedTab, selectTab] = useState<{ target: string | null; value: string } | null>(null)
  const tab = selectedTab?.target === targetObservation ? selectedTab.value : null
  const setTab = (value: string) => selectTab({ target: targetObservation, value })
  const [dataOpen, setDataOpen] = useState(true)
  const dataContentId = useId()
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

  return (
    <div data-slot="protocol-detail" className="mx-auto grid w-full max-w-6xl min-w-0 gap-5 text-sm">
      <PageActions>
        <Button variant="ghost" size="icon" onClick={() => navigate(committee ? '/comite/protocolos' : '/protocolos')} aria-label="Volver a protocolos">
          <ArrowLeft aria-hidden="true" />
        </Button>
        <div data-slot="protocol-layout" className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2 [&>button]:h-auto [&>button]:min-h-11 [&>button]:max-w-full [&>button]:whitespace-normal [&>button]:text-left">
          {protocol && canAssessEthics && missingEthics && !loadingReviews && !reviewsError && (
            <Button variant="secondary" onClick={() => setEthicsDialogOpen(true)}>Realizar evaluación ética</Button>
          )}
          {protocol && canObserve && (
            <>
              <Button variant="destructive" onClick={() => navigate(`${committee ? '/comite' : '/protocolos'}/${protocol.id}/observar`)}><TriangleAlert aria-hidden="true" />{reviewDraft.data?.exists ? 'Continuar observación' : 'Observar'}</Button>
              {reviewDraft.data?.exists && <StatusBadge tone="neutral">Borrador</StatusBadge>}
              {!isObserved && <Button onClick={() => setReviewAction('approve')}><Check aria-hidden="true" />Aprobar</Button>}
            </>
          )}
          {protocol && isFinalized && !committee && (
            <Button variant="secondary" onClick={handleDownloadCertificate}><Download aria-hidden="true" />Descargar constancia CIEI</Button>
          )}
        </div>
      </PageActions>

      {protocol && (
        <header className="min-w-0 border-b border-border pb-5">
          <h2 className="text-xl font-semibold leading-snug [overflow-wrap:anywhere]">Protocolo <span className="font-mono tabular-nums">N° {protocol.expedientNumber}</span></h2>
        </header>
      )}

      {protocol && <ProtocolJourney protocol={staffJourneyProtocol(protocol, reviewsData?.data ?? protocol.reviews ?? [])} audience="staff" />}

      {isError && (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar el protocolo. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      )}

      {isPending && (
        <DetailCard title="Protocolo">
          <div data-slot="protocol-layout" className="grid min-w-0 gap-3" aria-busy="true" aria-label="Cargando protocolo">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </DetailCard>
      )}

      {protocol && (
        <>
          <ProtocolDetailTabs value={tab ?? initialProtocolTab(protocol.status, targetObservation)} onChange={setTab}
            count={partitionObservations(protocolObservationItems(reviewsData?.data ?? [])).active.length}
            observations={loadingReviews ? <p role="status">Cargando observaciones…</p> : reviewsError ? <Alert variant="destructive"><AlertDescription>No se pudieron cargar las observaciones.</AlertDescription></Alert> : <ProtocolReviewReportsProvider protocolId={protocol.id} scope="staff" status={protocol.status} reviews={reviewsData?.data ?? []}>
              {reports => <ProtocolObservations protocolId={protocol.id} expedientNumber={protocol.expedientNumber} reviews={reviewsData?.data ?? []} submissions={submissions.data ?? []} staff reports={reports} canRegister={canRegister} registrableIds={correctableObservationIds} onCorrect={observationId => navigate(`${committee ? '/comite' : '/protocolos'}/${protocol.id}/subsanar?observacion=${encodeURIComponent(observationId)}`)} />}
            </ProtocolReviewReportsProvider>}
            information={<>
          <Card>
            <CardHeader>
              <h2 data-slot="card-title" className="section-heading m-0">
                <Button type="button" variant="ghost" className="h-auto min-h-11 w-full justify-between whitespace-normal px-2 text-left font-semibold" aria-expanded={dataOpen} aria-controls={dataContentId} onClick={() => setDataOpen((value) => !value)}>
                  <span className="flex min-w-0 flex-wrap items-center gap-2">Datos del protocolo</span>
                  <span className="flex shrink-0 items-center gap-2 text-xs"><span>{dataOpen ? 'Ocultar' : 'Mostrar'}</span><ChevronDown aria-hidden="true" className={cn('size-4 shrink-0 transition-transform motion-reduce:transition-none', dataOpen && 'rotate-180')} /></span>
                </Button>
              </h2>
              <p className="px-2 text-xs text-muted-foreground">Expediente, evaluación, equipo, institución y pago.</p>
            </CardHeader>
            {dataOpen && <Separator className="mx-4 data-[orientation=horizontal]:w-auto" />}
            <CardContent id={dataContentId} hidden={!dataOpen} className={cn('min-w-0', !dataOpen && 'hidden')}>
              <div data-slot="protocol-detail-sections" className="grid min-w-0 gap-6 lg:grid-cols-2">
                <DetailSection title="Expediente" className="lg:col-span-2">
                  <Row label="Título" value={protocol.title} />
                  <Row label="Diseño del estudio" value={protocol.studyDesign} />
                  <Row label="Lugar de ejecución" value={protocol.executionLocation} />
                  <Row label="Fecha de recepción" mono value={formatDateOnly(protocol.receptionDate)} />
                  <Row label="Institucional" value={protocol.isInstitutional ? 'Sí' : 'No'} />
                </DetailSection>
                <DetailSection title="Evaluación ética" className="lg:col-span-2">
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
                      <div data-slot="protocol-layout" className="grid min-w-0 justify-items-start gap-2">
                        <Button
                          variant="secondary"
                          onClick={handleDownloadCertificate}
                          size="sm"
                          className="h-auto min-h-11 max-w-full whitespace-normal text-left"
                        >
                          <Download aria-hidden="true" />
                          Descargar constancia en PDF
                        </Button>
                      </div>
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
                      label="Documentos adjuntados"
                      value={
                        <ul data-slot="protocol-documents" className="list-disc pl-4">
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
                <DetailSection title="Institución">
                  <Row label="Institución" value={protocol.institution?.name ?? ''} />
                  <Row label="Facultad" value={protocol.faculty?.name ?? ''} />
                  <Row label="Destinos" value={protocol.destinations.map((d) => d.name).join(', ')} />
                </DetailSection>
                <DetailSection title="Pago">
                  {protocol.reviewPurpose && <Row label="Propósito de revisión" value={protocol.reviewPurpose} />}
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
                        <Link to={`/protocolos/${protocol.originalProtocol.id}`} data-slot="protocol-amendment-link" className="font-mono tabular-nums underline underline-offset-4 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">
                          {protocol.originalProtocol.expedientNumber}
                        </Link>
                      }
                    />
                  )}
                </DetailSection>
                <DetailSection title="Técnicas e Instrumentos">
                  <Row label="Uso de historias clínicas" value={protocol.usesClinicalHistory ? 'Sí' : 'No'} />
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
              </div>
            </CardContent>
          </Card>

          <ProtocolFilesCard key={protocol.id} protocolId={protocol.id} scope="staff" attachedDocuments={protocol.attachedDocuments} status={protocol.status} canUpload={canManage && !isFinalized} />
          </>}
          history={<>
          <ProtocolObservations protocolId={protocol.id} expedientNumber={protocol.expedientNumber} reviews={reviewsData?.data ?? []} submissions={submissions.data ?? []} staff history />
          <ProtocolReviewTimeline reviews={reviewsData?.data ?? []} corrections={protocol.corrections} resolvedGroups={[]} />
          <ObservationReports protocolId={protocol.id} reviewIds={(reviewsData?.data ?? []).map(review => review.id)} scope="staff" />
          <ProtocolHistoryCard title="Historial de subsanaciones y descargos">
            <CorrectionSubmissionsList key={protocol.id} protocolId={protocol.id} scope="staff" reviews={reviewsData?.data} protocolStatus={protocol.status} submissions={submissions.data} loading={submissions.isPending} isError={submissions.isError} error={submissions.error} onRetry={() => void submissions.refetch()} />
          </ProtocolHistoryCard>
          </>} />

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
    </div>
  )
}
