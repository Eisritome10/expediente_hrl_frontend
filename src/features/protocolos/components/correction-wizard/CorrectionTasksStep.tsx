import { useId } from 'react'
import { FilePlus, MessageSquare, Pencil, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { dischargeSelectionEligible, type CorrectionKind } from '../correction-wizard-steps'
import { cn } from '@/lib/utils'
import { COMMITTEE_COLOR_CLASSES } from '../committee-colors'
import { groupWizardObservations, wizardChangeSections, type ChangeSection, type WizardObservation } from '../correction-wizard-tasks'

const TASK_ICONS: Record<ChangeSection['kind'], typeof Pencil> = {
  FIELDS: Pencil,
  REPLACE: RefreshCw,
  ADD: FilePlus,
  GENERAL: MessageSquare,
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
  return <div className="grid min-w-0 gap-3">
    {droppedCount > 0 && <Alert variant="default">
      <AlertDescription>{droppedLabel(droppedCount)}</AlertDescription>
    </Alert>}
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-1 text-sm font-semibold">Observación que vas a corregir</legend>
      <p className="m-0 text-sm text-muted-foreground">Elige una observación para esta subsanación.</p>
      <RadioGroup value={groups.find((group) => group.memberIds.some((id) => selectedIds.includes(id)))?.id ?? ''} onValueChange={(id) => {
        const group = groups.find((group) => group.id === id)
        if (group && (kind !== 'DISCHARGE' || dischargeSelectionEligible(group.observations))) onChange(group.memberIds)
      }} disabled={disabled}>
        {observations.length === 0
          ? <p className="m-0 text-sm text-muted-foreground">No hay observaciones pendientes para subsanar.</p>
          : groups.map((observation, index) => {
            const ineligible = kind === 'DISCHARGE' && !dischargeSelectionEligible(observation.observations)
            const radioId = `${baseId}-${index}`
            const textId = `${radioId}-text`
            const tasksId = `${radioId}-tasks`
            const isSelected = observation.memberIds.some((id) => selectedIds.includes(id))
            return <label
              key={observation.id}
              htmlFor={radioId}
              className={cn(
                'relative grid min-w-0 cursor-pointer gap-2 border border-border bg-muted py-3 pl-4 pr-3 min-h-11 before:absolute before:inset-y-0 before:left-0 before:w-[3px]',
                isSelected ? 'before:bg-primary' : 'before:bg-border',
                (disabled || ineligible) && 'cursor-not-allowed opacity-50',
              )}
            >
              <span className="flex min-w-0 flex-wrap items-center gap-2">
                <RadioGroupItem
                  id={radioId}
                  value={observation.id}
                  disabled={disabled || ineligible}
                  aria-describedby={`${textId} ${tasksId}`}
                />
                <span className={cn(COMMITTEE_COLOR_CLASSES[observation.committee as keyof typeof COMMITTEE_COLOR_CLASSES] ?? '', 'px-2 py-1 font-mono text-xs')}>
                  {observation.committee}
                </span>
                <span className="bg-background px-2 py-1 text-xs font-semibold">{observation.typeName ?? 'General'}</span>
              </span>
              <p id={textId} className="m-0 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{observation.text}</p>
              {ineligible && <p className="m-0 text-sm text-muted-foreground">El descargo solo admite observaciones creadas o rechazadas; todas las integrantes del grupo deben cumplirlo.</p>}
              <div id={tasksId} className="grid min-w-0 gap-2">
                <p className="m-0 text-xs font-semibold">Qué vas a corregir</p>
                {wizardChangeSections(observation).map((section) => {
                  const Icon = TASK_ICONS[section.kind]
                  return <div key={section.kind} className="grid min-w-0 gap-1">
                    <p className="m-0 text-xs font-semibold">{section.title}</p>
                    <ul className="m-0 grid list-none gap-1 p-0">
                      {section.items.map((item, itemIndex) => <li key={`${section.kind}-${itemIndex}`} className="flex min-w-0 items-start gap-2 text-xs">
                        <Icon aria-hidden="true" className="size-4 shrink-0" />
                        <span className="min-w-0 [overflow-wrap:anywhere]">{item}</span>
                      </li>)}
                    </ul>
                  </div>
                })}
              </div>
            </label>
          })}
      </RadioGroup>
    </fieldset>
    <p role="status" className="m-0 text-sm font-medium">{selectedIds.length > 0 ? '1 observación elegida.' : 'Aún no elegiste ninguna observación.'}</p>
  </div>
}
