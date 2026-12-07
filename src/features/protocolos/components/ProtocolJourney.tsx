import { PROTOCOL_STAGE_CONFIG } from './protocol-status'
import { Icon, Grid, Stack, cx } from '@hrl/core-ui'
import { buildJourney, formatJourneyStageDate, type JourneyStage, type JourneyProtocol, type JourneyAudience } from '@/features/protocolos/components/protocol-journey'

/** Recorrido del protocolo en cuatro etapas: lo ya completado, dónde está ahora y dónde termina. */
export function ProtocolJourney({ protocol, isPrincipal, audience = 'researcher' }: { protocol: JourneyProtocol; isPrincipal?: boolean; audience?: JourneyAudience }) {
  const journey = buildJourney(protocol, isPrincipal, audience)
  const stepNumber = journey.currentIndex + 1
  return (
    <Grid as="section" columns={1} gap={4} aria-labelledby="journey-title" className="ex-protocolo-journey">
      <Stack direction="row" wrap align="center" justify="between" gap={2}>
        <h2 id="journey-title" className="ex-protocolo-journey__heading">{audience === 'staff' ? 'Estado del protocolo' : 'Estado de tu protocolo'}</h2>
        <span data-slot="journey-meta" className="ex-protocolo-status__meta">
          {journey.concluded ? 'Las 4 etapas completadas' : `Etapa ${stepNumber} de ${journey.stages.length}`}
        </span>
      </Stack>
      <Grid columns={1} gap={4}>
        <ol data-slot="journey-stages" aria-label={audience === 'staff' ? 'Seguimiento del protocolo' : 'Seguimiento de tu protocolo'} className="ex-protocolo-journey__stages">
          {journey.stages.map((stage, index) => {
            const attention = journey.needsAction && stage.state === 'current'
            return (
              <li
                data-slot="journey-stage"
                key={stage.id}
                aria-current={!journey.concluded && stage.state === 'current' ? 'step' : undefined}
                className={cx(
                  'ex-protocolo-journey__stage',
                  stage.state === 'done' && 'ex-protocolo-status--done',
                  stage.state === 'current' && 'ex-protocolo-status--current',
                  stage.state === 'upcoming' && 'ex-protocolo-status--upcoming',
                )}
              >
                <span data-slot="journey-stage-number" className={cx(
                  'ex-protocolo-journey__number',
                  stage.state === 'done' && 'ex-protocolo-status--done',
                )}>
                  {stage.state === 'done' ? <Icon name="sh-check" size={16} /> : String(index + 1).padStart(2, '0')}
                </span>
                <span data-slot="journey-stage-title" className="ex-protocolo-journey__title" title={stage.title}>{['Registro', 'Revisión CIC', 'Revisión CIEI', 'Finalizado'][index]}</span>
                <span data-slot="journey-stage-status" className={cx('ex-protocolo-journey__status', attention && 'ex-protocolo-status--attention')}>{stageStatusLabel(stage, attention)}</span>
              </li>
            )
          })}
        </ol>
        <div aria-live="polite">
          {/* hrl-nativo: Alert no permite conservar role status en peligro ni el icono condicional y el tono neutro. */}
          <Stack direction="row" gap={3} role="status" className={cx('ex-protocolo-journey__notice',
            PROTOCOL_STAGE_CONFIG[protocol.stage].tone === 'neutral' && 'ex-protocolo-status--neutral',
            PROTOCOL_STAGE_CONFIG[protocol.stage].tone === 'info' && 'ex-protocolo-status--info',
            PROTOCOL_STAGE_CONFIG[protocol.stage].tone === 'danger' && 'ex-protocolo-status--danger',
            PROTOCOL_STAGE_CONFIG[protocol.stage].tone === 'success' && 'ex-protocolo-status--done',
          )}>
            <Icon name={journey.needsAction ? 'sh-warn' : 'sh-info'} size={18} />
            <Grid columns={1} gap={1} className="ex-protocolo-status__min">
              <span role="heading" aria-level={3} className="ex-protocolo-journey__headline">{journey.headline}</span>
              <span data-slot="journey-detail" className="ex-protocolo-journey__detail">{journey.detail}</span>
            </Grid>
          </Stack>
        </div>
      </Grid>
    </Grid>
  )
}

function stageStatusLabel(stage: JourneyStage, attention: boolean) {
  return stage.state === 'done'
    ? stage.completedAt ? `Completado · ${formatJourneyStageDate(stage)}` : 'Completado'
    : stage.state === 'current' ? attention ? PROTOCOL_STAGE_CONFIG.OBSERVED.label : 'En curso' : 'Pendiente'
}
