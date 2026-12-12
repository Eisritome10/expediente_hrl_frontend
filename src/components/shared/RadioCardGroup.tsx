import { useId, type ReactNode } from 'react'
import { Stack, cx } from '@hrl/core-ui'

export interface RadioCardOption<T extends string> {
  value: T
  label: string
  /** Qué provoca elegir esta opción, en lenguaje llano. */
  description?: string
  disabled?: boolean
  /** Por qué no está disponible (se muestra en lugar de la descripción). */
  disabledReason?: string
  icon?: ReactNode
  /** Contenido enriquecido bajo la etiqueta (tarjetas de observación). */
  children?: ReactNode
  /** Clase extra de la tarjeta (estado seleccionado/deshabilitado del llamador). */
  className?: string
}

export function RadioCardGroup<T extends string>({ legend, hideLegend = false, value, onChange, options, name: nameProp, disabled = false, className }: {
  legend: string
  hideLegend?: boolean
  value: T | null
  onChange: (value: T) => void
  options: RadioCardOption<T>[]
  name?: string
  disabled?: boolean
  className?: string
}) {
  const generatedName = useId()
  const name = nameProp ?? generatedName
  const legendId = `${name}-legend`

  return (
    // hrl-nativo: el kit no tiene RadioGroup; fieldset/legend dan nombre al grupo.
    <fieldset className={cx('ex-radio-group', className)} disabled={disabled}>
      <legend id={legendId} className={hideLegend ? 'ex-protocolo-sr-only' : 'ex-radio-legend'}>{legend}</legend>
      <Stack gap={2} role="radiogroup" aria-labelledby={legendId}>
        {options.map((option, index) => {
          const itemId = `${name}-${index}`
          const descriptionId = `${itemId}-description`
          const helpText = option.disabled && option.disabledReason ? option.disabledReason : option.description
          return (
            // hrl-nativo: tarjeta etiquetada para el radio nativo y su descripción.
            <label key={option.value} htmlFor={itemId} className={cx('ex-radio-card', option.className)}>
              {/* hrl-nativo: el kit no tiene RadioGroup. El name común conserva flechas y omite opciones disabled. */}
              <input type="radio" id={itemId} name={name} value={option.value}
                checked={option.value === value} disabled={option.disabled || disabled}
                aria-describedby={helpText ? descriptionId : undefined} className="ex-radio-input"
                onChange={() => { if (!option.disabled && !disabled) onChange(option.value) }} />
              {/* hrl-nativo: indicador visual y textos de la tarjeta sin primitivo equivalente. */}
              <span aria-hidden="true" className="ex-radio-indicator" />
              {option.icon && <span aria-hidden="true">{option.icon}</span>}
              <Stack gap={1} data-slot="radio-card-content">
                <span data-slot="radio-card-label" className="ex-radio-label">{option.label}</span>
                {helpText && (
                  <span data-slot="radio-card-description" id={descriptionId} className="ex-radio-description">
                    {helpText}
                  </span>
                )}
                {option.children && <div className="ex-radio-card__extra">{option.children}</div>}
              </Stack>
            </label>
          )
        })}
      </Stack>
    </fieldset>
  )
}
