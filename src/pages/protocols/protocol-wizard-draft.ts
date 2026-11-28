import { protocolDraftSchema, type ProtocolDraft } from '@/schemas/protocol-draft.schema'
import { protocolStepFields, type ProtocolFormValues } from '@/schemas/protocol.schema'

export type ProtocolDraftReadResult =
  | { status: 'empty' | 'invalid' | 'unavailable' }
  | { status: 'ok'; draft: ProtocolDraft }

export function protocolDraftKey(userId: string): string {
  return `hrl.protocolDraft.${userId}`
}

/** Lee sin efectos secundarios, incluso si el contenido está dañado o pertenece a otro usuario. */
export function readProtocolDraft(userId: string): ProtocolDraftReadResult {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(protocolDraftKey(userId))
  } catch {
    return { status: 'unavailable' }
  }
  if (raw === null) return { status: 'empty' }
  try {
    const result = protocolDraftSchema.safeParse(JSON.parse(raw))
    if (!result.success || result.data.userId !== userId) return { status: 'invalid' }
    return { status: 'ok', draft: result.data }
  } catch {
    return { status: 'invalid' }
  }
}

export function writeProtocolDraft(draft: ProtocolDraft): boolean {
  try {
    window.localStorage.setItem(protocolDraftKey(draft.userId), JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

export function removeProtocolDraft(userId: string): boolean {
  try {
    window.localStorage.removeItem(protocolDraftKey(userId))
    return true
  } catch {
    return false
  }
}

/** Conserva ambos índices dentro del wizard, incluso ante un borrador manipulado. */
export function protocolDraftProgress(stepIndex: number, maxStepReached: number) {
  const lastIndex = Object.keys(protocolStepFields).length - 1
  const step = Math.max(0, Math.min(stepIndex, lastIndex))
  return { stepIndex: step, maxStepReached: Math.max(step, Math.min(Math.max(0, maxStepReached), lastIndex)) }
}

export function hasProtocolDraftContent(values: ProtocolFormValues, baseline: ProtocolFormValues): boolean {
  return (Object.keys(baseline) as (keyof ProtocolFormValues)[]).some((key) => {
    if (key === 'reviewPayment' || key === 'clinicalHistoryReviewAmount') return false
    if (key === 'executionLocation' && values.isInstitutional) return false
    return JSON.stringify(values[key]) !== JSON.stringify(baseline[key])
  })
}
