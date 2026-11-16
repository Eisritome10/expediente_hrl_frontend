import { useState, type ReactNode } from 'react'
import { Button, Icon, Input, Stack } from '@hrl/core-ui'
import { parseIsoDate } from '@/lib/iso-date'

export interface DateRangeValue {
  from: string
  to: string
}

export function DateRangeFilter({ value, onChange, action }: {
  value: DateRangeValue
  onChange: (value: DateRangeValue) => void
  /** Acción de la página (p. ej. "Descargar reporte") alineada junto a los campos,
   * en vez de debajo de la pista de trimestre: evita que quede desalineada con ellos. */
  action?: ReactNode
}) {
  const [draft, setDraft] = useState(value)
  const complete = Boolean(draft.from && draft.to)
  const reversed = complete && draft.from > draft.to
  const invalid = complete && (!parseIsoDate(draft.from) || !parseIsoDate(draft.to))

  function update(field: keyof DateRangeValue, date: string) {
    const next = { ...draft, [field]: date }
    setDraft(next)
    // Igual que el selector anterior, no publica rangos parciales o inválidos.
    if ((!next.from && !next.to) || (
      parseIsoDate(next.from) && parseIsoDate(next.to) && next.from <= next.to
    )) {
      onChange(next)
    }
  }

  return (
    <Stack gap={2} className="ex-dashboard-range">
      <Stack direction="row" align="end" gap={3} wrap>
        <Stack direction="row" align="end" gap={2} wrap role="group" aria-label="Rango de fechas del reporte">
          {/* // GAP-ICON: CalendarIcon -> sh-calendar */}
          <Icon name="sh-calendar" size={16} className="ex-dashboard-range-icon" />
          <Input kind="date" label="Desde" value={draft.from}
            onChange={(event) => update('from', event.target.value)} />
          <Input kind="date" label="Hasta" value={draft.to}
            onChange={(event) => update('to', event.target.value)}
            error={reversed ? 'La fecha desde debe ser anterior o igual a la fecha hasta.'
              : invalid ? 'Ingresa un rango de fechas válido.' : undefined} />
        </Stack>
        {action}
      </Stack>
      {draft.from || draft.to ? (
        <Button tone="ghost" size="sm" onClick={() => {
          const next = { from: '', to: '' }
          setDraft(next)
          onChange(next)
        }}>
          Usar trimestre actual
        </Button>
      ) : (
        // hrl-nativo: pista textual del periodo por defecto; el kit no tiene primitivo de texto.
        <span className="ex-dashboard-range-hint">Trimestre actual</span>
      )}
    </Stack>
  )
}
