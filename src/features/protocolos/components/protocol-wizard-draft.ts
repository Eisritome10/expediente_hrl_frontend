import { protocolDraftSchema, type ProtocolDraft } from '@/features/protocolos/schemas/protocol-draft.schema'
import { protocolStepFields, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

export type ProtocolDraftReadResult =
  | { status: 'empty' | 'invalid' | 'unavailable' }
  | { status: 'ok'; draft: ProtocolDraft }

export function protocolDraftKey(userId: string, draftId: string): string {
  return draftId === 'actual' ? `hrl.protocolDraft.${userId}` : `hrl.protocolDraft.${userId}.${draftId}`
}

/** Lee sin efectos secundarios, incluso si el contenido está dañado o pertenece a otro usuario. */
export function readProtocolDraft(userId: string, draftId: string): ProtocolDraftReadResult {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(protocolDraftKey(userId, draftId))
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

export function writeProtocolDraft(draft: ProtocolDraft, draftId: string): boolean {
  try {
    window.localStorage.setItem(protocolDraftKey(draft.userId, draftId), JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

export function removeProtocolDraft(userId: string, draftId: string): boolean {
  try {
    window.localStorage.removeItem(protocolDraftKey(userId, draftId))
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

export function isProtocolDraftId(value: string | null): value is string {
  return value !== null && /^[A-Za-z0-9-]{1,80}$/.test(value)
}

let draftSequence = 0
export function createProtocolDraftId(): string {
  // También funciona en HTTP sin randomUUID ni contexto seguro.
  draftSequence += 1
  return `${Date.now().toString(36)}-${draftSequence.toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
}

export interface ProtocolDraftEntry {
  draftId: string
  draft: ProtocolDraft
}

export interface ProtocolDraftList {
  status: 'ok' | 'unavailable'
  drafts: ProtocolDraftEntry[]
  invalid: { draftId: string }[]
}

/** Enumerar nunca modifica el almacenamiento, incluidos los registros incompatibles. */
export function listProtocolDrafts(userId: string): ProtocolDraftList {
  const drafts: ProtocolDraftEntry[] = []
  const invalid: { draftId: string }[] = []
  try {
    const storage = window.localStorage
    const legacyKey = protocolDraftKey(userId, 'actual')
    const prefix = `${legacyKey}.`
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (key === null || (key !== legacyKey && !key.startsWith(prefix))) continue
      const draftId = key === legacyKey ? 'actual' : key.slice(prefix.length)
      const result = readProtocolDraft(userId, draftId)
      if (result.status === 'unavailable') return { status: 'unavailable', drafts: [], invalid: [] }
      if (result.status === 'ok' && isProtocolDraftId(draftId)) drafts.push({ draftId, draft: result.draft })
      else if (result.status !== 'empty') invalid.push({ draftId })
    }
    drafts.sort((a, b) => Date.parse(b.draft.savedAt) - Date.parse(a.draft.savedAt))
    return { status: 'ok', drafts, invalid }
  } catch {
    return { status: 'unavailable', drafts: [], invalid: [] }
  }
}
