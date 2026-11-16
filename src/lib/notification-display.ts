const MS_PER_MINUTE = 60_000
const MS_PER_HOUR = MS_PER_MINUTE * 60
const MS_PER_DAY = MS_PER_HOUR * 24

const relativeTimeFormatter = new Intl.RelativeTimeFormat('es-PE', { numeric: 'auto' })

/** Texto corto tipo "hace 2 horas" para el pie de cada notificación del AppShell. */
export function formatNotificationMeta(createdAt: string): string {
  const diffMs = Date.now() - new Date(createdAt).getTime()
  if (diffMs < MS_PER_HOUR) return relativeTimeFormatter.format(-Math.round(diffMs / MS_PER_MINUTE), 'minute')
  if (diffMs < MS_PER_DAY) return relativeTimeFormatter.format(-Math.round(diffMs / MS_PER_HOUR), 'hour')
  return relativeTimeFormatter.format(-Math.round(diffMs / MS_PER_DAY), 'day')
}
