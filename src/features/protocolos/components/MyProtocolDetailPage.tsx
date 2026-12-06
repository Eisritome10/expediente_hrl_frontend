import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageActions } from '@/components/shared/page-header'
import { useDownloadMyCertificate } from '@/features/protocolos/hooks/useDownloadMyCertificate'
import { useMyProtocol } from '@/features/protocolos/hooks/useProtocols'
import { observationStatus } from './observation-status'
import { ResearcherObservations } from './ResearcherObservations'
import { ProtocolJourney } from './ProtocolJourney'
import { ApiError } from '@/types/common'
import type { ResearcherProtocolDetail } from '@/types/entities'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolSubmissions } from '@/features/protocolos/hooks/useProtocolFiles'
import { useCorrectionDraftQuery } from '@/features/protocolos/hooks/useCorrectionDraft'
import { ResearcherProtocolFiles } from './ResearcherProtocolFiles'
import { CorrectionSubmissionsList } from './CorrectionSubmissionsList'
import { pendingReviews } from './pending-reviews'
import { pendingObservations } from '@/features/protocolos/utils/pending-observations'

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
  const pending = pendingReviews(protocol.status, protocol.reviews)
  const isPrincipal = Boolean(user?.profileId && user.profileId === protocol.principalInvestigator.id)
  const canSubmit = isPrincipal && pending.some((review) => review.observations.some((observation) => observation.id))
  const draft = useCorrectionDraftQuery(protocol.id, 'mine', { touch: false })
  const correctableIds = new Set(submissions.isSuccess ? pending.flatMap((review) => review.observations.flatMap((observation) => observation.id && observationStatus(observation.id, observation.resolvedAt, submissions.data) !== 'IN_REVIEW' ? [observation.id] : [])) : [])
  const [tab, setTab] = useState(protocol.stage === 'OBSERVED' ? 'observations' : 'files')
  const { count, hasObservations } = pendingObservations(protocol.reviews)
  const hasHistory = hasObservations && (Boolean(submissions.data?.length) || submissions.isError)
  const activeTab = tab === 'observations' && !hasObservations || tab === 'corrections' && !hasHistory ? 'files' : tab
  return <>
    <header className="min-w-0 border-b border-border pb-5">
      <h2 className="text-xl font-semibold leading-snug [overflow-wrap:anywhere]">Protocolo <span className="font-mono tabular-nums">N° {protocol.expedientNumber}</span></h2>
    </header>
    <ProtocolJourney protocol={protocol} isPrincipal={isPrincipal} />
    {canSubmit && draft.data?.exists && <Alert><AlertDescription><p>Tienes un borrador de subsanación guardado.</p><Button variant="outline" onClick={() => navigate(`/mis-protocolos/${protocol.id}/subsanar`)}>Continuar borrador de subsanación</Button></AlertDescription></Alert>}
    <Tabs value={activeTab} onValueChange={setTab} className="min-w-0 gap-5">
      <TabsList aria-label="Consultar mi protocolo" className="flex w-full flex-wrap gap-1 group-data-[orientation=horizontal]/tabs:h-auto">
        <TabsTrigger value="files" className="min-h-11">Archivos</TabsTrigger>
        {hasObservations && <TabsTrigger value="observations" className="min-h-11 min-w-0 px-2">Observaciones{count > 0 && <span className="ml-1 font-mono text-xs tabular-nums">({count})</span>}</TabsTrigger>}
        {hasHistory && <TabsTrigger value="corrections" className="min-h-11 whitespace-normal">Historial de correcciones</TabsTrigger>}
      </TabsList>
      {hasObservations && <TabsContent value="observations" className="min-w-0">
        <ResearcherObservations protocolId={protocol.id} submissions={submissions.data ?? []} historyLoading={submissions.isPending} historyError={submissions.isError} onRetry={() => void submissions.refetch()} reviews={protocol.reviews} correctableIds={correctableIds} onCorrect={canSubmit ? (observationId) => navigate(`/mis-protocolos/${protocol.id}/subsanar?observacion=${observationId}`) : undefined} onCorrectMany={canSubmit && correctableIds.size >= 2 ? () => navigate(`/mis-protocolos/${protocol.id}/subsanar`) : undefined} />
      </TabsContent>}
      <TabsContent value="files" className="min-w-0">
        <section aria-labelledby="researcher-files-title" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="researcher-files-title" className="font-semibold">Archivos del protocolo</h3>{protocol.status === 'FINALIZED' && <Button variant="outline" onClick={() => download(protocol)}><Download aria-hidden="true" />Descargar constancia CIEI</Button>}</div>
          <ResearcherProtocolFiles protocolId={protocol.id} attachedDocuments={protocol.attachedDocuments} />
        </section>
      </TabsContent>
      {hasHistory && <TabsContent value="corrections" className="min-w-0">
        <section aria-labelledby="researcher-correction-title" className="grid gap-4">
          <h3 id="researcher-correction-title" className="font-semibold">Historial de correcciones</h3>
          <CorrectionSubmissionsList protocolId={protocol.id} scope="mine" submissions={submissions.data} loading={submissions.isPending} isError={submissions.isError} error={submissions.error} onRetry={() => void submissions.refetch()} emptyMessage="Aún no se han enviado correcciones." />
        </section>
      </TabsContent>}
    </Tabs>
  </>
}
