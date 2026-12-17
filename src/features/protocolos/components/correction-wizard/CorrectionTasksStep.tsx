import { Icon, Stack, type IconName } from '@hrl/core-ui'
import { RadioCardGroup } from '@/components/shared/RadioCardGroup'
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

export function CorrectionTasksStep({ observations, selectedIds, onChange, droppedCount, disabled = false }: {
  observations: readonly WizardObservation[]
  selectedIds: readonly string[]
  onChange: (ids: string[]) => void
  droppedCount: number
  disabled?: boolean
}) {
  const groups = groupWizardObservations(observations)
  const selectedGroup = groups.find((group) => group.memberIds.some((id) => selectedIds.includes(id)))
  return <Stack gap={3} className="ex-correction-selection">
    {/* hrl-nativo: Alert informativo del kit fija status; se conserva el role alert original. */}
    {droppedCount > 0 && <Stack gap={1} role="alert" data-slot="alert" className="ex-correction-notice">
      <span data-slot="alert-description">{droppedLabel(droppedCount)}</span>
    </Stack>}
    <p className="ex-correction-muted">Elige una observación para esta subsanación.</p>
    <RadioCardGroup
      legend="Observación que vas a corregir"
      value={selectedGroup?.id ?? null}
      onChange={(groupId) => {
        const group = groups.find((item) => item.id === groupId)
        if (group) onChange(group.memberIds)
      }}
      disabled={disabled}
      options={groups.map((observation) => ({
        value: observation.id,
        label: `${observation.committee} · ${observation.typeName ?? 'General'}`,
        description: observation.text,
        disabled,
        className: observation.memberIds.some((id) => selectedIds.includes(id))
          ? 'ex-correction-observation--selected'
          : undefined,
        children: (
          <Stack as="div" gap={2} className="ex-correction-section">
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
        ),
      }))}
    />
    {observations.length === 0 && <p className="ex-correction-muted">No hay observaciones pendientes para subsanar.</p>}
    <p role="status" className="ex-correction-selection__status">{selectedIds.length > 0 ? '1 observación elegida.' : 'Aún no elegiste ninguna observación.'}</p>
  </Stack>
}
