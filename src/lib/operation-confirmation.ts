type Handler = (message: string) => Promise<boolean>
let handler: Handler | null = null
let queue: Promise<unknown> = Promise.resolve()
export class ConfirmationCancelledError extends Error {
  constructor() { super('Operación cancelada.'); this.name = 'ConfirmationCancelledError' }
}
export function registerOperationConfirmation(next: Handler | null) { handler = next }
export async function confirmOperation(path: string, method: string, body: unknown): Promise<void> {
  const verb = method.toUpperCase()
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(verb) || path.startsWith('/notifications') || path === '/auth/login' || path === '/auth/refresh' || path === '/auth/logout') return
  const names: Record<string, string> = {
    users: 'usuario', protocols: 'protocolo', 'observation-types': 'tipo de observación',
    'review-types': 'tipo de revisión', institutions: 'institución', destinations: 'destino',
    modalities: 'modalidad', agreements: 'convenio', 'research-lines': 'línea de investigación',
    researchers: 'investigador', auth: 'datos de la cuenta',
  }
  const parts = path.split('?')[0].split('/').filter(Boolean)
  let resource = names[parts[0]] ?? 'registro'
  if (parts.includes('reviews')) resource = 'dictamen'
  if (parts.includes('ethics-assessment')) resource = 'evaluación ética'
  if (parts.includes('faculties')) resource = 'facultad'
  const data = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  let action = verb === 'POST' ? 'crear' : verb === 'DELETE' ? 'eliminar' : 'guardar los cambios de'
  if (parts.includes('reviews')) action = data.outcome === 'OBSERVED' ? 'registrar las observaciones de' : 'aprobar'
  if (verb !== 'POST' && (data.status === 'INACTIVE' || data.isActive === false)) action = 'desactivar'
  if (verb !== 'POST' && (data.status === 'ACTIVE' || data.isActive === true)) action = 'activar'
  const label = typeof data.name === 'string' && data.name.trim() ? ` «${data.name.trim()}»` : ''
  const message = `¿Estás seguro de ${action} ${resource}${label}?`
  const request = queue.then(async () => handler ? handler(message) : false)
  queue = request.catch(() => false)
  if (!await request) throw new ConfirmationCancelledError()
}
