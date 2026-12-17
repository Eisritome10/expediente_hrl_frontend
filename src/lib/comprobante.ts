// Comprobantes de pago electrónicos de SUNAT: la serie tiene 4 caracteres (B = boleta, F = factura, seguidos de
// 3 alfanuméricos, p. ej. B001, F001, BA01) y el correlativo hasta 8 dígitos, separados por guion.
// La transferencia usa el número de operación: de 9 a 24 caracteres, solo dígitos ASCII y guiones.
// Debe coincidir con `comprobante.util.ts` del backend.
const COMPROBANTE_PATTERNS: Record<string, RegExp> = {
  BOLETA: /^B[A-Z0-9]{3}-\d{1,8}$/,
  FACTURA: /^F[A-Z0-9]{3}-\d{1,8}$/,
  TRANSFERENCIA: /^[0-9-]{9,24}$/,
}

const COMPROBANTE_ERROR_MESSAGES: Record<string, string> = {
  BOLETA: 'La boleta debe tener serie y correlativo, p. ej. B001-00001234.',
  FACTURA: 'La factura debe tener serie y correlativo, p. ej. F001-00001234.',
  TRANSFERENCIA:
    'El número de transferencia debe tener entre 9 y 24 caracteres, solo dígitos y guiones, p. ej. 000123456 o 0012-345678.',
}

/** Devuelve el mensaje de error del comprobante o `null` si el tipo y el número son válidos. */
export function comprobanteError(tipo: string, numero: string): string | null {
  const normalizedType = tipo.trim().toUpperCase()
  const pattern = COMPROBANTE_PATTERNS[normalizedType]
  if (!pattern) return null
  if (pattern.test(numero.trim().toUpperCase())) return null
  return COMPROBANTE_ERROR_MESSAGES[normalizedType]
}

/** Expediente completo que envía el cliente: "<1-5 dígitos>/<año de 4 dígitos que empieza en 20>", p. ej. 542/2026. */
export const NUMERO_EXPEDIENTE_PATTERN = /^\d{1,5}\/20\d\d$/

/** Rótulos para mostrar comprobantes sin exponer las claves de la API. */
export const RECEIPT_TYPE_LABELS: Record<string, string> = {
  BOLETA: 'Boleta',
  FACTURA: 'Factura',
  TRANSFERENCIA: 'Transferencia',
}
