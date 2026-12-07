import { Button, Stack } from '@hrl/core-ui'
import { observationSummaryLines, REVIEW_MAX_OBSERVATIONS } from '@/features/protocolos/components/review-wizard-model'
import type { ObservationType, ReviewDraftObservation, ReviewDraftReport, ReviewDraftStep } from '@/types/entities'

interface ReviewSummaryStepProps {
  observations: readonly ReviewDraftObservation[]
  observationTypes: readonly ObservationType[]
  documents: readonly { id: string; label: string }[]
  report: ReviewDraftReport | null
  expandedCount: number
  onEdit: (step: ReviewDraftStep) => void
}

export function ReviewSummaryStep({ observations, observationTypes, documents, report, expandedCount, onEdit }: ReviewSummaryStepProps) {
  const typeNames = new Map(observationTypes.map((type) => [type.id, type.name]))
  const documentLabels = new Map(documents.map((document) => [document.id, document.label]))

  return <Stack as="section" aria-label="Resumen y envío" className="ex-review-summary">
    <Stack as="section" aria-label="Observación" gap={3}>
      <Stack as="header" direction="row" wrap align="center" justify="between" gap={2}>
        <h3 className="ex-review-summary__heading">Observación</h3>
        <Button type="button" tone="ghost" className="ex-review-action" aria-label="Editar observación"
          onClick={() => onEdit('observations')}>Editar</Button>
        <Button type="button" tone="ghost" className="ex-review-action"
          onClick={() => onEdit('requests')}>Editar documentos</Button>
      </Stack>
      {observations.length === 0 ? <p className="ex-review-note">No completaste la observación.</p>
        : <Stack as="ol" gap={3} className="ex-review-summary__observations">
          {observations.map((observation) => {
            const lines = observationSummaryLines(observation, {
              documentLabel: (id) => documentLabels.get(id) ?? 'Documento no disponible',
            })
            return <Stack as="li" key={observation.key} gap={2} className="ex-review-summary__observation">
              <h3 className="ex-review-summary__type">
                {typeNames.get(observation.typeId) ?? 'Tipo de observación no disponible'}
              </h3>
              <p className="ex-review-summary__description">{observation.text}</p>
              {lines.length > 0 && <Stack as="ul" gap={1} className="ex-review-summary__requests">
                {lines.map((line, lineIndex) => <li key={lineIndex} className="ex-review-summary__line">{line}</li>)}
              </Stack>}
            </Stack>
          })}
        </Stack>}
    </Stack>
    <Stack as="section" aria-label="Informe" gap={2}>
      <Stack as="header" direction="row" wrap align="center" justify="between" gap={2}>
        <h3 className="ex-review-summary__heading">Informe</h3>
        <Button type="button" tone="ghost" className="ex-review-action" aria-label="Editar informe"
          onClick={() => onEdit('report')}>Editar</Button>
      </Stack>
      <p className="ex-review-summary__report">{report?.originalName ?? 'Sin informe'}</p>
    </Stack>
    <p aria-live="polite" aria-atomic="true" className="ex-review-summary__notice">
      Cada documento a modificar o agregar se registra como una observación individual del mismo tipo y descripción.{' '}
    </p>
    {expandedCount > REVIEW_MAX_OBSERVATIONS && <p role="alert" className="ex-review-summary__error">
      El máximo es {REVIEW_MAX_OBSERVATIONS} observaciones al enviar. Reduce los documentos solicitados antes de enviar.
    </p>}
  </Stack>
}
