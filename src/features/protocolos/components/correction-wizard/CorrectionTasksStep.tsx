import { useId } from 'react'
import { Icon, Stack, cx, type IconName } from '@hrl/core-ui'
import { dischargeSelectionEligible, type CorrectionKind } from '../correction-wizard-steps'
import { COMMITTEE_COLOR_CLASSES } from '../committee-colors'
import { groupWizardObservations, wizardChangeSections, type ChangeSection, type WizardObservation } from '../correction-wizard-tasks'

const TASK_ICONS: Record<ChangeSection['kind'], IconName> = {
  FIELDS: 'sh-pencil',
  REPLACE: 'sh-refresh',
  ADD: 'sh-plus',
  GENERAL: 'sh-inbox',
}

function droppedLabel(count: number): string {
  if (count === 1) return '1 observación del borrador ya no está disponible y se descartó.'
  return `${count} observaciones del borrador ya no están disponibles y se descartaron.`
}

export function CorrectionTasksStep({ observations, selectedIds, onChange, droppedCount, kind = 'CORRECTION', disabled = false }: {
  observations: readonly WizardObservation[]
  selectedIds: readonly string[]
  onChange: (ids: string[]) => void
  droppedCount: number
  kind?: CorrectionKind
  disabled?: boolean
}) {
  const baseId = useId()
  const groups = groupWizardObservations(observations)
  return <Stack gap={3} className="ex-correction-selection">
    {/* hrl-nativo: Alert informativo del kit fija status; se conserva el role alert original. */}
    {droppedCount > 0 && <Stack gap={1} role="alert" data-slot="alert" className="ex-correction-notice">
      <span data-slot="alert-description">{droppedLabel(droppedCount)}</span>
    </Stack>}
    <fieldset className="ex-correction-fieldset">
      <legend className="ex-correction-legend">Observación que vas a corregir</legend>
      <p className="ex-correction-muted">Elige una observación para esta subsanación.</p>
      <Stack gap={3} role="radiogroup" data-slot="radio-group" aria-disabled={disabled}>
        {observations.length === 0
          ? <p className="ex-correction-muted">No hay observaciones pendientes para subsanar.</p>
          : groups.map((observation, index) => {
            const ineligible = kind === 'DISCHARGE' && !dischargeSelectionEligible(observation.observations)
            const radioId = `${baseId}-${index}`
            const textId = `${radioId}-text`
            const tasksId = `${radioId}-tasks`
            const isSelected = observation.memberIds.some((id) => selectedIds.includes(id))
            return <label
              key={observation.id}
              htmlFor={radioId}
              className={cx(
                'ex-correction-observation ex-correction-observation--selectable',
                isSelected && 'ex-correction-observation--selected',
                (disabled || ineligible) && 'ex-correction-observation--disabled',
              )}
            >
              <Stack as="span" gap={2} direction="row" wrap align="center" className="ex-correction-observation__tags">
                {/* hrl-nativo: el kit no tiene radio; conserva id, disabled y aria-describedby. */}
                <input type="radio" data-slot="radio-group-item" name={`${baseId}-observation`} checked={isSelected} className="ex-correction-radio"
                  id={radioId}
                  value={observation.id}
                  onChange={(event) => {
                    const id = event.target.value
                    const group = groups.find((group) => group.id === id)
                    if (group && (kind !== 'DISCHARGE' || dischargeSelectionEligible(group.observations))) onChange(group.memberIds)
                  }}
                  disabled={disabled || ineligible}
                  aria-describedby={`${textId} ${tasksId}`}
                />
                <span className={cx(COMMITTEE_COLOR_CLASSES[observation.committee as keyof typeof COMMITTEE_COLOR_CLASSES] ?? '', 'ex-correction-observation__committee')}>
                  {observation.committee}
                </span>
                <span className="ex-correction-observation__type">{observation.typeName ?? 'General'}</span>
              </Stack>
              <p id={textId} className="ex-correction-observation__text">{observation.text}</p>
              {ineligible && <p className="ex-correction-muted">El descargo solo admite observaciones creadas o rechazadas; todas las integrantes del grupo deben cumplirlo.</p>}
              <Stack as="div" gap={2} id={tasksId} className="ex-correction-section">
                <p className="ex-correction-task__heading">Qué vas a corregir</p>
                {wizardChangeSections(observation).map((section) => {
                  const icon = TASK_ICONS[section.kind]
                  return <Stack as="div" gap={1} key={section.kind} className="ex-correction-task">
                    <p className="ex-correction-task__heading">{section.title}</p>
                    <Stack as="ul" gap={1} className="ex-correction-task__items">
                      {section.items.map((item, itemIndex) => <Stack as="li" gap={2} direction="row" align="start" key={`${section.kind}-${itemIndex}`} className="ex-correction-task__item">
                        <Icon name={icon} size={16} aria-hidden="true" className="ex-correction-task__icon" />
                        <span className="ex-correction-task__text">{item}</span>
                      </Stack>)}
                    </Stack>
                  </Stack>
                })}
              </Stack>
            </label>
          })}
      </Stack>
    </fieldset>
    <p role="status" className="ex-correction-selection__status">{selectedIds.length > 0 ? '1 observación elegida.' : 'Aún no elegiste ninguna observación.'}</p>
  </Stack>
}
