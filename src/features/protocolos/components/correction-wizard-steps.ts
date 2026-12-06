import type { WizardObservation } from './correction-wizard-tasks.ts'
import { isGeneralObservation } from './correction-wizard-tasks.ts'
import { unionEditableFields } from './protocol-editable-fields.ts'

/** Identificadores de los pasos del asistente de corrección. */
export type CorrectionStepId = 'selection' | 'data' | 'documents' | 'summary'

/** Orden canónico de los pasos del asistente. */
export const CORRECTION_STEP_ORDER: readonly CorrectionStepId[] = ['selection', 'data', 'documents', 'summary']

/** Etiquetas visibles de cada paso. */
export const CORRECTION_STEP_LABELS: Record<CorrectionStepId, string> = {
  selection: 'Qué corregir', data: 'Datos', documents: 'Documentos', summary: 'Resumen y envío',
}

/** Validez de un paso respecto de sus requisitos. */
export type StepValidity = 'valid' | 'incomplete' | 'invalid'

/** Estado de un paso para el stepper compartido. */
export type WizardStepperState = 'current' | 'complete' | 'incomplete' | 'pending' | 'review' | 'error'

/** Indica si un texto es un identificador de paso conocido. */
function isCorrectionStepId(value: string): value is CorrectionStepId {
  return (CORRECTION_STEP_ORDER as readonly string[]).includes(value)
}

type StepObservation = Pick<WizardObservation, 'editableFields' | 'requiresNewDocument' | 'document'>

/** Indica si el paso tiene tareas para las observaciones seleccionadas. */
export function stepApplies(step: CorrectionStepId, selection: readonly StepObservation[]): boolean {
  if (step === 'data') return unionEditableFields(selection.map((o) => o.editableFields)).length > 0
  if (step === 'documents') {
    return selection.some((o) => o.document !== null || o.requiresNewDocument || isGeneralObservation(o))
  }
  return true
}

/** Pasos del protocolo completo, independientes de la selección del usuario. */
export function visibleCorrectionSteps(allCorrectable: readonly StepObservation[]): CorrectionStepId[] {
  return CORRECTION_STEP_ORDER.filter((step) => stepApplies(step, allCorrectable))
}

/** Etiqueta de avance con el paso de destino. */
export function nextStepLabel(step: CorrectionStepId): string {
  return `Continuar: ${step === 'summary' ? 'Resumen' : CORRECTION_STEP_LABELS[step]}`
}

/** Entrada para calcular la validez de un paso. */
interface CorrectionStepValidityInput {
  step: CorrectionStepId
  /** Cantidad de observaciones elegidas. */
  selectedCount: number
  /** Primer error de `validateProposedDraft` (o `null`). */
  dataError: string | null
  /** Archivos obsoletos o error de documentos. */
  filesInvalid: boolean
  /** Tareas de documentos sin cubrir. */
  uncoveredTasks: number
  /** Detalle de la corrección. */
  detail: string
  /** Longitud máxima del detalle; 2000 por defecto. */
  detailMaxLength?: number
}

/** Validez de un paso según sus requisitos. */
export function correctionStepValidity(input: CorrectionStepValidityInput): StepValidity {
  if (input.step === 'selection') {
    return input.selectedCount > 0 ? 'valid' : 'invalid'
  }

  if (input.step === 'data') {
    return input.dataError ? 'invalid' : 'valid'
  }

  if (input.step === 'documents') {
    if (input.filesInvalid) return 'invalid'
    return input.uncoveredTasks > 0 ? 'incomplete' : 'valid'
  }

  const maxLength = input.detailMaxLength ?? 2000
  const detailLength = input.detail.trim().length
  if (input.selectedCount === 0 || detailLength === 0 || detailLength > maxLength) {
    return 'invalid'
  }
  return input.uncoveredTasks > 0 ? 'incomplete' : 'valid'
}

/** Entrada para calcular los estados del stepper. */
interface CorrectionStepperStatesArgs {
  visible: readonly CorrectionStepId[]
  current: CorrectionStepId
  maxStep: CorrectionStepId
  validity: Partial<Record<CorrectionStepId, StepValidity>>
  serverErrorStep?: CorrectionStepId | null
}

/** Estados del stepper para cada paso visible, en el orden recibido. */
export function correctionStepperStates(
  args: CorrectionStepperStatesArgs,
): { id: CorrectionStepId; state: WizardStepperState }[] {
  const { visible, current, maxStep, validity, serverErrorStep = null } = args
  const maxIndex = visible.indexOf(clampStep(maxStep, visible))

  return visible.map((id, index) => {
    let state: WizardStepperState
    if (id === serverErrorStep) {
      state = 'error'
    } else if (id === current) {
      state = 'current'
    } else if (index > maxIndex) {
      state = 'pending'
    } else if (id === 'summary') {
      state = 'review'
    } else {
      const stepValidity = validity[id] ?? 'valid'
      state = stepValidity === 'invalid' ? 'error' : stepValidity === 'incomplete' ? 'incomplete' : 'complete'
    }
    return { id, state }
  })
}

/** Paso al que pertenece un código de error del backend (o `null`). */
export function stepForErrorCode(code: string | null | undefined): CorrectionStepId | null {
  if (!code) return null

  if (code.includes('OBSERVATION_INVALID')) return 'selection'
  if (code.includes('_DATA_')) return 'data'

  if (
    code.startsWith('CORRECTION_DRAFT_FILE_')
    || code.startsWith('PROTOCOL_FILE_')
    || code.includes('_FILES_')
    || code.includes('_FILE_STALE')
    || code.includes('DOCUMENT_BUSY')
  ) {
    return 'documents'
  }

  return null
}

/**
 * Ajusta un paso a la lista visible: conserva el paso si es visible, avanza al
 * siguiente visible si está oculto y cae al primer visible si es desconocido.
 */
export function clampStep(
  step: string | null | undefined,
  visible: readonly CorrectionStepId[],
): CorrectionStepId {
  if (!step) return visible[0] ?? 'selection'

  if (isCorrectionStepId(step)) {
    if (visible.includes(step)) return step

    const orderIndex = CORRECTION_STEP_ORDER.indexOf(step)
    const later = visible.find((id) => CORRECTION_STEP_ORDER.indexOf(id) > orderIndex)
    if (later) return later
    return visible.length > 0 ? visible[visible.length - 1] : 'selection'
  }

  return visible[0] ?? 'selection'
}

/** Paso siguiente dentro de los visibles (o `null` en el extremo). */
export function nextStep(current: CorrectionStepId, visible: readonly CorrectionStepId[]): CorrectionStepId | null {
  const index = visible.indexOf(current)
  if (index !== -1) return visible[index + 1] ?? null

  const orderIndex = CORRECTION_STEP_ORDER.indexOf(current)
  return visible.find((id) => CORRECTION_STEP_ORDER.indexOf(id) > orderIndex) ?? null
}

/** Paso anterior dentro de los visibles (o `null` en el extremo). */
export function prevStep(current: CorrectionStepId, visible: readonly CorrectionStepId[]): CorrectionStepId | null {
  const index = visible.indexOf(current)
  if (index !== -1) return index > 0 ? visible[index - 1] : null

  const orderIndex = CORRECTION_STEP_ORDER.indexOf(current)
  for (let i = visible.length - 1; i >= 0; i -= 1) {
    if (CORRECTION_STEP_ORDER.indexOf(visible[i]) < orderIndex) return visible[i]
  }
  return null
}

/** Atajo de teclado reconocido por el asistente de corrección. */
export function correctionShortcut(event: {
  key: string
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  shiftKey?: boolean
}): 'next' | 'prev' | 'save' | null {
  if (event.altKey && !event.ctrlKey && !event.metaKey) {
    if (event.key === 'ArrowRight') return 'next'
    if (event.key === 'ArrowLeft') return 'prev'
    return null
  }

  if (!event.altKey && (event.ctrlKey || event.metaKey) && (event.key === 's' || event.key === 'S')) {
    return 'save'
  }

  return null
}
