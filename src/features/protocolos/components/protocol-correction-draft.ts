import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'

export interface ProtocolCorrectionDraft {
  values: ProtocolCorrectionFormValues
  observationId?: string
}

export interface ProtocolCorrectionLocationState {
  correctionDraft: ProtocolCorrectionDraft
}

export function protocolDetailPath(id: string, committee = false): string {
  return `${committee ? "/comite" : "/protocolos"}/${id}`
}

export function protocolEditPath(id: string, committee = false): string {
  return `${committee ? "/comite" : "/protocolos"}/${id}/editar`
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
