import type { CreateProtocolReviewInput } from '@/types/entities'

/**
 * Cuerpo del dictamen: sin informe se envía el JSON de siempre; con informe se
 * arma un FormData para subir archivo y datos en una sola petición.
 */
export function buildReviewRequestBody(payload: CreateProtocolReviewInput, file: File | null): CreateProtocolReviewInput | FormData {
  if (!file) return payload
  const body = new FormData()
  body.set('committee', payload.committee)
  body.set('outcome', payload.outcome)
  body.set('observations', JSON.stringify(payload.observations ?? []))
  if (payload.riskLevel !== undefined) body.set('riskLevel', payload.riskLevel)
  if (payload.reviewTypeId !== undefined) body.set('reviewTypeId', payload.reviewTypeId)
  body.set('file', file)
  return body
}
