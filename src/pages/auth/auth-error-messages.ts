import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { ApiError } from '@/types/common'

const CONNECTION_ERROR_MESSAGE = 'No se pudo conectar con el servidor. Intenta nuevamente.'

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof ConfirmationCancelledError) return ''
  if (error instanceof ApiError) {
    switch (error.body?.errorCode) {
      case 'INVALID_CREDENTIALS':
        return 'Credenciales incorrectas. Verifica tu correo electrónico y tu contraseña.'
      case 'USER_INACTIVE':
        return 'Tu cuenta está inactiva. Contacta al administrador del sistema.'
      default:
        return error.message || 'No se pudo iniciar sesión. Intenta nuevamente.'
    }
  }
  return CONNECTION_ERROR_MESSAGE
}

export function getPasswordResetErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.body?.errorCode) {
      case 'PASSWORD_RESET_TOKEN_INVALID':
        return 'El enlace no es válido o ya fue utilizado. Solicita uno nuevo.'
      case 'PASSWORD_RESET_TOKEN_EXPIRED':
        return 'El enlace expiró. Solicita uno nuevo.'
      default:
        return error.message || CONNECTION_ERROR_MESSAGE
    }
  }
  return CONNECTION_ERROR_MESSAGE
}

export function getChangePasswordErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.body?.errorCode) {
      case 'INVALID_CURRENT_PASSWORD':
        return 'La contraseña actual no es correcta.'
      case 'NEW_PASSWORD_SAME_AS_CURRENT':
        return 'La nueva contraseña debe ser distinta de la actual.'
      case 'PASSWORD_CHANGE_NOT_REQUIRED':
        return 'Tu contraseña ya fue actualizada. Cierra sesión e ingresa de nuevo.'
      default:
        return error.message || CONNECTION_ERROR_MESSAGE
    }
  }
  return CONNECTION_ERROR_MESSAGE
}

export function getEmailChangeErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.body?.errorCode) {
      case 'EMAIL_CHANGE_SAME_EMAIL':
        return 'El nuevo correo debe ser distinto del actual.'
      case 'USER_EMAIL_ALREADY_EXISTS':
        return 'Ese correo ya está registrado en otra cuenta.'
      case 'EMAIL_CHANGE_TOO_SOON':
        return 'Espera un minuto antes de solicitar otro cambio de correo.'
      case 'EMAIL_CHANGE_UNAVAILABLE':
        return 'No pudimos enviar el enlace de confirmación. Intenta nuevamente más tarde.'
      default:
        return error.message || CONNECTION_ERROR_MESSAGE
    }
  }
  return CONNECTION_ERROR_MESSAGE
}

export function getConfirmEmailChangeErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.body?.errorCode) {
      case 'EMAIL_CHANGE_TOKEN_INVALID':
        return 'El enlace no es válido o ya fue utilizado.'
      case 'EMAIL_CHANGE_TOKEN_EXPIRED':
        return 'El enlace expiró. Solicita el cambio de correo nuevamente desde Ajustes.'
      default:
        return error.message || CONNECTION_ERROR_MESSAGE
    }
  }
  return CONNECTION_ERROR_MESSAGE
}
