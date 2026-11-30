import { ArrowRight, Check, CircleAlert, CircleDashed, Clock3, ScanEye } from 'lucide-react'
import { cn } from '@/lib/utils'

export type FormStepState = 'current' | 'complete' | 'incomplete' | 'pending' | 'review' | 'error'

export interface FormStepperStep {
  id: string
  label: string
  state: FormStepState
  disabled?: boolean
  group?: string
}

export interface FormStepperProps {
  steps: FormStepperStep[]
  activeId: string
  onSelect(id: string): void
  label: string
}

const stepStates = {
  current: { label: 'Paso actual', icon: ArrowRight },
  complete: { label: 'Completado', icon: Check },
  incomplete: { label: 'Incompleto', icon: CircleDashed },
  pending: { label: 'Pendiente', icon: Clock3 },
  review: { label: 'Por revisar', icon: ScanEye },
  error: { label: 'Con errores', icon: CircleAlert },
} satisfies Record<FormStepState, { label: string; icon: typeof Check }>

export function FormStepper({ steps, activeId, onSelect, label }: FormStepperProps) {
  const activeIndex = steps.findIndex((step) => step.id === activeId)

  return (
    <nav data-slot="form-stepper" aria-label={label}>
      <p data-slot="form-stepper-progress" className="mb-2 font-mono text-2xs text-muted-foreground tabular-nums lg:hidden">Paso {activeIndex + 1} de {steps.length}</p>
      <ol data-slot="form-stepper-list" className="flex list-none gap-1 p-1 lg:block lg:space-y-1">
        {steps.map((step, index) => {
          const active = step.id === activeId
          const state = stepStates[step.state]
          const StateIcon = state.icon
          const startsGroup = step.group && step.group !== steps[index - 1]?.group

          return (
            <li key={step.id} data-slot="form-stepper-item" className="min-w-0 flex-1">
              {startsGroup && <div data-slot="form-stepper-group" className="section-heading hidden pb-1 pt-2 font-mono text-[10px] leading-3 tracking-wider text-muted-foreground uppercase lg:block">{step.group}</div>}
              <button
                data-slot="form-stepper-button"
                data-state={step.state}
                type="button"
                aria-current={active ? 'step' : undefined}
                disabled={step.disabled}
                onClick={() => onSelect(step.id)}
                className={cn(
                  'relative before:pointer-events-none before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:bg-warning before:opacity-0 aria-[current=step]:before:opacity-100 flex h-8 w-full cursor-pointer items-center justify-center gap-2 px-1 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 lg:justify-start lg:px-2',
                  active && 'bg-muted font-medium text-foreground',
                  step.state === 'error' && 'bg-danger-soft text-danger-foreground',
                )}
              >
                <span data-slot="form-stepper-number" aria-hidden="true" className="shrink-0 font-mono text-2xs tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                <span data-slot="form-stepper-label" className="sr-only lg:not-sr-only lg:min-w-0 lg:flex-1 lg:truncate">{step.label}</span>
                <StateIcon aria-hidden="true" className="hidden size-3 shrink-0 lg:block" />
                <span data-slot="form-stepper-state" className="sr-only">{startsGroup ? `${step.group}. ` : ''}{state.label}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
