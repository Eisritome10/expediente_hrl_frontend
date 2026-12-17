import { ProtocolDetailTabs } from './ProtocolDetailTabs'
import { ProtocolObservations } from './ProtocolObservations'
import { initialProtocolTab, hasSubmissionInReview, partitionObservations, pendingCorrectionSummary, protocolObservationItems } from './protocol-observation-state.ts'
import { useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Grid, Icon, Skeleton, Stack } from '@hrl/core-ui'
import { PageActions } from '@/components/shared/page-header'
import { useDownloadMyCertificate } from '@/features/protocolos/hooks/useDownloadMyCertificate'
import { useMyProtocol } from '@/features/protocolos/hooks/useProtocols'
import { ProtocolJourney } from './ProtocolJourney'
import { DetailRow as Row, DetailSection, ProtocolDataCard, ProtocolDetailHero } from './ProtocolDetailLayout'
import { ProtocolFilesCard } from '@/features/protocolos/components/ProtocolFilesCard'
import { ProtocolReviewReportsProvider } from '@/features/protocolos/components/ProtocolReviewReportsCard'
import { ProtocolHistoryCard } from '@/features/protocolos/components/ProtocolHistoryCard'
import { ProtocolGeneralHistory } from '@/features/protocolos/components/ProtocolGeneralHistory'
import { ApiError } from '@/types/common'
import type { ResearcherProtocolDetail } from '@/types/entities'
import { useAuth } from '@/hooks/useAuth'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { useProtocolSubmissions } from '@/features/protocolos/hooks/useProtocolFiles'
import { useCorrectionDraftQuery } from '@/features/protocolos/hooks/useCorrectionDraft'
import { formatDateOnly } from '@/lib/date-format'
import type { Crumb } from '@/lib/navigation'
import { useShellBreadcrumbs } from '@/layouts/shell-breadcrumb.context'

const EMPTY_CRUMBS: Crumb[] = []

export function MyProtocolDetailPage() {
  useShellBreadcrumbs(EMPTY_CRUMBS)
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const download = useDownloadMyCertificate()
  const query = useMyProtocol(id ?? null)
  const isNotLinked = query.error instanceof ApiError && query.error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'
  const isNotFound = query.error instanceof ApiError && query.error.status === 404
  const finishedProtocol = query.data?.status === 'FINALIZED' ? query.data : null
  return <Grid columns={1} gap={4} data-slot="researcher-protocol-detail" className="ex-protocolo-detail">
    <PageActions>
      <Button tone="plain" className="ex-protocolo-detail__back" onClick={() => navigate('/mis-protocolos')}><Icon name="sh-arrow-right" className="ex-icon--back" />Mis protocolos</Button>
      {isDesktop && finishedProtocol && (
        <Stack direction="row" wrap align="center" justify="end" gap={2} data-slot="protocol-layout" className="ex-protocolo-detail__actions">
          <Button tone="ghost" onClick={() => download(finishedProtocol)}><Icon name="sh-export" />Descargar constancia CIEI</Button>
        </Stack>
      )}
    </PageActions>
    {isNotLinked ? <Grid columns={1} gap={2} className="ex-protocolo-detail__empty"><h2 className="ex-protocolo-detail__subtitle">Tu cuenta aún no está vinculada a un investigador</h2><p className="ex-protocolo-detail__empty-help">Comunícate con la oficina de investigación para que vinculen tu cuenta.</p></Grid>
      : isNotFound ? <Grid columns={1} gap={2} className="ex-protocolo-detail__empty"><h2 className="ex-protocolo-detail__subtitle">No encontramos este protocolo</h2><p className="ex-protocolo-detail__help">El protocolo no existe o no está asociado a tu cuenta.</p></Grid>
        : query.isError ? <Alert tone="error" action={<Button tone="plain" className="ex-protocolo-detail__button" onClick={() => void query.refetch()}>Reintentar</Button>}>No se pudo cargar el protocolo.</Alert>
          : query.isPending || !query.data ? <Grid columns={1} gap={4} role="status" aria-label="Cargando protocolo" className="ex-protocolo-detail__loading"><Skeleton height="calc(var(--space-5) + var(--space-4))" width="66.667%" /><Skeleton height="calc(var(--space-6) * 6)" /><Skeleton height="calc(var(--space-6) * 4)" /></Grid>
            : <ResearcherProtocolContent key={query.data.id} protocol={query.data} />}
  </Grid>
}

function ResearcherProtocolContent({ protocol }: { protocol: ResearcherProtocolDetail }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const download = useDownloadMyCertificate()
  const submissions = useProtocolSubmissions(protocol.id, 'mine')
  const isPrincipal = Boolean(user?.profileId && user.profileId === protocol.principalInvestigator.id)
  const draft = useCorrectionDraftQuery(protocol.id, 'mine', { touch: false })
  const [params] = useSearchParams()
  const target = params.get('observacion')
  const tabParam = params.get('pestana')
  const [selectedTab, selectTab] = useState<{ target: string | null; value: string }>({ target, value: initialProtocolTab(protocol.status, target, tabParam) })
  const tab = selectedTab.target === target ? selectedTab.value : initialProtocolTab(protocol.status, target, tabParam)
  const setTab = (value: string) => selectTab({ target, value })
  const count = partitionObservations(protocolObservationItems(protocol.reviews)).active.length
  const hasPendingSubmission = hasSubmissionInReview(submissions.data ?? [])
  const correctionSummary = pendingCorrectionSummary(protocol.reviews.flatMap((review) => review.observations))
  const canSubmit = isPrincipal && count > 0
  const [dataOpen, setDataOpen] = useState(true)
  const principalName = `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`
  return <>
    <ProtocolDetailHero
      expedientNumber={protocol.expedientNumber}
      currentCommittee={protocol.currentCommittee}
      stage={protocol.stage}
      isAmendment={protocol.isAmendment}
      title={protocol.title}
      meta={[
        { label: 'Investigador', value: principalName },
        { label: 'Recepción', value: formatDateOnly(protocol.receptionDate) },
      ]}
    />
    <ProtocolJourney protocol={{ ...protocol, hasPendingSubmission, pendingCorrections: correctionSummary.unanswered }} isPrincipal={isPrincipal} onJumpToTab={setTab} />
    {canSubmit && draft.data?.exists && <Alert action={<Button tone="ghost" className="ex-protocolo-detail__button" onClick={() => navigate(`/mis-protocolos/${protocol.id}/subsanar`)}>Continuar borrador de subsanación</Button>}>Tienes un borrador de subsanación guardado.</Alert>}
    <ProtocolDetailTabs value={tab} onChange={setTab} count={count}
      information={<>
        <ProtocolDataCard open={dataOpen} onToggle={() => setDataOpen(v => !v)} description="Expediente, evaluación, equipo y líneas.">
          <DetailSection title="Expediente" className="ex-protocolo-detail__section--wide">
            <Row wide label="Título" value={protocol.title} />
            <Row label="Diseño del estudio" value={protocol.editableValues.studyDesign} />
            <Row label="Lugar de ejecución" value={protocol.editableValues.executionLocation} />
            <Row label="Fecha de recepción" mono value={formatDateOnly(protocol.receptionDate)} />
            <Row label="Enmienda" value={protocol.isAmendment ? 'Sí' : 'No'} />
            {protocol.originalProtocol && (
              <Row label="Enmienda de" mono value={protocol.originalProtocol.expedientNumber} />
            )}
          </DetailSection>
          <DetailSection title="Evaluación ética" className="ex-protocolo-detail__section--wide">
            <Row label="Consentimiento informado" value={protocol.editableValues.informedConsent ? 'Sí' : 'No'} />
            {protocol.editableValues.usesClinicalHistory && (
              <Row label="Certificado de buenas prácticas" value={protocol.editableValues.goodPracticesCertificate ? 'Sí' : 'No'} />
            )}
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
            <Row
              label="Tipo de revisión (CIEI)"
              value={protocol.reviewType?.name ?? (protocol.status === 'FINALIZED' ? 'Sin registrar' : 'Pendiente')}
            />
          </DetailSection>
          <DetailSection title="Equipo y líneas">
            <Row wide label="Investigador principal" value={principalName} />
            <Row label="Línea HRL" value={protocol.editableValues.hrlResearchLine.name} />
            <Row label="Línea Meta 2030" value={protocol.editableValues.meta2030ResearchLine.name} />
          </DetailSection>
          <DetailSection title="Técnicas e Instrumentos">
            <Row wide={!protocol.editableValues.usesClinicalHistory} label="Uso de historias clínicas" value={protocol.editableValues.usesClinicalHistory ? 'Sí' : 'No'} />
            {protocol.editableValues.usesClinicalHistory && (
              <Row label="Requiere revisión de HC de estadística" value={protocol.editableValues.requiresClinicalHistoryReview ? 'Sí' : 'No'} />
            )}
          </DetailSection>
        </ProtocolDataCard>
        <ProtocolFilesCard key={protocol.id} protocolId={protocol.id} scope="mine" attachedDocuments={protocol.attachedDocuments} status={protocol.status} canUpload={false} />
      </>}
      observations={
        <ProtocolHistoryCard title="Observaciones" summary={`${count} ${count === 1 ? 'activa' : 'activas'}`}>
          <ProtocolReviewReportsProvider protocolId={protocol.id} scope="mine" status={protocol.status} reviews={protocol.reviews}>
            {reports => <ProtocolObservations protocolId={protocol.id} expedientNumber={protocol.expedientNumber} reviews={protocol.reviews} submissions={submissions.data ?? []} protocolStatus={protocol.status} hideTitle reports={reports} onCorrect={isPrincipal ? observationId => navigate(`/mis-protocolos/${protocol.id}/subsanar?observacion=${encodeURIComponent(observationId)}`) : undefined} onCorrectAll={isPrincipal ? () => navigate(`/mis-protocolos/${protocol.id}/subsanar`) : undefined} />}
          </ProtocolReviewReportsProvider>
        </ProtocolHistoryCard>
      }
      history={
        <ProtocolHistoryCard title="Historial">
          <ProtocolReviewReportsProvider protocolId={protocol.id} scope="mine" status={protocol.status} reviews={protocol.reviews}>
            {reports => <ProtocolGeneralHistory scope="mine" protocol={protocol} reviews={protocol.reviews}
              reviewsLoading={false} reviewsError={false} onRetryReviews={() => undefined}
              submissions={submissions.data ?? []} submissionsLoading={submissions.isPending} submissionsError={submissions.isError}
              onRetrySubmissions={() => void submissions.refetch()} reports={reports} committee={false} />}
          </ProtocolReviewReportsProvider>
        </ProtocolHistoryCard>
      } />
    {!isDesktop && protocol.status === 'FINALIZED' && (
      <div className="ex-protocolo-detail__fab-bar" data-slot="protocol-detail-mobile-cta">
        <Button tone="ghost" onClick={() => download(protocol)}><Icon name="sh-export" />Descargar constancia CIEI</Button>
      </div>
    )}
  </>
}
