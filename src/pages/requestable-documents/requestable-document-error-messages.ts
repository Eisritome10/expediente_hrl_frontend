import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { ApiError } from '@/types/common'

export function getRequestableDocumentErrorMessage(error: unknown): string {
  if (error instanceof ConfirmationCancelledError) return ''
  if (error instanceof ApiError) {
    switch (error.body?.code) {
      case 'REQUESTABLE_DOCUMENT_NAME_ALREADY_EXISTS':
        return 'Ya existe un documento solicitable registrado con ese nombre.'
      case 'REQUESTABLE_DOCUMENT_NOT_FOUND':
        return 'El documento solicitable ya no existe. Actualiza la lista e intenta nuevamente.'
      default:
        return error.message || 'No se pudo completar la operación.'
    }
  }
  return 'No se pudo conectar con el servidor. Intenta nuevamente.'
}
