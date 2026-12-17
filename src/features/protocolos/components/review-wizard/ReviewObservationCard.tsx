import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Combobox } from '@/components/shared/Combobox'
import { Badge, Stack } from '@hrl/core-ui'
import { basicIssues, observationIssueMessage, REVIEW_TEXT_MAX_LENGTH, type ObservationIssue } from '@/features/protocolos/components/review-wizard-model'
import { ObservationTypeFormDialog } from '@/pages/observation-types/ObservationTypeFormDialog'
import type { Committee, ObservationType, ReviewDraftObservation } from '@/types/entities'

export interface ReviewObservationCardProps {
  committee?: Committee
  observation: ReviewDraftObservation
  observationTypes: ObservationType[]
  showErrors: boolean
  onChange: (patch: Partial<Omit<ReviewDraftObservation, 'key'>>) => void
  onCreateType?: () => void
}

export function ReviewObservationCard({ observation, observationTypes, committee,
  showErrors, onChange, onCreateType }: ReviewObservationCardProps) {
  const id = useId()
  const [creatingType, setCreatingType] = useState(false)
  const [createdType, setCreatedType] = useState<ObservationType | null>(null)
  const issues = showErrors ? basicIssues(observation) : []
  const availableTypes = committee ? observationTypes.filter((type) => type.committees.includes(committee)) : observationTypes
  const types = createdType && (!committee || createdType.committees.includes(committee)) && !availableTypes.some((type) => type.id === createdType.id)
    ? [...availableTypes, createdType] : availableTypes
  const invalid = (issue: ObservationIssue) => issues.includes(issue)
  const errorId = (issue: ObservationIssue) => `${id}-${issue}-error`
  const error = (issue: ObservationIssue) => <div id={errorId(issue)} aria-live="polite">
    {invalid(issue) && <p className="ex-review-error">{observationIssueMessage(issue)}</p>}
  </div>

  return <Stack as="section" gap={4} aria-labelledby={`${id}-title`} className="ex-review-observation">
    <Stack as="header" direction="row" wrap align="center" gap={2}>
      <h3 id={`${id}-title`} className="ex-review-observation__title">Observación</h3>
      {issues.length > 0 && <Badge tone="none" label="Incompleta" />}
    </Stack>
    <Stack gap={2} className="ex-review-observation__field">
      <label htmlFor={`${id}-type`} className="ex-form-label">
        Tipo de observación<span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
      </label>
      <Combobox id={`${id}-type`} label="Tipo de observación" value={observation.typeId}
        options={types.map((type) => ({ id: type.id, label: type.name, meta: type.description }))}
        placeholder="Selecciona el tipo de observación" onChange={(typeId) => onChange({ typeId })}
        aria-required="true" aria-invalid={invalid('TYPE')} aria-describedby={errorId('TYPE')}
        onCreateNew={() => { if (onCreateType) onCreateType(); else setCreatingType(true) }} />
      {error('TYPE')}
    </Stack>
    <Stack gap={2}>
      <label htmlFor={`${id}-text`} className="ex-form-label">
        Descripción<span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
      </label>
      {/* hrl-nativo: el kit no tiene textarea con id, maxLength y atributos ARIA. */}
      <textarea className="ex-textarea" id={`${id}-text`} value={observation.text} rows={4} maxLength={REVIEW_TEXT_MAX_LENGTH}
        aria-required="true" aria-invalid={invalid('TEXT')} aria-describedby={`${id}-count ${errorId('TEXT')}`}
        onChange={(event) => onChange({ text: event.currentTarget.value })} />
      <p id={`${id}-count`} aria-live="polite" aria-atomic="true" className="ex-review-observation__count">
        {observation.text.length}/{REVIEW_TEXT_MAX_LENGTH}
      </p>
      {error('TEXT')}
    </Stack>
    {creatingType && createPortal(<ObservationTypeFormDialog committee={committee} onClose={() => setCreatingType(false)}
      onSaved={(type) => { if (!committee || type.committees.includes(committee)) { setCreatedType(type); onChange({ typeId: type.id }) } }} />, document.body)}
  </Stack>
}
