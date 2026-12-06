import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Combobox } from '@/components/shared/Combobox'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
    {invalid(issue) && <p className="m-0 text-sm text-danger-foreground">{observationIssueMessage(issue)}</p>}
  </div>

  return <section aria-labelledby={`${id}-title`} className="grid min-w-0 gap-4 border border-border p-4 sm:p-5
    [&_button]:min-h-11 [&_[data-slot=multi-combobox]]:min-h-11">
    <header className="flex flex-wrap items-center gap-2">
      <h3 id={`${id}-title`} className="m-0 flex-1 text-base font-semibold">Observación</h3>
      {issues.length > 0 && <Badge variant="secondary">Incompleta</Badge>}
    </header>
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={`${id}-type`}>Tipo de observación</Label>
      <Combobox id={`${id}-type`} label="Tipo de observación" value={observation.typeId}
        options={types.map((type) => ({ id: type.id, label: type.name, meta: type.description }))}
        placeholder="Selecciona el tipo de observación" onChange={(typeId) => onChange({ typeId })}
        aria-required="true" aria-invalid={invalid('TYPE')} aria-describedby={errorId('TYPE')}
        onCreateNew={() => { if (onCreateType) onCreateType(); else setCreatingType(true) }} />
      {error('TYPE')}
    </div>
    <div className="grid gap-1.5">
      <Label htmlFor={`${id}-text`}>Descripción</Label>
      <Textarea id={`${id}-text`} value={observation.text} rows={4} maxLength={REVIEW_TEXT_MAX_LENGTH}
        aria-required="true" aria-invalid={invalid('TEXT')} aria-describedby={`${id}-count ${errorId('TEXT')}`}
        onChange={(event) => onChange({ text: event.currentTarget.value })} />
      <p id={`${id}-count`} aria-live="polite" aria-atomic="true" className="m-0 text-right font-mono text-xs text-muted-foreground">
        {observation.text.length}/{REVIEW_TEXT_MAX_LENGTH}
      </p>
      {error('TEXT')}
    </div>
    {creatingType && createPortal(<ObservationTypeFormDialog committee={committee} onClose={() => setCreatingType(false)}
      onSaved={(type) => { if (!committee || type.committees.includes(committee)) { setCreatedType(type); onChange({ typeId: type.id }) } }} />, document.body)}
  </section>
}
