import { Check, CircleAlert, CircleDashed, ScanEye } from 'lucide-react'
import { cn } from '@/lib/utils'

export type FormStepState = 'current' | 'complete' | 'incomplete' | 'pending' | 'review' | 'error'

export interface FormStepperStep {
  id: string
  label: string
  state: FormStepState
  disabled?: boolean
}

export interface FormStepperProps {
  steps: FormStepperStep[]
  activeId: string
  onSelect(id: string): void
  label: string
}

const stepStates = {
  current: { label: 'Paso actual', icon: null, markerClass: 'bg-warning text-committee-ciei-foreground', textClass: 'text-warning-foreground' },
  complete: { label: 'Completado', icon: Check, markerClass: 'bg-primary text-primary-foreground', textClass: 'text-brand-foreground' },
  incomplete: { label: 'Falta completar', icon: CircleDashed, markerClass: 'bg-muted text-warning-foreground', textClass: 'text-warning-foreground' },
  pending: { label: 'Pendiente', icon: null, markerClass: 'bg-muted text-muted-foreground', textClass: 'text-muted-foreground' },
  review: { label: 'Por revisar', icon: ScanEye, markerClass: 'bg-muted text-foreground', textClass: 'text-foreground' },
  error: { label: 'Con errores', icon: CircleAlert, markerClass: 'bg-destructive-solid text-destructive-foreground', textClass: 'text-danger-foreground' },
} satisfies Record<FormStepState, { label: string; icon: typeof Check | null; markerClass: string; textClass: string }>

export function FormStepper({ steps, activeId, onSelect, label }: FormStepperProps) {
  const activeIndex = steps.findIndex((step) => step.id === activeId)
  const completedCount = steps.filter((step) => step.state === 'complete').length

  return (
    <nav data-slot="form-stepper" aria-label={label} className="flex flex-col gap-2 lg:h-full">
      <p data-slot="form-stepper-mobile" title={`Paso ${activeIndex + 1} de ${steps.length} · ${steps[activeIndex]?.label ?? ''}`} className="truncate text-xs font-medium sm:hidden">Paso {activeIndex + 1} de {steps.length} · {steps[activeIndex]?.label}</p>
      <p data-slot="form-stepper-progress" className="hidden shrink-0 font-mono text-2xs text-muted-foreground tabular-nums sm:block">Paso {activeIndex + 1} de {steps.length} · {completedCount} {completedCount === 1 ? 'completado' : 'completados'}</p>
      <div role="progressbar" aria-label="Pasos completados" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={completedCount} aria-valuetext={`${completedCount} de ${steps.length} pasos completados`} className="h-1 shrink-0 bg-muted">
        <div className="h-full bg-primary" style={{ width: `${steps.length ? completedCount / steps.length * 100 : 0}%` }} />
      </div>
      <p data-slot="form-stepper-current" className="hidden text-xs font-medium break-words sm:block lg:hidden">{steps[activeIndex]?.label}</p>
      <ol data-slot="form-stepper-list" className="hidden list-none gap-1 p-2 sm:flex lg:min-h-max lg:flex-1 lg:flex-col lg:gap-0">
        {steps.map((step, index) => {
          const active = step.id === activeId
          const state = stepStates[step.state]
          const StateIcon = state.icon

          return (
            <li key={step.id} data-slot="form-stepper-item" className="relative min-w-0 flex-1 lg:max-h-24 lg:min-h-20">
              {index < steps.length - 1 && (
                <span aria-hidden="true" className={cn('pointer-events-none absolute left-5 top-8 -bottom-2 z-10 hidden w-px -translate-x-1/2 lg:block', step.state === 'complete' ? 'bg-primary' : 'bg-muted')} />
              )}
              <button
                data-slot="form-stepper-button"
                data-state={step.state}
                type="button"
                aria-current={active ? 'step' : undefined}
                disabled={step.disabled}
                onClick={() => onSelect(step.id)}
                className={cn(
                  'relative flex min-h-11 w-full cursor-pointer items-center justify-center gap-3 px-1 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 lg:h-auto lg:min-h-10 lg:items-start lg:justify-start lg:p-2 before:pointer-events-none before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:bg-warning before:opacity-0 aria-[current=step]:before:opacity-100',
                  active && 'bg-warning-soft font-medium text-foreground hover:bg-warning-soft',
                  step.state === 'error' && 'bg-danger-soft text-danger-foreground hover:bg-danger-soft hover:text-danger-foreground',
                )}
              >
                <span data-slot="form-stepper-number" aria-hidden="true" className={cn('relative z-20 flex size-6 shrink-0 items-center justify-center font-mono text-2xs tabular-nums', state.markerClass, step.state === 'current' && 'form-stepper-glow')}>
                  {StateIcon ? <StateIcon className="size-3.5" /> : String(index + 1).padStart(2, '0')}
                </span>
                <span className="sr-only lg:not-sr-only lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-0.5">
                  <span data-slot="form-stepper-label" className="text-foreground break-words">{step.label}</span>
                  <span className="sr-only">. </span>
                  <span data-slot="form-stepper-state" className={cn('text-2xs break-words', state.textClass)}>{active && step.state === 'error' ? 'Paso actual · Con errores' : state.label}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
