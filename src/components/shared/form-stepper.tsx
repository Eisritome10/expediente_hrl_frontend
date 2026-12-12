import { Icon, Stack, cx, type IconName } from '@hrl/core-ui'
import { computeStepperProgress, type StepProgressUnits } from './form-stepper-progress'

export type FormStepState = 'current' | 'complete' | 'incomplete' | 'pending' | 'review' | 'error'

export interface FormStepperStep {
  id: string
  label: string
  state: FormStepState
  disabled?: boolean
  /** Indica si el paso actual cumple sus validaciones (para el cálculo real de %). */
  completed?: boolean
  /** Avance granular por campos del paso (done/total) para actualizar el % dinámicamente. */
  progress?: StepProgressUnits
  /** Marca el paso final de revisión/resumen para que el 100% corresponda a todos los pasos de captura completos. */
  isSummary?: boolean
}

export interface FormStepperProps {
  steps: FormStepperStep[]
  activeId: string
  onSelect(id: string): void
  label: string
  /** Porcentaje explícito de avance; si viene, reemplaza el calculado. */
  percent?: number
}

const STEP_META: Record<FormStepState, { label: string; icon: IconName }> = {
  current: { label: 'En curso', icon: 'sh-pencil' },
  complete: { label: 'Completado', icon: 'sh-ok' },
  incomplete: { label: 'Falta completar', icon: 'sh-warn' },
  pending: { label: 'Pendiente', icon: 'sh-none' },
  review: { label: 'Por revisar', icon: 'sh-clock' },
  error: { label: 'Con errores', icon: 'sh-crit' },
}

export function FormStepper({ steps, activeId, onSelect, label, percent: percentOverride }: FormStepperProps) {
  const activeIndex = steps.findIndex((step) => step.id === activeId)
  const { completedCount, totalCount, percent: computedPercent } = computeStepperProgress(steps)
  const percent = percentOverride === undefined
    ? computedPercent
    : Math.max(0, Math.min(100, Math.round(percentOverride)));
  const currentStepLabel = steps[activeIndex]?.label ?? ''
  const isReady = percent === 100 && totalCount > 0

  return (
    <Stack as="nav" gap={1} data-slot="form-stepper" aria-label={label} className="ex-stepper">
      <div className="ex-stepper__header">
        <div className="ex-stepper__mobile-row">
          <p data-slot="form-stepper-mobile" title={`Paso ${activeIndex + 1} de ${steps.length} · ${currentStepLabel}`} className="ex-stepper__mobile">
            Paso {activeIndex + 1} de {steps.length} · {currentStepLabel}
          </p>
          <span className={cx('ex-stepper__percent', isReady && 'ex-stepper__percent--ready')}>{percent}%</span>
        </div>
        <div data-slot="form-stepper-progress" className="ex-stepper__progress-header">
          <span className="ex-stepper__progress-label">Paso {activeIndex + 1} de {steps.length}</span>
          <span className={cx('ex-stepper__percent', isReady && 'ex-stepper__percent--ready')}>{percent}% completado</span>
        </div>
        <div
          role="progressbar"
          aria-label="Progreso del formulario"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={percentOverride === undefined
            ? `${percent}% completado (${completedCount} de ${totalCount} secciones)`
            : `${percent}% completado`}
          className="ex-stepper__progress"
        >
          <div className={cx('ex-stepper__progress-fill', isReady && 'ex-stepper__progress-fill--ready')} style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="ex-stepper__list">
        <div className="hrl-pasos" role="tablist" aria-label={label} data-slot="form-stepper-list">
          {steps.map((step, index) => {
            const isActive = step.id === activeId
            const meta = STEP_META[step.state]
            const noteText = isActive && step.state === 'error'
              ? 'En curso · Con errores'
              : isActive && step.completed && !step.isSummary
                ? 'En curso · Completo'
                : meta.label
            const isComplete = step.state === 'complete'

            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                disabled={Boolean(step.disabled)}
                aria-selected={isActive}
                aria-current={isActive ? 'step' : undefined}
                data-state={step.state}
                data-slot="form-stepper-button"
                className={cx('hrl-paso', isActive && 'hrl-paso--on')}
                onClick={() => {
                  if (!step.disabled) onSelect(step.id)
                }}
              >
                <span className="hrl-paso__num" data-slot="form-stepper-number" aria-hidden="true">
                  {isComplete ? <Icon name="sh-check" size={14} /> : index + 1}
                </span>
                <span className="hrl-paso__texto" data-slot="form-stepper-item">
                  <span className="hrl-paso__titulo" data-slot="form-stepper-label">{step.label}</span>
                  <span className="hrl-paso__nota" data-slot="form-stepper-state">
                    <Icon name={meta.icon} size={13} />
                    {noteText}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </Stack>
  )
}
