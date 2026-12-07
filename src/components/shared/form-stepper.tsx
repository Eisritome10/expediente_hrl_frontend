import { useEffect, useRef } from 'react'
import { Stack, Steps, type StepStatus } from '@hrl/core-ui'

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

const stepStates: Record<FormStepState, { label: string; status: StepStatus }> = {
  current: { label: 'Paso actual', status: 'partial' },
  complete: { label: 'Completado', status: 'ok' },
  incomplete: { label: 'Falta completar', status: 'partial' },
  pending: { label: 'Pendiente', status: 'empty' },
  review: { label: 'Por revisar', status: 'partial' },
  error: { label: 'Con errores', status: 'error' },
}

export function FormStepper({ steps, activeId, onSelect, label }: FormStepperProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const activeIndex = steps.findIndex((step) => step.id === activeId)
  const completedCount = steps.filter((step) => step.state === 'complete').length

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    container.querySelector('.hrl-pasos')?.setAttribute('data-slot', 'form-stepper-list')
    container.querySelectorAll<HTMLButtonElement>('.hrl-paso').forEach((button, index) => {
      const step = steps[index]
      if (!step) return
      button.disabled = Boolean(step.disabled)
      if (step.id === activeId) button.setAttribute('aria-current', 'step')
      else button.removeAttribute('aria-current')
      button.dataset.state = step.state
      button.dataset.slot = 'form-stepper-button'
      button.querySelector('.hrl-paso__num')?.setAttribute('data-slot', 'form-stepper-number')
      button.querySelector('.hrl-paso__texto')?.setAttribute('data-slot', 'form-stepper-item')
      button.querySelector('.hrl-paso__titulo')?.setAttribute('data-slot', 'form-stepper-label')
      button.querySelector('.hrl-paso__nota')?.setAttribute('data-slot', 'form-stepper-state')
    })
  }, [steps, activeId])

  return (
    <Stack as="nav" gap={2} data-slot="form-stepper" aria-label={label} className="ex-stepper">
      <p data-slot="form-stepper-mobile" title={`Paso ${activeIndex + 1} de ${steps.length} · ${steps[activeIndex]?.label ?? ''}`} className="ex-stepper__mobile">Paso {activeIndex + 1} de {steps.length} · {steps[activeIndex]?.label}</p>
      <p data-slot="form-stepper-progress" className="ex-stepper__progress-label">Paso {activeIndex + 1} de {steps.length} · {completedCount} {completedCount === 1 ? 'completado' : 'completados'}</p>
      <div role="progressbar" aria-label="Pasos completados" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={completedCount} aria-valuetext={`${completedCount} de ${steps.length} pasos completados`} className="ex-stepper__progress">
        <div className="ex-stepper__progress-fill" style={{ width: `${steps.length ? completedCount / steps.length * 100 : 0}%` }} />
      </div>
      <p data-slot="form-stepper-current" className="ex-stepper__current">{steps[activeIndex]?.label}</p>
      <div ref={containerRef} className="ex-stepper__list">
        <Steps steps={steps.map((step) => ({ key: step.id, title: step.label, status: stepStates[step.state].status, note: step.id === activeId && step.state === 'error' ? 'Paso actual · Con errores' : stepStates[step.state].label }))} active={activeId} label={label} onChange={(id) => {
          if (steps.some((step) => step.id === id && !step.disabled)) onSelect(id)
        }} />
      </div>
    </Stack>
  )
}
