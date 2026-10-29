/**
 * Espejo de `src/common/utils/password-policy.util.ts` del backend: toda
 * contraseña nueva (cambio propio o reset por token) debe cumplir la misma regla.
 * Mínimo 8 caracteres, al menos una mayúscula, una minúscula, un número y un
 * símbolo especial.
 */
export const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

export const STRONG_PASSWORD_MESSAGE =
  'La contraseña debe tener al menos 8 caracteres, incluir una letra mayúscula, una letra minúscula, un número y un símbolo especial.'
