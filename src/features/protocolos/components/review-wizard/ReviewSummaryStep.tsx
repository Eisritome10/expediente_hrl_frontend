import { Button } from '@/components/ui/button'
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

  return <section aria-label="Resumen y envío" className="grid min-w-0 gap-5">
    <section aria-label="Observación" className="grid min-w-0 gap-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 font-semibold">Observación</h3>
        <Button type="button" variant="outline" className="min-h-11" aria-label="Editar observación"
          onClick={() => onEdit('observations')}>Editar</Button>
        <Button type="button" variant="outline" className="min-h-11"
          onClick={() => onEdit('requests')}>Editar documentos y campos</Button>
      </header>
      {observations.length === 0 ? <p className="m-0 text-sm text-muted-foreground">No completaste la observación.</p>
        : <ol className="m-0 grid min-w-0 list-none gap-3 p-0">
          {observations.map((observation) => {
            const lines = observationSummaryLines(observation, {
              documentLabel: (id) => documentLabels.get(id) ?? 'Documento no disponible',
            })
            return <li key={observation.key} className="grid min-w-0 gap-2 bg-muted p-3">
              <h3 className="m-0 text-sm font-semibold [overflow-wrap:anywhere]">
                {typeNames.get(observation.typeId) ?? 'Tipo de observación no disponible'}
              </h3>
              <p className="m-0 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{observation.text}</p>
              {lines.length > 0 && <ul className="m-0 grid list-none gap-1 p-0">
                {lines.map((line, lineIndex) => <li key={lineIndex} className="text-sm [overflow-wrap:anywhere]">{line}</li>)}
              </ul>}
            </li>
          })}
        </ol>}
    </section>
    <section aria-label="Informe" className="grid min-w-0 gap-2">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 font-semibold">Informe</h3>
        <Button type="button" variant="outline" className="min-h-11" aria-label="Editar informe"
          onClick={() => onEdit('report')}>Editar</Button>
      </header>
      <p className="m-0 text-sm [overflow-wrap:anywhere]">{report?.originalName ?? 'Sin informe'}</p>
    </section>
    <p aria-live="polite" aria-atomic="true" className="m-0 bg-info-soft p-3 text-sm text-info-foreground">
      Cada documento a modificar o agregar se registra como una observación individual del mismo tipo y descripción.{' '}
    </p>
    {expandedCount > REVIEW_MAX_OBSERVATIONS && <p role="alert" className="m-0 bg-danger-soft p-3 text-sm text-danger-foreground">
      El máximo es {REVIEW_MAX_OBSERVATIONS} observaciones al enviar. Reduce los documentos solicitados antes de enviar.
    </p>}
  </section>
}
