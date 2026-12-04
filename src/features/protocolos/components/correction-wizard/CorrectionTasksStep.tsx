import { useId } from 'react'
import { FilePlus, MessageSquare, Pencil, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { COMMITTEE_COLOR_CLASSES } from '../committee-colors'
import { observationTasks, summarizeTasks, type WizardObservation } from '../correction-wizard-tasks'

type TaskKind = ReturnType<typeof observationTasks>[number]['kind']

const TASK_ICONS: Record<TaskKind, typeof Pencil> = {
  DATA: Pencil,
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
  if (selected.length === 0) return 'Aún no elegiste ninguna observación.'
  const counts = summarizeTasks(selected)
  const details: string[] = []
  if (counts.data > 0) details.push(`${counts.data} ${counts.data === 1 ? 'dato' : 'datos'} por editar`)
  if (counts.replace > 0) details.push(`${counts.replace} ${counts.replace === 1 ? 'documento' : 'documentos'} por reemplazar`)
  if (counts.add > 0) details.push(`${counts.add} ${counts.add === 1 ? 'documento nuevo' : 'documentos nuevos'} por agregar`)
  if (counts.general > 0) details.push(`${counts.general} ${counts.general === 1 ? 'respuesta general' : 'respuestas generales'}`)
  const head = `${observationCount(selected.length)} ${selected.length === 1 ? 'elegida' : 'elegidas'}`
  return counts.total === 0 ? `${head}.` : `${head}: ${details.join(', ')}.`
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
  const allSelected = observations.length > 0 && observations.every((observation) => selectedSet.has(observation.id))
  const selected = observations.filter((observation) => selectedSet.has(observation.id))

  function toggle(id: string, checked: boolean) {
    const next = new Set(selectedSet)
    if (checked) next.add(id)
    else next.delete(id)
    onChange(observations.filter((observation) => next.has(observation.id)).map((observation) => observation.id))
  }

  return <div className="grid min-w-0 gap-3">
    {droppedCount > 0 && <Alert variant="default">
      <AlertDescription>{droppedLabel(droppedCount)}</AlertDescription>
    </Alert>}
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-1 text-sm font-semibold">Observaciones que vas a corregir</legend>
      <p className="m-0 text-sm text-muted-foreground">Elige las observaciones que resolverá esta subsanación. Podrás agregar más después.</p>
      {observations.length > 0 && <div>
        <Button
          type="button"
          variant="ghost"
          className="min-h-11"
          disabled={disabled}
          onClick={() => onChange(allSelected ? [] : observations.map((observation) => observation.id))}
        >
          {allSelected ? 'Quitar selección' : 'Seleccionar todas'}
        </Button>
      </div>}
      {observations.length === 0
        ? <p className="m-0 text-sm text-muted-foreground">No hay observaciones pendientes para subsanar.</p>
        : observations.map((observation, index) => {
          const checkboxId = `${baseId}-${index}`
          const textId = `${checkboxId}-text`
          const tasksId = `${checkboxId}-tasks`
          const isSelected = selectedSet.has(observation.id)
          return <label
            key={observation.id}
            htmlFor={checkboxId}
            className={cn(
              'relative grid min-w-0 cursor-pointer gap-2 bg-muted py-3 pl-4 pr-3 min-h-11 before:absolute before:inset-y-0 before:left-0 before:w-[3px]',
              isSelected ? 'before:bg-primary' : 'before:bg-border',
              disabled && 'cursor-not-allowed opacity-50',
            )}
          >
            <span className="flex min-w-0 flex-wrap items-center gap-2">
              <Checkbox
                id={checkboxId}
                checked={isSelected}
                onCheckedChange={(checked) => toggle(observation.id, checked === true)}
                disabled={disabled}
                aria-describedby={`${textId} ${tasksId}`}
              />
              <span className={cn(COMMITTEE_COLOR_CLASSES[observation.committee as keyof typeof COMMITTEE_COLOR_CLASSES] ?? '', 'px-2 py-1 font-mono text-xs')}>
                {observation.committee}
              </span>
              <span className="bg-background px-2 py-1 text-xs font-semibold">{observation.typeName ?? 'General'}</span>
            </span>
            <p id={textId} className="m-0 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{observation.text}</p>
            <ul id={tasksId} className="m-0 grid list-none gap-1 p-0">
              {observationTasks(observation).map((task, taskIndex) => {
                const Icon = TASK_ICONS[task.kind]
                return <li key={`${task.kind}-${taskIndex}`} className="flex min-w-0 items-center gap-2 text-xs font-medium">
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{task.label}</span>
                </li>
              })}
            </ul>
          </label>
        })}
    </fieldset>
    <p role="status" className="m-0 text-sm font-medium">{selectedSummary(selected)}</p>
  </div>
}
