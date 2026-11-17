import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { ApiError } from '@/types/common'

export function getInstitutionErrorMessage(error: unknown): string {
  if (error instanceof ConfirmationCancelledError) return ''
  if (error instanceof ApiError) {
    switch (error.body?.errorCode) {
      case 'INSTITUTION_NAME_ALREADY_EXISTS':
        return 'Ya existe una institución registrada con ese nombre.'
      case 'INSTITUTION_HAS_FACULTIES':
        return 'La universidad todavía tiene facultades. Elimínalas antes de cambiarle el tipo.'
      case 'INSTITUTION_NOT_FOUND':
        return 'La institución ya no existe. Actualiza la lista e intenta nuevamente.'
      case 'FACULTY_NAME_ALREADY_EXISTS':
        return 'Esa universidad ya tiene una facultad con ese nombre.'
      case 'FACULTY_INSTITUTION_NOT_UNIVERSITY':
        return 'Solo las universidades tienen facultades.'
      case 'FACULTY_NOT_FOUND':
        return 'La facultad ya no existe. Actualiza la lista e intenta nuevamente.'
      case 'FACULTY_IN_USE_BY_PROTOCOL':
        return 'No se puede eliminar la facultad porque la usa al menos un protocolo.'
      default:
        return error.message || 'No se pudo completar la operación.'
    }
  }
  return 'No se pudo conectar con el servidor. Intenta nuevamente.'
}
