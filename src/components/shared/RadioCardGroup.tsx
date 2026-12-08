import { useId, type ReactNode } from 'react'
import { Stack } from '@hrl/core-ui'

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

export function RadioCardGroup<T extends string>({ legend, hideLegend = false, value, onChange, options }: {
  legend: string
  hideLegend?: boolean
  value: T | null
  onChange: (value: T) => void
  options: RadioCardOption<T>[]
}) {
  const name = useId()
  const legendId = `${name}-legend`

  return (
    // hrl-nativo: el kit no tiene RadioGroup; fieldset/legend dan nombre al grupo.
    <fieldset className="ex-radio-group">
      <legend id={legendId} className={hideLegend ? 'ex-protocolo-sr-only' : 'ex-radio-legend'}>{legend}</legend>
      <Stack gap={2} role="radiogroup" aria-labelledby={legendId}>
        {options.map((option, index) => {
          const itemId = `${name}-${index}`
          const descriptionId = `${itemId}-description`
          return (
            // hrl-nativo: tarjeta etiquetada para el radio nativo y su descripción.
            <label key={option.value} htmlFor={itemId} className="ex-radio-card">
              {/* hrl-nativo: el kit no tiene RadioGroup. El name común conserva flechas y omite opciones disabled. */}
              <input type="radio" id={itemId} name={name} value={option.value}
                checked={option.value === value} disabled={option.disabled}
                aria-describedby={descriptionId} className="ex-radio-input"
                onChange={() => { if (!option.disabled) onChange(option.value) }} />
              {/* hrl-nativo: indicador visual y textos de la tarjeta sin primitivo equivalente. */}
              <span aria-hidden="true" className="ex-radio-indicator" />
              <Stack gap={1} data-slot="radio-card-content">
                <span data-slot="radio-card-label" className="ex-radio-label">{option.label}</span>
                <span data-slot="radio-card-description" id={descriptionId} className="ex-radio-description">
                  {option.disabled && option.disabledReason ? option.disabledReason : option.description}
                </span>
              </Stack>
            </label>
          )
        })}
      </Stack>
    </fieldset>
  )
}
