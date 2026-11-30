import { PROTOCOL_STAGE_CONFIG } from './protocol-status'
import { useEffect, useState } from 'react'
import { Check, Info, TriangleAlert } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { buildJourney, type JourneyStage } from '@/features/protocolos/components/protocol-journey'
import { formatReviewDate } from '@/features/protocolos/components/protocol-review-labels'
import type { ResearcherProtocolDetail } from '@/types/entities'

/** Los avances se dibujan al abrir la pantalla. */
function useReveal() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])
  return ready
}

/** Recorrido del protocolo en cuatro etapas: lo ya completado, dónde está ahora y dónde termina. */
export function ProtocolJourney({ protocol }: { protocol: ResearcherProtocolDetail }) {
  const journey = buildJourney(protocol)
  const ready = useReveal()
  const stepNumber = journey.currentIndex + 1
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="journey-title" data-slot="card-title" className="section-heading before:bg-warning m-0 text-section leading-snug font-semibold">Seguimiento de tu protocolo</h2>
        <span data-slot="journey-meta" className="font-mono text-xs tabular-nums text-muted-foreground">
          {journey.concluded ? 'Las 4 etapas completadas' : `Etapa ${stepNumber} de ${journey.stages.length}`}
        </span>
      </CardHeader>
      <Separator className="mx-4 data-[orientation=horizontal]:w-auto" />
      <CardContent data-ready={ready} aria-labelledby="journey-title" className="group/journey grid gap-4">
        <ol data-slot="journey-stages" aria-label="Seguimiento de tu protocolo" className="m-0 grid list-none gap-3 p-0 md:grid-cols-4">
          {journey.stages.map((stage, index) => {
            const attention = journey.needsAction && stage.state === 'current'
            return (
              <li
                data-slot="journey-stage"
                key={stage.id}
                aria-current={!journey.concluded && stage.state === 'current' ? 'step' : undefined}
                className={cn(
                  'grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] content-start gap-x-3 gap-y-1 p-3 text-left transition-colors motion-reduce:transition-none md:grid-cols-1 md:gap-2',
                  stage.state === 'done' && 'bg-success-soft text-success-foreground',
                  stage.state === 'current' && 'bg-muted text-foreground',
                  stage.state === 'upcoming' && 'bg-background text-muted-foreground',
                )}
              >
                <span data-slot="journey-stage-number" className={cn(
                  'row-span-3 flex size-8 items-center justify-center bg-muted font-mono text-xs tabular-nums transition-colors motion-reduce:transition-none md:row-span-1',
                  stage.state === 'done' && 'bg-success-soft text-success-foreground',
                  stage.state === 'current' && 'bg-card text-foreground',
                  'group-data-[ready=false]/journey:bg-muted group-data-[ready=false]/journey:text-muted-foreground',
                )}>
                  {stage.state === 'done' ? <Check aria-hidden="true" className="size-4" /> : String(index + 1).padStart(2, '0')}
                </span>
                <span data-slot="journey-stage-title" className="text-sm font-semibold [overflow-wrap:anywhere]">{stage.title}</span>
                <span data-slot="journey-stage-status" className={cn('font-mono text-xs tabular-nums [overflow-wrap:anywhere]', attention && 'font-semibold text-danger-foreground')}>{stageStatusLabel(stage, attention)}</span>
                <span data-slot="journey-stage-description" className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{stage.description}</span>
              </li>
            )
          })}
        </ol>
        <div aria-live="polite">
          <Alert role="status" className={cn(
            PROTOCOL_STAGE_CONFIG[protocol.stage].tone === 'neutral' && 'bg-muted text-muted-foreground',
            PROTOCOL_STAGE_CONFIG[protocol.stage].tone === 'info' && 'bg-info-soft text-info-foreground',
            PROTOCOL_STAGE_CONFIG[protocol.stage].tone === 'danger' && 'bg-danger-soft text-danger-foreground',
            PROTOCOL_STAGE_CONFIG[protocol.stage].tone === 'success' && 'bg-success-soft text-success-foreground',
          )}>
            {journey.needsAction ? <TriangleAlert aria-hidden="true" /> : <Info aria-hidden="true" />}
            <AlertTitle role="heading" aria-level={3} className="line-clamp-none text-sm font-semibold">{journey.headline}</AlertTitle>
            <AlertDescription className="block text-xs text-inherit">
              <span data-slot="journey-detail" className="block">{journey.detail}</span>
              {!journey.concluded && (
                <span data-slot="journey-next-step" className="mt-2 block">
                  <strong>Después:</strong> {journey.nextStep}.{' '}
                  <strong>Meta final:</strong> {journey.goal.toLowerCase()}.
                </span>
              )}
            </AlertDescription>
          </Alert>
        </div>
      </CardContent>
    </Card>
  )
}

function stageStatusLabel(stage: JourneyStage, attention: boolean) {
  return stage.state === 'done'
    ? stage.completedAt ? `Completado · ${formatReviewDate(stage.completedAt)}` : 'Completado'
    : stage.state === 'current' ? attention ? PROTOCOL_STAGE_CONFIG.OBSERVED.label : 'En curso' : 'Pendiente'
}
