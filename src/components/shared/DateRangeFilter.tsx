import { useState, type ReactNode } from 'react'
import { Icon, Input, SegmentedControl, Stack } from '@hrl/core-ui'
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

  return (
    <Stack gap={3} className="ex-dashboard-range">
      <Stack direction="row" align="end" justify="between" gap={3} wrap>
        <SegmentedControl
          label="Periodo del reporte"
          value={preset}
          onChange={selectPreset}
          options={[
            ...(allowAll ? [{ value: 'all' as const, label: 'Todos' }] : []),
            { value: 'month', label: 'Mes actual' },
            { value: 'quarter', label: 'Trimestre actual' },
            { value: 'year', label: `Año ${new Date().getFullYear()}` },
            { value: 'custom', label: 'Personalizado' },
          ]}
        />
        {action}
      </Stack>
      {preset === 'custom' && (
        <Stack direction="row" align="end" gap={2} wrap role="group" aria-label="Rango de fechas personalizado">
          {/* // GAP-ICON: CalendarIcon -> sh-calendar */}
          <Icon name="sh-calendar" size={16} className="ex-dashboard-range-icon" />
          <Input kind="date" label="Desde" value={draft.from}
            onChange={(event) => update('from', event.target.value)} />
          <Input kind="date" label="Hasta" value={draft.to}
            onChange={(event) => update('to', event.target.value)}
            error={reversed ? 'La fecha desde debe ser anterior o igual a la fecha hasta.'
              : invalid ? 'Ingresa un rango de fechas válido.' : undefined} />
        </Stack>
      )}
    </Stack>
  )
}
