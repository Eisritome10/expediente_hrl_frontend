import { ProtocolDetailTabs } from './ProtocolDetailTabs'
import { ProtocolObservations } from './ProtocolObservations'
import { ObservationReports } from './ObservationReports'
import { initialProtocolTab, partitionObservations, protocolObservationItems } from './protocol-observation-state.ts'
import { useState, useMemo } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Grid, Icon, Skeleton, Stack } from '@hrl/core-ui'
import { PageActions } from '@/components/shared/page-header'
import { useDownloadMyCertificate } from '@/features/protocolos/hooks/useDownloadMyCertificate'
import { useMyProtocol } from '@/features/protocolos/hooks/useProtocols'
import { ProtocolJourney } from './ProtocolJourney'
import { ApiError } from '@/types/common'
import type { ResearcherProtocolDetail } from '@/types/entities'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolSubmissions } from '@/features/protocolos/hooks/useProtocolFiles'
import { useCorrectionDraftQuery } from '@/features/protocolos/hooks/useCorrectionDraft'
import { ResearcherProtocolFiles } from './ResearcherProtocolFiles'
import { CorrectionSubmissionsList } from './CorrectionSubmissionsList'
import { buildProtocolDetailBreadcrumbs, PROTOCOL_DETAIL_TAB_LABELS } from '@/lib/navigation'
import { useShellBreadcrumbs } from '@/layouts/shell-breadcrumb.context'

export function MyProtocolDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const query = useMyProtocol(id ?? null)
  const isNotLinked = query.error instanceof ApiError && query.error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'
  const isNotFound = query.error instanceof ApiError && query.error.status === 404
  return <Grid columns={1} gap={5} data-slot="researcher-protocol-detail" className="ex-protocolo-detail ex-protocolo-detail--researcher">
    <PageActions><Button tone="plain" className="ex-protocolo-detail__button" onClick={() => navigate('/mis-protocolos')}><Icon name="sh-arrow-right" className="ex-icon--back" />Mis protocolos</Button></PageActions>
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
  const download = useDownloadMyCertificate()
  const submissions = useProtocolSubmissions(protocol.id, 'mine')
  const isPrincipal = Boolean(user?.profileId && user.profileId === protocol.principalInvestigator.id)
  const draft = useCorrectionDraftQuery(protocol.id, 'mine', { touch: false })
  const [params] = useSearchParams()
  const target = params.get('observacion')
  const [selectedTab, selectTab] = useState({ target, value: initialProtocolTab(protocol.status, target) })
  const tab = selectedTab.target === target ? selectedTab.value : initialProtocolTab(protocol.status, target)
  const setTab = (value: string) => selectTab({ target, value })
  const count = partitionObservations(protocolObservationItems(protocol.reviews)).active.length
  const canSubmit = isPrincipal && count > 0
  const observationProps = { protocolId: protocol.id, expedientNumber: protocol.expedientNumber, submissions: submissions.data ?? [], reviews: protocol.reviews }
  const breadcrumbs = useMemo(() => buildProtocolDetailBreadcrumbs({
    baseLabel: 'Mis protocolos',
    baseTo: '/mis-protocolos',
    expedientNumber: protocol.expedientNumber,
    sectionLabel: PROTOCOL_DETAIL_TAB_LABELS[tab] ?? 'Información',
  }), [protocol.expedientNumber, tab])
  useShellBreadcrumbs(breadcrumbs)
  return <>
    <ProtocolJourney protocol={protocol} isPrincipal={isPrincipal} onJumpToTab={setTab} />
    {canSubmit && draft.data?.exists && <Alert action={<Button tone="ghost" className="ex-protocolo-detail__button" onClick={() => navigate(`/mis-protocolos/${protocol.id}/subsanar`)}>Continuar borrador de subsanación</Button>}>Tienes un borrador de subsanación guardado.</Alert>}
    <ProtocolDetailTabs value={tab} onChange={setTab} count={count}
      information={<>
        <section aria-label="Datos del protocolo" className="ex-protocolo-detail__researcher-data">
          <h3 className="ex-protocolo-detail__subtitle">Datos del protocolo</h3>
          <dl className="ex-protocolo-detail__researcher-list">
            {Object.entries({ 'Título': protocol.title, 'Diseño del estudio': protocol.editableValues.studyDesign, 'Lugar de ejecución': protocol.editableValues.executionLocation, 'Línea HRL': protocol.editableValues.hrlResearchLine.name, 'Línea Meta 2030': protocol.editableValues.meta2030ResearchLine.name, 'Investigador principal': `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}` }).map(([label, value]) => <div key={label}><dt className="ex-protocolo-detail__researcher-label">{label}</dt><dd className="ex-protocolo-detail__researcher-value">{value || '—'}</dd></div>)}
          </dl>
        </section>
        <Stack as="section" gap={4} aria-labelledby="researcher-files-title" className="ex-protocolo-detail__files">
          <Stack direction="row" wrap align="center" justify="between" gap={3} className="ex-protocolo-detail__files-header"><h3 id="researcher-files-title" className="ex-protocolo-detail__subtitle">Archivos del protocolo</h3>{protocol.status === 'FINALIZED' && <Button tone="ghost" className="ex-protocolo-detail__button" onClick={() => download(protocol)}><Icon name="sh-export" />Descargar constancia CIEI</Button>}</Stack>
          <ResearcherProtocolFiles protocolId={protocol.id} attachedDocuments={protocol.attachedDocuments} />
        </Stack>
      </>}
      observations={<ProtocolObservations {...observationProps} onCorrect={isPrincipal ? observationId => navigate(`/mis-protocolos/${protocol.id}/subsanar?observacion=${encodeURIComponent(observationId)}`) : undefined} />}
      history={<>
        <ProtocolObservations {...observationProps} history />
        <ObservationReports protocolId={protocol.id} reviewIds={protocol.reviews.map(review => review.id)} />
        <Stack as="section" gap={4} aria-label="Historial de respuestas" className="ex-protocolo-detail__history"><h3 className="ex-protocolo-detail__subtitle">Historial de subsanaciones y descargos</h3>
          <CorrectionSubmissionsList protocolId={protocol.id} scope="mine" submissions={submissions.data} loading={submissions.isPending} isError={submissions.isError} error={submissions.error} onRetry={() => void submissions.refetch()} />
        </Stack>
      </>} />
  </>
}
