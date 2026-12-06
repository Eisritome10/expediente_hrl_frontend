import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'
import { PROTOCOL_EDITABLE_FIELDS, type EditableValues } from './protocol-editable-fields.ts'

export interface ProtocolCorrectionDraft {
  values: ProtocolCorrectionFormValues
  observationId?: string
}

export function protocolDetailPath(id: string, committee = false): string {
  return `${committee ? "/comite" : "/protocolos"}/${id}`
}

/** Lee el draft con un chequeo superficial para conservar datos legados. */
export function readCorrectionDraft(state: unknown): ProtocolCorrectionDraft | undefined {
  if (typeof state !== 'object' || state === null || !('correctionDraft' in state)) return undefined

  const { correctionDraft } = state
  if (typeof correctionDraft !== 'object' || correctionDraft === null || !('values' in correctionDraft)) {
    return undefined
  }

  const { values } = correctionDraft
  if (
    typeof values !== 'object' || values === null ||
    !('expedientNumber' in values) || typeof values.expedientNumber !== 'string' ||
    !('correctionComment' in values) || typeof values.correctionComment !== 'string' ||
    !('coinvestigatorIds' in values) || !Array.isArray(values.coinvestigatorIds)
  ) {
    return undefined
  }

  return correctionDraft as ProtocolCorrectionDraft
}

/** Importa solo datos compatibles; el wizard limita el envío a los campos habilitados. */
export function correctionDraftValues(draft: ProtocolCorrectionDraft, original: EditableValues): EditableValues {
  const values = { ...original }
  for (const field of PROTOCOL_EDITABLE_FIELDS) {
    const value = draft.values[field]
    if (typeof value === typeof original[field]) values[field] = value
  }
  return values
}
