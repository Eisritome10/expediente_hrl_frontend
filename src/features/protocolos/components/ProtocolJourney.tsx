import { useId, useState } from 'react'
import { PROTOCOL_STAGE_CONFIG } from './protocol-status'
import { Button, Icon, Stack, cx } from '@hrl/core-ui'
import { buildJourney, formatJourneyStageDate, type JourneyStage, type JourneyStageId, type JourneyProtocol, type JourneyAudience } from '@/features/protocolos/components/protocol-journey'

const STAGE_SHORT_LABELS: Record<JourneyStageId, string> = {
  registered: 'Registro',
  clinical: 'Revisión CIC',
  ethics: 'Revisión CIEI',
  concluded: 'Finalizado',
}

const STAFF_STAGE_INFO: Record<JourneyStageId, string> = {
  registered: 'Expediente recibido y registrado en OADI.',
  clinical: 'Evaluación científica y metodológica a cargo del CIC.',
  ethics: 'Evaluación de aspectos éticos y nivel de riesgo por el CIEI.',
  concluded: 'Proceso concluido con aprobación y constancia ética.',
}

/** Recorrido interactivo y compacto del protocolo en cuatro etapas. */
export function ProtocolJourney({ protocol, isPrincipal, audience = 'researcher', onJumpToTab }: {
  protocol: JourneyProtocol
  isPrincipal?: boolean
  audience?: JourneyAudience
  onJumpToTab?: (tab: 'information' | 'observations' | 'history') => void
}) {
  const journey = buildJourney(protocol, isPrincipal, audience)
  const stepNumber = journey.currentIndex + 1
  const [selectedId, setSelectedId] = useState<JourneyStageId | null>(null)
  const [open, setOpen] = useState(true)
  const contentId = useId()
  const currentStage = journey.stages[journey.currentIndex]
  const inspected = journey.stages.find((stage) => stage.id === selectedId) ?? currentStage
  const inspectedAttention = journey.needsAction && inspected.state === 'current'
  const currentStageAttention = journey.needsAction && currentStage.state === 'current'

  const inspectedSummary = inspected.state === 'current'
    ? journey.detail
    : audience === 'staff'
      ? STAFF_STAGE_INFO[inspected.id]
      : inspected.description

  const canOpenObservations = Boolean(onJumpToTab && journey.needsAction && inspected.state === 'current')
  const canOpenHistory = Boolean(onJumpToTab && inspected.state === 'done' && (inspected.id === 'clinical' || inspected.id === 'ethics'))

  return (
    <section aria-labelledby="journey-title" className="ex-surface ex-protocolo-journey">
      <Stack direction="row" wrap align="center" justify="between" gap={2} className="ex-protocolo-journey__header">
        <h2 id="journey-title" className="ex-protocolo-journey__heading">{audience === 'staff' ? 'Progreso del protocolo' : 'Progreso de tu protocolo'}</h2>
        <Stack direction="row" wrap align="center" gap={2}>
          <span data-slot="journey-meta" className="ex-protocolo-status__meta">
            {journey.concluded ? '4 de 4 completadas' : `Etapa ${stepNumber} de ${journey.stages.length}`}
          </span>
          {!open && (
            <span className="ex-protocolo-status__meta">
              {STAGE_SHORT_LABELS[currentStage.id]}{' · '}{stageShortStatus(currentStage, currentStageAttention)}
            </span>
          )}
          <Button
            type="button"
            tone="plain"
            className="ex-protocolo-journey__toggle"
            aria-expanded={open}
            aria-controls={contentId}
            onClick={() => setOpen((value) => !value)}
          >
            <span className="ex-protocolo-journey__toggle-action">
              <span>{open ? 'Ocultar' : 'Mostrar'}</span>
              <Icon name="sh-chevron-down" className={cx('ex-protocolo-journey__chevron', open && 'ex-icon--flip')} />
            </span>
          </Button>
        </Stack>
      </Stack>

      <div id={contentId} hidden={!open} className="ex-protocolo-journey__content">
        <ol data-slot="journey-stages" aria-label={audience === 'staff' ? 'Seguimiento del protocolo' : 'Seguimiento de tu protocolo'} className="ex-protocolo-journey__stages">
          {journey.stages.map((stage) => {
            const attention = journey.needsAction && stage.state === 'current'
            const active = stage.id === inspected.id
            return (
              <li key={stage.id} className="ex-protocolo-journey__stage-item">
                <button
                  type="button"
                  data-slot="journey-stage"
                  aria-pressed={active}
                  aria-current={!journey.concluded && stage.state === 'current' ? 'step' : undefined}
                  onClick={() => setSelectedId(stage.id)}
                  className={cx(
                    'ex-protocolo-journey__stage',
                    stage.state === 'done' && 'ex-protocolo-status--done',
                    stage.state === 'current' && 'ex-protocolo-status--current',
                    stage.state === 'upcoming' && 'ex-protocolo-status--upcoming',
                    attention && 'ex-protocolo-journey__stage--attention',
                    active && 'ex-protocolo-journey__stage--selected',
                  )}
                >
                  <span data-slot="journey-stage-number" className={cx(
                    'ex-protocolo-journey__number',
                    stage.state === 'done' && 'ex-protocolo-status--done',
                  )}>
                    {stage.state === 'done' ? <Icon name="sh-check" size={14} /> : journey.stages.indexOf(stage) + 1}
                  </span>
                  <span data-slot="journey-stage-title" className="ex-protocolo-journey__title" title={stage.title}>
                    {STAGE_SHORT_LABELS[stage.id]}
                  </span>
                  <span data-slot="journey-stage-status" className={cx('ex-protocolo-journey__status', attention && 'ex-protocolo-status--attention')}>
                    {stageShortStatus(stage, attention)}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>

        <div
          role="status"
          aria-live="polite"
          className={cx(
            'ex-protocolo-journey__notice',
            inspectedAttention
              ? 'ex-protocolo-status--danger'
              : inspected.state === 'done'
                ? 'ex-protocolo-status--done'
                : inspected.state === 'current'
                  ? 'ex-protocolo-status--info'
                  : 'ex-protocolo-status--neutral',
          )}
        >
          <Icon name={inspectedAttention ? 'sh-warn' : inspected.state === 'done' ? 'sh-check' : 'sh-info'} size={16} />
          <div className="ex-protocolo-journey__notice-body">
            <p data-slot="journey-detail" className="ex-protocolo-journey__detail">
              <strong>{STAGE_SHORT_LABELS[inspected.id]}</strong>
              {' · '}
              {inspected.state === 'done' && inspected.completedAt
                ? `${formatJourneyStageDate(inspected)} — `
                : inspected.state === 'current'
                  ? `${inspectedAttention ? PROTOCOL_STAGE_CONFIG.OBSERVED.label : 'En curso'} — `
                  : 'Pendiente — '}
              {inspectedSummary}
            </p>
            {inspected.state === 'current' && journey.nextStep && (
              <p className="ex-protocolo-journey__next">Siguiente: {journey.nextStep}</p>
            )}
          </div>
          {(canOpenObservations || canOpenHistory) && (
            <Button
              type="button"
              size="sm"
              tone="plain"
              className="ex-protocolo-journey__cta"
              onClick={() => onJumpToTab?.(canOpenObservations ? 'observations' : 'history')}
            >
              {canOpenObservations ? 'Ver observaciones' : 'Ver historial'}
              <Icon name="sh-arrow-right" size={14} />
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

function stageShortStatus(stage: JourneyStage, attention: boolean) {
  if (stage.state === 'done') return stage.completedAt ? formatJourneyStageDate(stage) : 'Completado'
  if (stage.state === 'current') return attention ? 'Observado' : 'En curso'
  return 'Pendiente'
}
