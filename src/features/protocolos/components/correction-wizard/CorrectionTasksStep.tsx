import { useId } from 'react'
import { FilePlus, MessageSquare, Pencil, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { COMMITTEE_COLOR_CLASSES } from '../committee-colors'
import { countWizardGroups, groupWizardObservations, toggleAll, wizardChangeSections, type ChangeSection, type WizardObservation } from '../correction-wizard-tasks'

const TASK_ICONS: Record<ChangeSection['kind'], typeof Pencil> = {
  FIELDS: Pencil,
  REPLACE: RefreshCw,
  ADD: FilePlus,
  GENERAL: MessageSquare,
}

function observationCount(count: number): string {
  return count === 1 ? '1 observación' : `${count} observaciones`
}

function droppedLabel(count: number): string {
  if (count === 1) return '1 observación del borrador ya no está disponible y se descartó.'
  return `${count} observaciones del borrador ya no están disponibles y se descartaron.`
}

function selectedSummary(selected: readonly WizardObservation[]): string {
  const count = countWizardGroups(selected)
  if (count === 0) return 'Aún no elegiste ninguna observación.'
  const counts = { data: 0, replace: 0, add: 0, general: 0 }
  for (const group of groupWizardObservations(selected)) {
    for (const section of wizardChangeSections(group)) {
      if (section.kind === 'FIELDS') counts.data += section.items.length
      else if (section.kind === 'REPLACE') counts.replace += section.items.length
      else if (section.kind === 'ADD') counts.add += section.items.length
      else counts.general += section.items.length
    }
  }
  const details: string[] = []
  if (counts.data > 0) details.push(`${counts.data} ${counts.data === 1 ? 'dato' : 'datos'} por editar`)
  if (counts.replace > 0) details.push(`${counts.replace} ${counts.replace === 1 ? 'documento' : 'documentos'} por reemplazar`)
  if (counts.add > 0) details.push(`${counts.add} ${counts.add === 1 ? 'documento nuevo' : 'documentos nuevos'} por agregar`)
  if (counts.general > 0) details.push(`${counts.general} ${counts.general === 1 ? 'respuesta general' : 'respuestas generales'}`)
  const head = `${observationCount(count)} ${count === 1 ? 'elegida' : 'elegidas'}`
  return details.length === 0 ? `${head}.` : `${head}: ${details.join(', ')}.`
}

export function CorrectionTasksStep({ observations, selectedIds, onChange, droppedCount, disabled = false }: {
  observations: readonly WizardObservation[]
  selectedIds: readonly string[]
  onChange: (ids: string[]) => void
  droppedCount: number
  disabled?: boolean
}) {
  const baseId = useId()
  const selectedSet = new Set(selectedIds)
  const groups = groupWizardObservations(observations)
  const allIds = observations.map((observation) => observation.id)
  const allSelected = observations.length > 0 && observations.every((observation) => selectedSet.has(observation.id))
  const selected = observations.filter((observation) => selectedSet.has(observation.id))

  function toggle(memberIds: readonly string[], checked: boolean) {
    const next = new Set(selectedSet)
    for (const id of memberIds) {
      if (checked) next.add(id)
      else next.delete(id)
    }
    onChange(observations.filter((observation) => next.has(observation.id)).map((observation) => observation.id))
  }

  return <div className="grid min-w-0 gap-3">
    {droppedCount > 0 && <Alert variant="default">
      <AlertDescription>{droppedLabel(droppedCount)}</AlertDescription>
    </Alert>}
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-1 text-sm font-semibold">Observaciones que vas a corregir</legend>
      <p className="m-0 text-sm text-muted-foreground">Elige las observaciones que resolverá esta subsanación. Podrás agregar más después.</p>
      {observations.length > 0 && <label
        htmlFor={`${baseId}-all`}
        className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
      >
        <Checkbox
          id={`${baseId}-all`}
          checked={allSelected ? true : selected.length > 0 ? 'indeterminate' : false}
          disabled={disabled}
          onCheckedChange={() => onChange(toggleAll(allIds, selectedIds))}
        />
        Seleccionar todas
      </label>}
      {observations.length === 0
        ? <p className="m-0 text-sm text-muted-foreground">No hay observaciones pendientes para subsanar.</p>
        : groups.map((observation, index) => {
          const checkboxId = `${baseId}-${index}`
          const textId = `${checkboxId}-text`
          const tasksId = `${checkboxId}-tasks`
          const isSelected = observation.memberIds.every((id) => selectedSet.has(id))
          return <label
            key={observation.id}
            htmlFor={checkboxId}
            className={cn(
              'relative grid min-w-0 cursor-pointer gap-2 border border-border bg-muted py-3 pl-4 pr-3 min-h-11 before:absolute before:inset-y-0 before:left-0 before:w-[3px]',
              isSelected ? 'before:bg-primary' : 'before:bg-border',
              disabled && 'cursor-not-allowed opacity-50',
            )}
          >
            <span className="flex min-w-0 flex-wrap items-center gap-2">
              <Checkbox
                id={checkboxId}
                checked={isSelected}
                onCheckedChange={(checked) => toggle(observation.memberIds, checked === true)}
                disabled={disabled}
                aria-describedby={`${textId} ${tasksId}`}
              />
              <span className={cn(COMMITTEE_COLOR_CLASSES[observation.committee as keyof typeof COMMITTEE_COLOR_CLASSES] ?? '', 'px-2 py-1 font-mono text-xs')}>
                {observation.committee}
              </span>
              <span className="bg-background px-2 py-1 text-xs font-semibold">{observation.typeName ?? 'General'}</span>
            </span>
            <p id={textId} className="m-0 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{observation.text}</p>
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
    </fieldset>
    <p role="status" className="m-0 text-sm font-medium">{selectedSummary(selected)}</p>
  </div>
}
