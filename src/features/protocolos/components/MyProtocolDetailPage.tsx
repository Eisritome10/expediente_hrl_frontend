import { ProtocolDetailTabs } from './ProtocolDetailTabs'
import { ProtocolObservations } from './ProtocolObservations'
import { ObservationReports } from './ObservationReports'
import { initialProtocolTab, partitionObservations, protocolObservationItems } from './protocol-observation-state.ts'
import { useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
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

export function MyProtocolDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const query = useMyProtocol(id ?? null)
  const isNotLinked = query.error instanceof ApiError && query.error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'
  const isNotFound = query.error instanceof ApiError && query.error.status === 404
  return <div data-slot="researcher-protocol-detail" className="mx-auto grid w-full max-w-5xl min-w-0 gap-5 text-sm">
    <PageActions><Button variant="ghost" onClick={() => navigate('/mis-protocolos')}><ArrowLeft aria-hidden="true" />Mis protocolos</Button></PageActions>
    {isNotLinked ? <div className="grid gap-2 py-8"><h2 className="font-semibold">Tu cuenta aún no está vinculada a un investigador</h2><p className="max-w-prose text-muted-foreground">Comunícate con la oficina de investigación para que vinculen tu cuenta.</p></div>
      : isNotFound ? <div className="grid gap-2 py-8"><h2 className="font-semibold">No encontramos este protocolo</h2><p className="text-muted-foreground">El protocolo no existe o no está asociado a tu cuenta.</p></div>
        : query.isError ? <Alert variant="destructive"><AlertDescription>No se pudo cargar el protocolo.<Button variant="ghost" onClick={() => void query.refetch()}>Reintentar</Button></AlertDescription></Alert>
          : query.isPending || !query.data ? <div role="status" aria-label="Cargando protocolo" className="grid gap-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-48 w-full" /><Skeleton className="h-32 w-full" /></div>
            : <ResearcherProtocolContent key={query.data.id} protocol={query.data} />}
  </div>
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
  return <>
    <header className="min-w-0 border-b border-border pb-5">
      <h2 className="text-xl font-semibold leading-snug [overflow-wrap:anywhere]">Protocolo <span className="font-mono tabular-nums">N° {protocol.expedientNumber}</span></h2>
    </header>
    <ProtocolJourney protocol={protocol} isPrincipal={isPrincipal} />
    {canSubmit && draft.data?.exists && <Alert><AlertDescription><p>Tienes un borrador de subsanación guardado.</p><Button variant="outline" onClick={() => navigate(`/mis-protocolos/${protocol.id}/subsanar`)}>Continuar borrador de subsanación</Button></AlertDescription></Alert>}
    <ProtocolDetailTabs value={tab} onChange={setTab} count={count}
      information={<>
        <section aria-label="Datos del protocolo" className="grid gap-3"><h3 className="font-semibold">Datos del protocolo</h3>
          <dl className="grid gap-3 sm:grid-cols-2">
            {Object.entries({ 'Título': protocol.title, 'Diseño del estudio': protocol.editableValues.studyDesign, 'Lugar de ejecución': protocol.editableValues.executionLocation, 'Línea HRL': protocol.editableValues.hrlResearchLine.name, 'Línea Meta 2030': protocol.editableValues.meta2030ResearchLine.name, 'Investigador principal': `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}` }).map(([label, value]) => <div key={label}><dt className="text-xs font-semibold text-muted-foreground">{label}</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value || '—'}</dd></div>)}
          </dl>
        </section>
        <section aria-labelledby="researcher-files-title" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="researcher-files-title" className="font-semibold">Archivos del protocolo</h3>{protocol.status === 'FINALIZED' && <Button variant="outline" className="min-h-11" onClick={() => download(protocol)}><Download aria-hidden="true" />Descargar constancia CIEI</Button>}</div>
          <ResearcherProtocolFiles protocolId={protocol.id} attachedDocuments={protocol.attachedDocuments} />
        </section>
      </>}
      observations={<ProtocolObservations {...observationProps} onCorrect={isPrincipal ? observationId => navigate(`/mis-protocolos/${protocol.id}/subsanar?observacion=${encodeURIComponent(observationId)}`) : undefined} />}
      history={<>
        <ProtocolObservations {...observationProps} history />
        <ObservationReports protocolId={protocol.id} reviewIds={protocol.reviews.map(review => review.id)} />
        <section aria-label="Historial de respuestas" className="grid gap-4"><h3 className="font-semibold">Historial de subsanaciones y descargos</h3>
          <CorrectionSubmissionsList protocolId={protocol.id} scope="mine" submissions={submissions.data} loading={submissions.isPending} isError={submissions.isError} error={submissions.error} onRetry={() => void submissions.refetch()} />
        </section>
      </>} />
  </>
}
