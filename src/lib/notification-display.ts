const MS_PER_MINUTE = 60_000
const MS_PER_HOUR = MS_PER_MINUTE * 60
const MS_PER_DAY = MS_PER_HOUR * 24

const relativeTimeFormatter = new Intl.RelativeTimeFormat('es-PE', { numeric: 'auto' })

export function getNotificationDisplay(
  notification: { type: string; resourceId?: string | null; resourceType?: string | null },
  ctx: { mode: 'admin' | 'committee' | 'researcher'; roles: readonly string[] },
): { kind: 'expiring' | 'correction' | 'generic'; label: string; href: string | null } {
  if (notification.type === 'CORRECTION_SUBMITTED') {
    const isSuperadmin = ctx.roles.includes('SUPERADMIN')
    const isCommittee = ctx.roles.some((role) => role === 'CIC' || role === 'CIEI')
    const basePath = ctx.mode === 'admin' && isSuperadmin
      ? '/protocolos'
      : ctx.mode === 'committee' || (isCommittee && !(ctx.mode === 'admin' && isSuperadmin))
        ? '/comite'
        : null
    return {
      kind: 'correction',
      label: 'Subsanación recibida',
      href: notification.resourceId && basePath ? `${basePath}/${encodeURIComponent(notification.resourceId)}` : null,
    }
  }
  if (notification.type === 'CORRECTION_ASSESSED') {
    return {
      kind: 'correction',
      label: 'Evaluación de subsanación',
      href: notification.resourceId
        ? `/mis-protocolos/${encodeURIComponent(notification.resourceId)}?pestana=observaciones`
        : null,
    }
  }
  if (notification.type === 'CERTIFICATE_EXPIRING') {
    return { kind: 'expiring', label: 'Certificado por vencer', href: null }
  }
  return { kind: 'generic', label: 'Aviso', href: null }
}

/** Texto corto tipo "hace 2 horas" para el pie de cada notificación del AppShell. */
export function formatNotificationMeta(createdAt: string): string {
  const diffMs = Date.now() - new Date(createdAt).getTime()
  if (diffMs < MS_PER_HOUR) return relativeTimeFormatter.format(-Math.round(diffMs / MS_PER_MINUTE), 'minute')
  if (diffMs < MS_PER_DAY) return relativeTimeFormatter.format(-Math.round(diffMs / MS_PER_HOUR), 'hour')
  return relativeTimeFormatter.format(-Math.round(diffMs / MS_PER_DAY), 'day')
}
