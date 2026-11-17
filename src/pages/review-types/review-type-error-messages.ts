import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { ApiError } from '@/types/common'

export function getReviewTypeErrorMessage(error: unknown): string {
  if (error instanceof ConfirmationCancelledError) return ''
  if (error instanceof ApiError) {
    switch (error.body?.errorCode) {
      case 'REVIEW_TYPE_NAME_ALREADY_EXISTS':
        return 'Ya existe un tipo de revisión registrado con ese nombre.'
      case 'REVIEW_TYPE_NOT_FOUND':
        return 'El tipo de revisión ya no existe. Actualiza la lista e intenta nuevamente.'
      case 'REVIEW_TYPE_IN_USE_BY_PROTOCOL':
        return 'No se puede eliminar el tipo de revisión porque está asociado a uno o más protocolos.'
      default:
        return error.message || 'No se pudo completar la operación.'
    }
  }
  return 'No se pudo conectar con el servidor. Intenta nuevamente.'
}
