const INVALID_DATE = '—'
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}(?:T00:00:00(?:\.000)?Z)?$/

const dateOptions: Intl.DateTimeFormatOptions = {
  day: '2-digit', month: 'short', year: 'numeric',
}
const dayFormatter = new Intl.DateTimeFormat('es-PE', { ...dateOptions, timeZone: 'UTC' })
const instantFormatter = new Intl.DateTimeFormat('es-PE', { ...dateOptions, timeZone: 'America/Lima' })
const dateTimeFormatter = new Intl.DateTimeFormat('es-PE', {
  ...dateOptions, timeZone: 'America/Lima', hour: 'numeric', minute: '2-digit', hour12: true,
})
const todayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
})

/** Día de calendario actual en Perú, en formato YYYY-MM-DD. */
export function todayInLima(now: Date = new Date()): string {
  if (!Number.isFinite(now.getTime())) return INVALID_DATE
  const result = todayFormatter.format(now)
  return /^\d{4}-\d{2}-\d{2}$/.test(result) ? result : INVALID_DATE
}

function parseDateOnly(value: string): Date | null {
  if (!DATE_ONLY.test(value)) return null
  const day = value.slice(0, 10)
  const date = new Date(`${day}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day ? date : null
}

/** Una fecha de calendario conserva su día, independientemente de la zona local. */
export function formatDateOnly(value: string): string {
  const date = parseDateOnly(value)
  return date ? dayFormatter.format(date) : INVALID_DATE
}

/** Los instantes se presentan en la zona horaria de Perú. */
export function formatInstant(value: string, mode: 'date' | 'datetime' = 'date'): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    || !parseDateOnly(value.slice(0, 10))) return INVALID_DATE
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return INVALID_DATE
  return (mode === 'datetime' ? dateTimeFormatter : instantFormatter).format(date)
}

/** Suma días de calendario en UTC y devuelve YYYY-MM-DD. */
export function addDaysUtc(isoDate: string, days: number): string {
  const date = parseDateOnly(isoDate)
  if (!date || !Number.isSafeInteger(days)) return INVALID_DATE
  date.setUTCDate(date.getUTCDate() + days)
  if (!Number.isFinite(date.getTime())) return INVALID_DATE
  const result = date.toISOString()
  return /^\d{4}-/.test(result) ? result.slice(0, 10) : INVALID_DATE
}
