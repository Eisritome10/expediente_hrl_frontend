import { useId, useState, type ReactNode } from 'react'
import { CalendarIcon } from 'lucide-react'
import { DatePicker } from '@/components/shared/date-picker'
import { Field, FieldLabel, FieldError } from '@/components/ui/field'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { parseIsoDate } from '@/lib/iso-date'

export interface DateRangeValue {
  from: string
  to: string
  all?: boolean
}

type Preset = 'all' | 'month' | 'quarter' | 'year' | 'custom'

function currentYearRange(): DateRangeValue {
  const year = new Date().getFullYear()
  return { from: `${year}-01-01`, to: `${year}-12-31` }
}

/** El valor publicado no distingue "trimestre actual" de "personalizado vacío"
 * (ambos son from/to sin elegir): por eso el preset activo es estado propio del
 * control, no algo que se derive del value recibido. */
function resolvePreset(value: DateRangeValue): Preset {
  if (value.all) return 'all'
  if (!value.from && !value.to) return 'quarter'
  const year = currentYearRange()
  return value.from === year.from && value.to === year.to ? 'year' : 'custom'
}

export function DateRangeFilter({ value, onChange, action, onValidityChange, allowAll = false }: {
  value: DateRangeValue
  onChange: (value: DateRangeValue) => void
  onValidityChange?: (valid: boolean) => void
  allowAll?: boolean
  /** Acción de la página (p. ej. "Descargar reporte"), alineada junto al control de periodo. */
  action?: ReactNode
}) {
  const id = useId()
  const [draft, setDraft] = useState(value)
  const [preset, setPreset] = useState<Preset>(() => resolvePreset(value))
  const complete = Boolean(draft.from && draft.to)
  const reversed = complete && draft.from > draft.to
  const invalid = complete && (!parseIsoDate(draft.from) || !parseIsoDate(draft.to))

  function selectPreset(next: Preset) {
    setPreset(next)
    onValidityChange?.(next !== 'custom')
    if (next === 'all') {
      const all = { from: '', to: '', all: true }
      setDraft(all)
      onChange(all)
    } else if (next === 'month') {
      const now = new Date()
      const year = now.getFullYear()
      const month = now.getMonth()
      const iso = (day: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const range = { from: iso(1), to: iso(new Date(year, month + 1, 0).getDate()) }
      setDraft(range)
      onChange(range)
    } else if (next === 'quarter') {
      const empty = { from: '', to: '' }
      setDraft(empty)
      onChange(empty)
    } else if (next === 'year') {
      const year = currentYearRange()
      setDraft(year)
      onChange(year)
    }
    // 'custom': solo abre los campos; no publica nada hasta que ambas fechas sean válidas.
  }

  function update(field: keyof DateRangeValue, date: string) {
    const next = { ...draft, all: false, [field]: date }
    setDraft(next)
    onValidityChange?.(Boolean(parseIsoDate(next.from) && parseIsoDate(next.to) && next.from <= next.to))
    // No publica rangos parciales o inválidos.
    if ((!next.from && !next.to) || (
      parseIsoDate(next.from) && parseIsoDate(next.to) && next.from <= next.to
    )) {
      onChange(next)
    }
  }

  const error = reversed ? 'La fecha desde debe ser anterior o igual a la fecha hasta.'
    : invalid ? 'Ingresa un rango de fechas válido.' : undefined

  return (
    <div data-slot="date-range-filter" className="flex w-full min-w-0 flex-col gap-3">
      <div data-slot="date-range-actions" className="flex min-w-0 flex-wrap items-end justify-between gap-3">
        <ToggleGroup type="single" value={preset} onValueChange={(next) => {
          if (next) selectPreset(next as Preset)
        }} aria-label="Periodo del reporte" variant="outline" spacing={1}
          className="max-w-full flex-wrap max-sm:w-full">
          {[
            ...(allowAll ? [{ value: 'all' as const, label: 'Todos' }] : []),
            { value: 'month', label: 'Mes actual' },
            { value: 'quarter', label: 'Trimestre actual' },
            { value: 'year', label: `Año ${new Date().getFullYear()}` },
            { value: 'custom', label: 'Personalizado' },
          ].map((option) => (
            <ToggleGroupItem key={option.value} value={option.value} type="button"
              className="h-8 text-xs max-sm:flex-auto">
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {action}
      </div>
      {preset === 'custom' && (
        <div data-slot="date-range-custom" className="flex min-w-0 flex-wrap items-start gap-2"
          role="group" aria-label="Rango de fechas personalizado">
          <CalendarIcon aria-hidden="true" className="mt-7 size-4 shrink-0 text-muted-foreground" />
          <Field className="min-w-48 flex-1 gap-1.5">
            <FieldLabel htmlFor={`${id}-from`} className="text-xs font-medium">Desde</FieldLabel>
            <DatePicker id={`${id}-from`} value={draft.from} onChange={(date) => update('from', date)} />
          </Field>
          <Field className="min-w-48 flex-1 gap-1.5" data-invalid={Boolean(error)}>
            <FieldLabel htmlFor={`${id}-to`} className="text-xs font-medium">Hasta</FieldLabel>
            <DatePicker id={`${id}-to`} value={draft.to} onChange={(date) => update('to', date)}
              aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} />
            {error && <FieldError id={`${id}-error`} className="text-xs">{error}</FieldError>}
          </Field>
        </div>
      )}
    </div>
  )
}
