import { useId, type ReactNode } from 'react'
import { RadioGroup, RadioGroupItem } from '@/components/shadcn/radio-group'
import { cn } from '@/lib/cn'

export interface RadioCardOption<T extends string> {
  value: T
  label: string
  /** Qué provoca elegir esta opción, en lenguaje llano. */
  description: string
  disabled?: boolean
  /** Por qué no está disponible (se muestra en lugar de la descripción). */
  disabledReason?: string
  icon?: ReactNode
}

/** Elección única entre pocas opciones cuyas consecuencias conviene ver sin abrir nada. */
export function RadioCardGroup<T extends string>({
  legend,
  value,
  onChange,
  options,
}: {
  legend: string
  value: T
  onChange: (value: T) => void
  options: RadioCardOption<T>[]
}) {
  const name = useId()
  const legendId = `${name}-legend`

  return (
    <fieldset className="flex flex-col gap-2">
      <legend id={legendId} className="mb-1.5 text-sm font-medium text-text">{legend}</legend>
      <RadioGroup
        name={name}
        aria-labelledby={legendId}
        value={value}
        onValueChange={(nextValue) => onChange(nextValue as T)}
        className="flex flex-col gap-2"
      >
        {options.map((option, index) => {
          const checked = option.value === value
          const itemId = `${name}-${index}`
          const descriptionId = `${itemId}-description`
          return (
            <label
              key={option.value}
              htmlFor={itemId}
              className={cn(
                'flex items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-500/40',
                checked ? 'border-brand-600 bg-brand-50/60' : 'border-border-strong bg-surface',
                option.disabled ? 'cursor-not-allowed bg-surface-muted' : 'cursor-pointer hover:border-brand-500',
              )}
            >
              <RadioGroupItem
                id={itemId}
                aria-describedby={descriptionId}
                value={option.value}
                disabled={option.disabled}
                className="mt-0.5"
              />
              <span className="flex flex-col gap-0.5">
                <span className={cn('text-sm font-medium', option.disabled ? 'text-text-muted' : 'text-text')}>
                  {option.label}
                </span>
                <span id={descriptionId} className="text-xs text-text-muted">
                  {option.disabled && option.disabledReason ? option.disabledReason : option.description}
                </span>
              </span>
            </label>
          )
        })}
      </RadioGroup>
    </fieldset>
  )
}
