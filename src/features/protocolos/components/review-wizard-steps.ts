import type { ReviewDraftObservation, ReviewDraftStep } from '../../../types/entities.ts'
import type { StepValidity, WizardStepperState } from './correction-wizard-steps.ts'
import { basicIssues, requestIssues, validateWizardObservations, type RequestedNameBlocklist } from './review-wizard-model.ts'
export { correctionShortcut as reviewShortcut } from './correction-wizard-steps.ts'

export type ReviewStepId = ReviewDraftStep

export const REVIEW_STEP_ORDER: readonly ReviewStepId[] = ['observations', 'requests', 'report', 'summary']
export const REVIEW_STEP_LABELS: Record<ReviewStepId, string> = {
  observations: 'Observaciones', requests: 'Documentos', report: 'Informe', summary: 'Resumen y envío',
}

/** Con observations valida cada paso; observationsError conserva la firma anterior.
 * El informe es opcional; reportError es informativo y no afecta la validez. */
export function reviewStepValidity({ step, observations, observationsError, blocklist, attachmentError }: {
  step: ReviewStepId
  observations?: readonly ReviewDraftObservation[]
  observationsError?: string | null
  reportError?: string | null
  blocklist?: RequestedNameBlocklist
  attachmentError?: string | null
}): StepValidity {
  if (step === 'report') return 'valid'
  if (attachmentError) return 'invalid'
  if (observations !== undefined) {
    if (step === 'observations') return observations.length === 0 || observations.some((obs) => basicIssues(obs).length > 0) ? 'invalid' : 'valid'
    if (step === 'requests') return observations.some((obs) => requestIssues(obs, blocklist).length > 0) ? 'invalid' : 'valid'
    return validateWizardObservations(observations, blocklist) ? 'invalid' : 'valid'
  }
  if (step === 'requests') return 'valid'
  return observationsError ? 'invalid' : 'valid'
}

export function reviewStepperStates({ current, maxStep, validity, serverErrorStep = null }: {
  current: ReviewStepId
  maxStep: ReviewStepId
  validity: Partial<Record<ReviewStepId, StepValidity>>
  serverErrorStep?: ReviewStepId | null
}): { id: ReviewStepId; state: WizardStepperState }[] {
  const maxIndex = REVIEW_STEP_ORDER.indexOf(clampReviewStep(maxStep))
  return REVIEW_STEP_ORDER.map((id, index) => {
    let state: WizardStepperState
    if (id === serverErrorStep) state = 'error'
    else if (id === clampReviewStep(current)) state = 'current'
    else if (index > maxIndex) state = 'pending'
    else if (id === 'summary') state = 'review'
    else state = validity[id] === 'invalid' ? 'error' : validity[id] === 'incomplete' ? 'incomplete' : 'complete'
    return { id, state }
  })
}

export function reviewStepForErrorCode(code: string | null | undefined): ReviewStepId | null {
  if (code === 'PROTOCOL_REVIEW_OBSERVATION_DOCUMENT_INVALID' || code === 'PROTOCOL_REVIEW_OBSERVATION_EDITABLE_FIELDS_INVALID') return 'requests'
  if (code?.startsWith('PROTOCOL_REVIEW_OBSERVATION')) return 'observations'
  if (code?.startsWith('REVIEW_REPORT_') || code?.startsWith('PROTOCOL_FILE_') || code?.startsWith('REVIEW_DRAFT_REPORT_')) return 'report'
  return null
}

export function clampReviewStep(step: string | null | undefined): ReviewStepId {
  return REVIEW_STEP_ORDER.find((id) => id === step) ?? 'observations'
}

export function nextReviewStep(current: ReviewStepId): ReviewStepId | null {
  return REVIEW_STEP_ORDER[REVIEW_STEP_ORDER.indexOf(clampReviewStep(current)) + 1] ?? null
}

export function prevReviewStep(current: ReviewStepId): ReviewStepId | null {
  return REVIEW_STEP_ORDER[REVIEW_STEP_ORDER.indexOf(clampReviewStep(current)) - 1] ?? null
}
