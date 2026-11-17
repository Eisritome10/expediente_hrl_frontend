import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { ApiError } from '@/types/common'

export function getUserErrorMessage(error: unknown): string {
  if (error instanceof ConfirmationCancelledError) return ''
  if (error instanceof ApiError) {
    switch (error.body?.errorCode) {
      case 'USER_USERNAME_ALREADY_EXISTS':
        return 'Ya existe un usuario registrado con ese nombre de usuario.'
      case 'USER_EMAIL_ALREADY_EXISTS':
        return 'Ya existe un usuario registrado con ese correo electrónico.'
      case 'USER_NOT_FOUND':
        return 'El usuario ya no existe. Actualiza la lista e intenta nuevamente.'
      case 'USER_MANAGED_BY_RESEARCHER':
        return 'El nombre y el correo de esta cuenta los gestiona el propio usuario desde Ajustes.'
      case 'USER_ROLE_REQUIRED':
        return 'Selecciona un rol o "Solo investigador".'
      case 'USER_NOT_LINKED_TO_RESEARCHER':
        return 'Esta cuenta no está vinculada a un investigador.'
      case 'USER_IN_USE_BY_PROTOCOL':
        return 'No se puede eliminar el usuario porque figura como investigador en uno o más protocolos.'
      case 'RESEARCHER_DNI_ALREADY_EXISTS':
        return 'Ya existe una persona registrada con ese DNI.'
      case 'RESEARCHER_EMAIL_ALREADY_EXISTS':
        return 'Ya existe una persona registrada con ese correo electrónico.'
      case 'RESEARCHER_PHONE_ALREADY_EXISTS':
        return 'Ya existe una persona registrada con ese teléfono.'
      case 'USER_IN_USE_BY_PROTOCOL_REVIEW':
        return 'No se puede eliminar el usuario porque figura como revisor en uno o más dictámenes de protocolo.'
      case 'LAST_ACTIVE_ADMIN':
        return 'No se puede eliminar, desactivar ni cambiar el rol del único Administrador OADI activo.'
      default:
        return error.message || 'No se pudo completar la operación.'
    }
  }
  return 'No se pudo conectar con el servidor. Intenta nuevamente.'
}
