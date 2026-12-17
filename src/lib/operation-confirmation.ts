type Handler = (message: string) => Promise<boolean>
let handler: Handler | null = null
let queue: Promise<unknown> = Promise.resolve()
export class ConfirmationCancelledError extends Error {
  constructor() { super('Operación cancelada.'); this.name = 'ConfirmationCancelledError' }
}
export function registerOperationConfirmation(next: Handler | null) { handler = next }

/**
 * Confirma solo acciones destructivas: eliminar. Crear y actualizar registros ya tienen su propio
 * botón "Guardar"/formulario y no necesitan esta doble confirmación. No se infiere
 * "activar/desactivar" del cuerpo porque los formularios de edición siempre incluyen
 * `status` aunque no haya cambiado, lo que disparaba la confirmación en cualquier edición.
 */
export async function confirmOperation(path: string, method: string, body: unknown): Promise<void> {
  const verb = method.toUpperCase()
  const parts = path.split('?')[0].split('/').filter(Boolean)
  const data = body && typeof body === 'object' ? body as Record<string, unknown> : {}

  if (verb !== 'DELETE') return

  const names: Record<string, string> = {
    users: 'usuario', protocols: 'protocolo', 'observation-types': 'tipo de observación',
    'review-types': 'tipo de revisión', institutions: 'institución', destinations: 'destino',
    modalities: 'modalidad', agreements: 'convenio', 'research-lines': 'línea de investigación',
    researchers: 'investigador',
  }
  let resource = names[parts[0]] ?? 'registro'
  if (parts.includes('faculties')) resource = 'facultad'

  const action = 'eliminar'

  const label = typeof data.name === 'string' && data.name.trim() ? ` «${data.name.trim()}»` : ''
  const message = `¿Estás seguro de ${action} ${resource}${label}?`
  const request = queue.then(async () => handler ? handler(message) : false)
  queue = request.catch(() => false)
  if (!await request) throw new ConfirmationCancelledError()
}
