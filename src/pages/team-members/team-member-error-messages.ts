import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { ApiError } from '@/types/common'

export function getTeamMemberErrorMessage(error: unknown): string {
  if (error instanceof ConfirmationCancelledError) return ''
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Tu sesión expiró o no es válida. Vuelve a iniciar sesión.'
    if (error.status === 403) return 'No tienes permiso para realizar esta acción.'
    if (error.status === 413) return 'La foto supera el tamaño permitido (máx. 5 MB).'
    switch (error.body?.code) {
      case 'TEAM_MEMBER_NOT_FOUND':
        return 'El integrante ya no existe. Actualiza la lista e intenta nuevamente.'
      case 'TEAM_MEMBER_NAME_ALREADY_EXISTS':
        return 'Ya existe un integrante registrado con ese nombre.'
      case 'TEAM_MEMBER_PHOTO_INVALID':
        return 'La foto no es válida. Usa una imagen JPG, PNG o WebP.'
      case 'TEAM_MEMBER_PHOTO_TOO_LARGE':
        return 'La foto supera el tamaño permitido (máx. 5 MB).'
      default:
        if (error.status === 400) return error.message || 'Los datos enviados no son válidos.'
        return error.message || 'No se pudo completar la operación.'
    }
  }
  return 'No se pudo conectar con el servidor. Intenta nuevamente.'
}
