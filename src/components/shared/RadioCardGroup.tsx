import { useId, type ReactNode } from 'react'
import { FieldLegend, FieldSet } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { cn } from '@/lib/utils'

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

export function RadioCardGroup<T extends string>({ legend, value, onChange, options }: {
  legend: string
  value: T | null
  onChange: (value: T) => void
  options: RadioCardOption<T>[]
}) {
  const name = useId()
  const legendId = `${name}-legend`

  return (
    <FieldSet className="min-w-0 gap-2">
      <FieldLegend id={legendId} variant="label" className="mb-0 font-medium data-[variant=label]:text-xs">{legend}</FieldLegend>
      <RadioGroup name={name} value={value ?? ''} onValueChange={(next) => {
        const option = options.find((option) => option.value === next)
        if (option && !option.disabled) onChange(option.value)
      }} aria-labelledby={legendId} className="gap-2">
        {options.map((option, index) => {
          const itemId = `${name}-${index}`
          const descriptionId = `${itemId}-description`
          return (
            <Label key={option.value} htmlFor={itemId}
              className={cn('flex items-start gap-3 bg-muted p-3 font-normal has-focus-visible:outline-2 has-focus-visible:outline-ring',
                value === option.value && 'bg-foreground text-background [&_[data-slot=radio-card-description]]:text-background',
                option.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                !option.disabled && value !== option.value && 'hover:bg-accent/50')}>
              <RadioGroupItem id={itemId} value={option.value} disabled={option.disabled}
                aria-describedby={descriptionId} className="mt-0.5" />
              <span data-slot="radio-card-content" className="flex min-w-0 flex-col gap-1">
                <span data-slot="radio-card-label" className="text-sm font-medium">{option.label}</span>
                <span data-slot="radio-card-description" id={descriptionId} className="text-xs text-muted-foreground">
                  {option.disabled && option.disabledReason ? option.disabledReason : option.description}
                </span>
              </span>
            </Label>
          )
        })}
      </RadioGroup>
    </FieldSet>
  )
}
