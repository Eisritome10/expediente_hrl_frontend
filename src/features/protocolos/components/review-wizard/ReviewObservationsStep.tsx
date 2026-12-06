import { expandedObservationCount, REVIEW_MAX_OBSERVATIONS } from '@/features/protocolos/components/review-wizard-model'
import { ReviewObservationCard, type ReviewObservationCardProps } from '@/features/protocolos/components/review-wizard/ReviewObservationCard'
import type { ReviewDraftObservation } from '@/types/entities'

interface ReviewObservationsStepProps {
  committee?: ReviewObservationCardProps['committee']
  observations: ReviewDraftObservation[]
  observationTypes: ReviewObservationCardProps['observationTypes']
  showErrors: boolean
  onUpdate: (key: string, patch: Partial<Omit<ReviewDraftObservation, 'key'>>) => void
  expandedCount: number
}

export function ReviewObservationsStep({ observations, observationTypes, showErrors, committee,
  onUpdate, expandedCount = expandedObservationCount(observations) }: ReviewObservationsStepProps) {
  const count = expandedCount
  const overLimit = count > REVIEW_MAX_OBSERVATIONS

  return <div className="grid min-w-0 gap-5">
    {observations.map((observation) => <ReviewObservationCard key={observation.key}
      observation={observation} observationTypes={observationTypes} committee={committee}
      showErrors={showErrors}
      onChange={(patch) => onUpdate(observation.key, patch)} />)}
    {overLimit && <p role="alert" className="m-0 bg-danger-soft p-3 text-sm text-danger-foreground">
      El máximo es {REVIEW_MAX_OBSERVATIONS} observaciones al enviar. Reduce los documentos solicitados antes de continuar.
    </p>}
  </div>
}
