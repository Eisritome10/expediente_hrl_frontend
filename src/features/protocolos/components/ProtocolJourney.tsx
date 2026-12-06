import { PROTOCOL_STAGE_CONFIG } from './protocol-status'
import { Check, Info, TriangleAlert } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import { buildJourney, formatJourneyStageDate, type JourneyStage, type JourneyProtocol, type JourneyAudience } from '@/features/protocolos/components/protocol-journey'

/** Recorrido del protocolo en cuatro etapas: lo ya completado, dónde está ahora y dónde termina. */
export function ProtocolJourney({ protocol, isPrincipal, audience = 'researcher' }: { protocol: JourneyProtocol; isPrincipal?: boolean; audience?: JourneyAudience }) {
  const journey = buildJourney(protocol, isPrincipal, audience)
  const stepNumber = journey.currentIndex + 1
  return (
    <section aria-labelledby="journey-title" className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="journey-title" className="m-0 text-sm font-semibold">{audience === 'staff' ? 'Estado del protocolo' : 'Estado de tu protocolo'}</h2>
        <span data-slot="journey-meta" className="font-mono text-xs tabular-nums text-muted-foreground">
          {journey.concluded ? 'Las 4 etapas completadas' : `Etapa ${stepNumber} de ${journey.stages.length}`}
        </span>
      </div>
      <div className="grid gap-4">
        <ol data-slot="journey-stages" aria-label={audience === 'staff' ? 'Seguimiento del protocolo' : 'Seguimiento de tu protocolo'} className="m-0 grid list-none grid-cols-2 gap-2 p-0 md:grid-cols-4">
          {journey.stages.map((stage, index) => {
            const attention = journey.needsAction && stage.state === 'current'
            return (
              <li
                data-slot="journey-stage"
                key={stage.id}
                aria-current={!journey.concluded && stage.state === 'current' ? 'step' : undefined}
                className={cn(
                  'grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)] content-start gap-x-2 gap-y-1 p-3 text-left',
                  stage.state === 'done' && 'bg-success-soft text-success-foreground',
                  stage.state === 'current' && 'bg-warning-soft text-warning-foreground',
                  stage.state === 'upcoming' && 'bg-background text-muted-foreground',
                )}
              >
                <span data-slot="journey-stage-number" className={cn(
                  'row-span-2 flex size-6 items-center justify-center font-mono text-xs tabular-nums',
                  stage.state === 'done' && 'bg-success-soft text-success-foreground',
                )}>
                  {stage.state === 'done' ? <Check aria-hidden="true" className="size-4" /> : String(index + 1).padStart(2, '0')}
                </span>
                <span data-slot="journey-stage-title" className="text-sm font-semibold [overflow-wrap:anywhere]" title={stage.title}>{['Registro', 'Revisión CIC', 'Revisión CIEI', 'Finalizado'][index]}</span>
                <span data-slot="journey-stage-status" className={cn('font-mono text-xs tabular-nums [overflow-wrap:anywhere]', attention && 'font-semibold text-danger-foreground')}>{stageStatusLabel(stage, attention)}</span>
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
            </AlertDescription>
          </Alert>
        </div>
      </div>
    </section>
  )
}

function stageStatusLabel(stage: JourneyStage, attention: boolean) {
  return stage.state === 'done'
    ? stage.completedAt ? `Completado · ${formatJourneyStageDate(stage)}` : 'Completado'
    : stage.state === 'current' ? attention ? PROTOCOL_STAGE_CONFIG.OBSERVED.label : 'En curso' : 'Pendiente'
}
