import { useEffect, useState } from 'react'
import { Alert, Card, Icon, ProgressSteps, Stack, type IconName, type StepStatus } from '@hrl/core-ui'
import { buildJourney, type JourneyStage, type JourneyStageId } from '@/pages/protocols/protocol-journey'
import { formatReviewDate } from '@/pages/protocols/protocol-review-labels'
import type { ResearcherProtocolDetail } from '@/types/entities'

const STAGE_ICONS: Record<JourneyStageId, IconName> = {
  registered: 'sh-doc',
  clinical: 'sh-stethoscope',
  // GAP-ICON: ScalesIcon -> sh-shield
  ethics: 'sh-shield',
  // GAP-ICON: FlagCheckeredIcon -> sh-ok
  concluded: 'sh-ok',
}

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
  const steps = journey.stages.map((stage) => {
    const attention = journey.needsAction && stage.state === 'current'
    const status: StepStatus = stage.state === 'done' ? 'ok' : stage.state === 'current' ? 'partial' : 'empty'
    // GAP-ICON: SealCheckIcon -> sh-stamp
    const icon = stage.id === 'concluded' && stage.state === 'done' ? 'sh-stamp' : STAGE_ICONS[stage.id]
    return {
      key: stage.id,
      status,
      title: <Stack as="span" direction="row" gap={1} align="center" justify="center"><Icon name={icon} size={20} />{stage.title}</Stack>,
      note: (
        <Stack as="span" gap={1}>
          {/* hrl-nativo: estado y descripción de etapa; el kit acepta contenido en su nota. */}
          <span className={attention ? 'ex-journey-attention' : undefined}>{stageStatusLabel(stage, attention)}</span>
          <span className="ex-protocol-meta">{stage.description}</span>
        </Stack>
      ),
    }
  })

  return (
    <Card
      title={<Stack as="span" id="journey-title">Seguimiento de tu protocolo</Stack>}
      meta={journey.concluded ? 'Las 4 etapas completadas' : `Etapa ${stepNumber} de ${journey.stages.length}`}
    >
      <Stack gap={5} className="ex-protocol-journey" data-ready={ready} aria-labelledby="journey-title">
        <ProgressSteps steps={steps} active={journey.concluded ? undefined : journey.stages[journey.currentIndex].id} label="Seguimiento de tu protocolo" />
        <Stack gap={2} aria-live="polite">
          <Alert tone={journey.needsAction ? 'warning' : 'info'} title={
            // hrl-nativo: encabezado de nivel 3 dentro del aviso del recorrido.
            <span role="heading" aria-level={3}>{journey.headline}</span>
          }>
            {/* hrl-nativo: texto de seguimiento dentro del párrafo que proporciona Alert. */}
            <span className="ex-protocol-line">{journey.detail}</span>
            {!journey.concluded && (
              <span className="ex-protocol-line">
                <strong>Después:</strong> {journey.nextStep}.{' '}
                <strong>Meta final:</strong> {journey.goal.toLowerCase()}.
              </span>
            )}
          </Alert>
        </Stack>
      </Stack>
    </Card>
  )
}

function stageStatusLabel(stage: JourneyStage, attention: boolean) {
  return stage.state === 'done'
    ? stage.completedAt ? `Completado · ${formatReviewDate(stage.completedAt)}` : 'Completado'
    : stage.state === 'current' ? attention ? 'Requiere tu corrección' : 'En curso' : 'Pendiente'
}
